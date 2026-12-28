"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function ReportShareButton({ reportId, initialToken }: { reportId: string; initialToken: string | null }) {
  const [token, setToken] = useState(initialToken);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      setMessage(await action());
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const request = async (method: 'POST' | 'DELETE'): Promise<string | null> => {
    const res = await fetch(`/api/reports/${reportId}/share`, { method });
    if (!res.ok) throw new Error(`Share request failed (${res.status})`);
    const { shareToken } = await res.json();
    setToken(shareToken);
    return shareToken;
  };

  const copyLink = () => run(async () => {
    const shareToken = token ?? (await request('POST'));
    const url = `${window.location.origin}/report/${reportId}?share=${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      return 'Link copied. Anyone with it can view this report.';
    } catch {
      return url; // clipboard blocked: show the link so it can be copied by hand
    }
  });

  const stopSharing = () => run(async () => {
    await request('DELETE');
    return 'The link no longer works.';
  });

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span role="status" className="-mr-3 text-sm text-slate-600 break-all [&:not(:empty)]:mr-0">{message}</span>
      {token && (
        <Button variant="outline" onClick={stopSharing} disabled={busy}>Stop sharing</Button>
      )}
      <Button onClick={copyLink} disabled={busy}>{token ? 'Copy link' : 'Share'}</Button>
    </div>
  );
}
