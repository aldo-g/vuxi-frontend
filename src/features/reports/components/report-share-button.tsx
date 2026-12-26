"use client";

import { useState } from 'react';
import { Link2, Link2Off } from 'lucide-react';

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

  const buttonClasses = 'inline-flex items-center gap-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition-colors disabled:opacity-50';

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span role="status" className="text-sm text-slate-500 break-all">{message}</span>
      {token && (
        <button onClick={stopSharing} disabled={busy} className={buttonClasses}>
          <Link2Off className="w-4 h-4" />
          Stop sharing
        </button>
      )}
      <button onClick={copyLink} disabled={busy} className={buttonClasses}>
        <Link2 className="w-4 h-4" />
        {token ? 'Copy link' : 'Share'}
      </button>
    </div>
  );
}
