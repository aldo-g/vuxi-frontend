/** Stores a user's own screenshot with a capture. */
export async function uploadScreenshot(file: File, captureJobId: string, isPrivate = false): Promise<{ path: string; filename: string; storageUrl: string; timestamp: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('captureJobId', captureJobId);
  if (isPrivate) formData.append('private', 'true');
  const response = await fetch('/api/upload-screenshot', { method: 'POST', body: formData });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Upload failed');
  return result;
}
