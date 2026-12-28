"use client";

import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Camera,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Upload,
  ImagePlus,
  X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { FILE_UPLOAD } from '@/lib/constants';
import { uploadScreenshot } from '@/lib/upload-screenshot';
import type { CaptureJob, Screenshot } from '../../../types';

interface ProcessingStepProps {
  captureJob: CaptureJob | null;
  onNext: () => void;
  onBack: () => void;
  onRetryLogin: () => void;
  error?: string | null;
  onManualUpload?: (screenshots: Screenshot[], captureJobId: string) => void;
}

export function ProcessingStep({ captureJob, onNext, onBack, onRetryLogin, error, onManualUpload }: ProcessingStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFiles, setUploadedFiles] = useState<{ file: File; preview: string; page: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUploader, setShowUploader] = useState(false);

  // Uploads that replace a logged-in scan show the same private pages
  const loginFailed = captureJob?.errorType === 'login_failed';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    // Reset input so the same file can be re-selected
    e.target.value = '';
    const tooLarge = files.find(file => file.size > FILE_UPLOAD.MAX_SIZE);
    setUploadError(tooLarge ? `${tooLarge.name} is larger than 10MB.` : null);
    setUploadedFiles(prev => [
      ...prev,
      ...files.filter(file => file.size <= FILE_UPLOAD.MAX_SIZE).map(file => ({
        file,
        preview: URL.createObjectURL(file),
        page: file.name.replace(/\.[^/.]+$/, ''),
      })),
    ]);
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(uploadedFiles[index].preview);
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleProceedWithUploads = async () => {
    if (!onManualUpload || uploadedFiles.length === 0) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const captureJobId = `manual-${crypto.randomUUID()}`;
      const screenshots = await Promise.all(uploadedFiles.map(async ({ file, page }): Promise<Screenshot> => {
        const url = page.trim() || file.name;
        const { filename, path, storageUrl, timestamp } = await uploadScreenshot(file, captureJobId, loginFailed);
        const customPageName = /^https?:/i.test(url) ? undefined : url;
        return { url, success: true, data: { url, filename, path, storageUrl, timestamp, customPageName, isCustom: true } };
      }));
      onManualUpload(screenshots, captureJobId);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
      setIsUploading(false);
    }
  };

  const isFailed = captureJob?.status === 'failed';

  return (
    <Card className="border-slate-200 bg-white shadow-lg">
      <CardHeader className="text-center pb-6">
        <div className="w-16 h-16 bg-white border-2 border-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
          {showUploader ? (
            <Upload className="w-8 h-8 text-slate-900" />
          ) : (
            <Camera className="w-8 h-8 text-slate-900" />
          )}
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          {showUploader ? 'Upload Screenshots Manually' : 'Capturing Screenshots'}
        </CardTitle>
        <p className="text-slate-600 mt-2">
          {showUploader
            ? 'Upload your own screenshots of the website to continue with analysis.'
            : "We're just finishing up the website capture process. This may take a couple of minutes."}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {!showUploader && captureJob && (
          <>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700">Progress</span>
                <span className="text-sm text-slate-500">{captureJob.progress.percentage}%</span>
              </div>
              <Progress value={captureJob.progress.percentage} className="h-2" />
            </div>

            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-center gap-2">
                  {captureJob.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : captureJob.status === 'failed' ? (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  ) : (
                    <Loader2 className="w-5 h-5 text-slate-500 animate-spin" />
                  )}
                  <Badge variant={
                    captureJob.status === 'completed' ? 'default' :
                    captureJob.status === 'failed' ? 'destructive' : 'secondary'
                  }>
                    {captureJob.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-slate-600">{captureJob.progress.message}</p>
            </div>

            {isFailed && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg space-y-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-700">
                    {error || captureJob.error || 'Capture failed. Please try again.'}
                  </p>
                </div>
                {captureJob.loginImage && (
                  <figure>
                    <img src={captureJob.loginImage} alt="The site when the login failed" className="w-full rounded border border-red-200" />
                    <figcaption className="text-xs text-red-700 mt-1">What we saw when the login failed</figcaption>
                  </figure>
                )}
                <div className="flex gap-2 flex-wrap">
                  <Button onClick={loginFailed ? onRetryLogin : onBack} variant="outline" size="sm">
                    {loginFailed ? 'Change the Login' : 'Try a Different URL'}
                  </Button>
                  {onManualUpload && (
                    <Button
                      onClick={() => setShowUploader(true)}
                      variant="outline"
                      size="sm"
                      className="border-teal-300 text-teal-700 hover:bg-teal-50"
                    >
                      <ImagePlus className="w-4 h-4 mr-1.5" />
                      Upload Screenshots Manually
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button onClick={onBack} variant="outline" className="flex-1">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                onClick={onNext}
                disabled={captureJob.status !== 'completed'}
                className="flex-1 btn-atmo"
              >
                {captureJob.status === 'completed' ? (
                  <>
                    View Results
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 mr-2" />
                    Please Wait...
                  </>
                )}
              </Button>
            </div>
          </>
        )}

        {showUploader && (
          <>
            {/* Drop zone / file picker */}
            <div
              className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-teal-300 hover:bg-teal-50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">Click to select screenshots</p>
              <p className="text-xs text-slate-500 mt-1">PNG, JPG or WebP, up to 10MB each. You can choose several.</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {/* Preview grid */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">{uploadedFiles.length} screenshot{uploadedFiles.length !== 1 ? 's' : ''} selected</p>
                <p className="text-xs text-slate-500">Name the page each one shows, or give its address. Screenshots with the same name are analyzed together.</p>
                <ul className="space-y-2 max-h-72 overflow-y-auto">
                  {uploadedFiles.map(({ file, preview, page }, i) => (
                    <li key={preview} className="flex items-center gap-3">
                      <img src={preview} alt="" className="w-20 h-12 object-cover object-top rounded border border-slate-200" />
                      <Input
                        value={page}
                        aria-label={`Page shown in ${file.name}`}
                        onChange={e => setUploadedFiles(prev => prev.map((item, j) => (j === i ? { ...item, page: e.target.value } : item)))}
                      />
                      <Button variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => removeFile(i)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}

            <div className="flex gap-3">
              <Button disabled={isUploading} onClick={() => setShowUploader(false)} variant="outline" className="flex-1">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                onClick={handleProceedWithUploads}
                disabled={uploadedFiles.length === 0 || isUploading}
                className="flex-1 btn-atmo"
              >
                {isUploading ? 'Uploading…' : `Continue with ${uploadedFiles.length || ''} screenshot${uploadedFiles.length !== 1 ? 's' : ''}`}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
