"use client";

import React, { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { CaptureJob } from '../../types';

const CAPTURE_ERROR_MESSAGES: Record<string, string> = {
  bot_protection: 'This website is blocking automated access (bot protection or CAPTCHA). You can upload your own screenshots in the Processing step.',
  dns_error: 'Website not found. Check the URL is correct and the site is publicly accessible.',
  connection_error: 'Could not connect to the website. It may be down or temporarily unavailable.',
  timeout: 'The website took too long to respond. Please try again or try a different URL.',
  no_urls: 'No pages could be discovered. The site may require login or block crawlers. You can upload your own screenshots in the Processing step.',
  unknown: 'Capture failed. You can upload your own screenshots in the Processing step.',
};

interface CaptureStatusProps {
  captureJob: CaptureJob | null;
  captureStarted: boolean;
}

export const CaptureStatus = memo(function CaptureStatus({ 
  captureJob, 
  captureStarted 
}: CaptureStatusProps) {
  if (!captureStarted || !captureJob) return null;

  if (captureJob.status === 'completed') {
    return (
      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2 text-green-700 text-sm">
          <CheckCircle2 className="w-4 h-4" />
          <span>Website capture complete!</span>
        </div>
      </div>
    );
  }

  if (captureJob.status === 'failed') {
    const message = CAPTURE_ERROR_MESSAGES[captureJob.errorType ?? 'unknown'] ?? (captureJob.error || 'Capture failed. Manual upload and tagging may be required.');
    return (
      <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-start gap-2 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{message}</span>
        </div>
      </div>
    );
  }

  if (!['completed', 'failed'].includes(captureJob.status)) {
    return (
      <div className="mt-4 p-3 bg-teal-50 border border-teal-200 rounded-lg">
        <div className="flex items-center gap-2 text-teal-700 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Website analysis running in background...</span>
          <Badge variant="secondary" className="text-xs">
            {captureJob.progress.percentage}%
          </Badge>
        </div>
      </div>
    );
  }

  return null;
});