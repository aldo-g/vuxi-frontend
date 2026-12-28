"use client";

import React, { memo } from 'react';
import type { CaptureJob } from '../../types';

const CAPTURE_ERROR_MESSAGES: Record<string, string> = {
  bot_protection: 'This website is blocking automated access (bot protection or CAPTCHA). You can upload your own screenshots in the Capture step.',
  dns_error: 'Website not found. Check the URL is correct and the site is publicly accessible.',
  connection_error: 'Could not connect to the website. It may be down or temporarily unavailable.',
  timeout: 'The website took too long to respond. Please try again or try a different URL.',
  no_urls: 'No pages could be discovered. The site may require login or block crawlers. You can upload your own screenshots in the Capture step.',
  unknown: 'Capture failed. You can upload your own screenshots in the Capture step.',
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
    return <p role="status" className="text-teal-700">Your screenshots are ready.</p>;
  }

  if (captureJob.status === 'failed') {
    const message = CAPTURE_ERROR_MESSAGES[captureJob.errorType ?? 'unknown'] ?? (captureJob.error || CAPTURE_ERROR_MESSAGES.unknown);
    return <p role="alert" className="max-w-[640px] text-rose-700">{message}</p>;
  }

  return <p className="text-slate-600">We&apos;re taking screenshots while you fill this in: {captureJob.progress.percentage}% done.</p>;
});
