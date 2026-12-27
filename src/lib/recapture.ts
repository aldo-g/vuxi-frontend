import { API_ENDPOINTS, POLLING_INTERVALS } from '@/lib/constants';
import type { Screenshot } from '@/types';

/** Captures one page again and resolves with its new screenshots, main one first. */
export async function recapturePage(url: string, captureJobId: string): Promise<Screenshot[]> {
  const started = await fetch(`${API_ENDPOINTS.CAPTURE}/refresh-page`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, jobId: captureJobId }),
  });
  const { jobId, error } = await started.json().catch(() => ({}));
  if (!started.ok) throw new Error(error || 'Capture failed');

  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, POLLING_INTERVALS.CAPTURE_JOB));
    const response = await fetch(`${API_ENDPOINTS.CAPTURE}/${jobId}`);
    if (!response.ok) throw new Error('Lost track of the capture. Please try again.');
    const job = await response.json();
    if (job.status === 'failed') throw new Error(job.error || 'Capture failed');
    if (job.status === 'completed') {
      if (!job.results) throw new Error('Lost track of the capture. Please try again.');
      // Keep the caller's URL: screenshots are grouped by it and the pipeline's may be normalized
      return job.results.screenshots.map((s: Screenshot) => ({ ...s, url, data: { ...s.data, url } }));
    }
  }
}
