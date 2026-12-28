"use client";

import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { FILE_UPLOAD } from '@/lib/constants';
import { uploadScreenshot } from '@/lib/upload-screenshot';
import { getPageDisplayName, getScreenshotUrl } from '@/lib/report-utils';
import { StepHeading } from '../step-heading';
import type { CaptureJob, Screenshot } from '../../../types';

interface ProcessingStepProps {
  captureJob: CaptureJob | null;
  websiteUrl: string;
  /** Empty until the capture is complete */
  screenshots: Screenshot[];
  onNext: () => void;
  onBack: () => void;
  onRetryLogin: () => void;
  error?: string | null;
  onManualUpload?: (screenshots: Screenshot[], captureJobId: string) => void;
}

export function ProcessingStep({ captureJob, websiteUrl, screenshots, onNext, onBack, onRetryLogin, error, onManualUpload }: ProcessingStepProps) {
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
  const isDone = captureJob?.status === 'completed';
  const host = websiteUrl.replace(/^https?:\/\/|\/$/g, '');
  const pages = screenshots.filter(({ url }, i) => screenshots.findIndex((s) => s.url === url) === i);

  if (showUploader) {
    return (
      <div className="space-y-8">
        <StepHeading title="Add your own screenshots">We&apos;ll analyse these instead.</StepHeading>

        <div>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>Choose screenshots</Button>
          <p className="mt-3 text-slate-600">PNG, JPG or WebP, up to 10MB each. You can choose several.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {uploadedFiles.length > 0 && (
          <div className="max-w-[640px]">
            <p className="text-slate-600">Name the page each one shows, or give its address. Screenshots with the same name are analysed together.</p>
            <ul className="mt-4 border-t">
              {uploadedFiles.map(({ file, preview, page }, i) => (
                <li key={preview} className="flex items-center gap-4 border-b py-3">
                  <img src={preview} alt="" className="h-[52px] w-20 border object-cover object-top" />
                  <Input
                    value={page}
                    aria-label={`Page shown in ${file.name}`}
                    onChange={e => setUploadedFiles(prev => prev.map((item, j) => (j === i ? { ...item, page: e.target.value } : item)))}
                  />
                  <Button variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => removeFile(i)}>
                    <X className="h-5 w-5" />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {uploadError && <p role="alert" className="text-rose-700">{uploadError}</p>}

        <div className="flex flex-wrap gap-3">
          <Button disabled={isUploading} onClick={() => setShowUploader(false)} variant="outline">Back</Button>
          <Button onClick={handleProceedWithUploads} disabled={uploadedFiles.length === 0 || isUploading}>
            {isUploading ? 'Uploading…' : 'Continue'}
          </Button>
        </div>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className="space-y-8">
        <StepHeading title={`We couldn't capture ${host}`} />
        <p role="alert" className="max-w-[640px] text-lg text-rose-700">{error || captureJob.error || 'Capture failed. Please try again.'}</p>
        {captureJob.loginImage && (
          <figure className="max-w-[640px]">
            <img src={captureJob.loginImage} alt="The site when the login failed" className="w-full border" />
            <figcaption className="mt-2 text-slate-600">What we saw when the login failed</figcaption>
          </figure>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={loginFailed ? onRetryLogin : onBack} variant="outline">
            {loginFailed ? 'Change the login' : 'Back'}
          </Button>
          {onManualUpload && <Button onClick={() => setShowUploader(true)}>Add your own screenshots</Button>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <StepHeading title={isDone ? `Captured ${host}` : `Capturing ${host}`}>
        {isDone
          ? `${pages.length} page${pages.length === 1 ? '' : 's'} done.`
          : captureJob?.progress.message || 'This may take a couple of minutes.'}
      </StepHeading>
      <Progress value={captureJob?.progress.percentage ?? 0} aria-label="Capture progress" />

      {pages.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((shot) => (
            <li key={shot.url}>
              <img src={getScreenshotUrl(shot, captureJob?.id ?? '')} alt="" className="aspect-[16/10] w-full border object-cover object-top" />
              <span className="mt-2 flex justify-between gap-4">
                <span className="truncate font-semibold">{getPageDisplayName(shot.url)}</span>
                <span className="text-teal-700">Captured</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="text-slate-600">Next you&apos;ll check the screenshots and swap or add any before the analysis starts.</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onBack} variant="outline">Back</Button>
        <Button onClick={onNext} disabled={!isDone}>{isDone ? 'Check the screenshots' : 'Please wait…'}</Button>
      </div>
    </div>
  );
}
