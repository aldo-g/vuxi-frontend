import { createHash, timingSafeEqual } from 'crypto';

export const PIPELINE_URL = process.env.PIPELINE_URL || 'http://localhost:3001';

/** fetch() against the pipeline service, authenticated with the shared secret. */
export function pipelineFetch(path: string, init: RequestInit = {}) {
  return fetch(`${PIPELINE_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: { ...init.headers, 'x-pipeline-secret': process.env.PIPELINE_SECRET ?? '' },
  });
}

/** True if a request to us really came from the pipeline service. */
export function isFromPipeline(request: Request): boolean {
  const expected = process.env.PIPELINE_SECRET;
  if (!expected) return false;
  const sha256 = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(sha256(request.headers.get('x-pipeline-secret') ?? ''), sha256(expected));
}
