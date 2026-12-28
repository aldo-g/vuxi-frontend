"use client";

import { useState } from 'react';
import { ClipboardCopy } from 'lucide-react';
import { isPrivateImage } from '@/lib/report-utils';

export interface DeveloperItem {
  title: string;
  problem: string;
  fix: string;
  url: string;
  rewording?: { from: string; to: string } | null;
  imageUrl?: string | null;
}

const toText = (items: DeveloperItem[]) => items.map((item, i) => [
  `${i + 1}. ${item.title}`,
  `Page: ${item.url}`,
  `Problem: ${item.problem}`,
  `Change: ${item.fix}`,
  item.rewording && `Text now: "${item.rewording.from}"\nChange to: "${item.rewording.to}"`,
  item.imageUrl && !isPrivateImage(item.imageUrl) && `Screenshot: ${item.imageUrl}`,
].filter(Boolean).join('\n')).join('\n\n');

export function CopyForDeveloper({ items }: { items: DeveloperItem[] }) {
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState<string | null>(null);

  const copy = async () => {
    const text = toText(items);
    try {
      await navigator.clipboard.writeText(text);
      setFallback(null);
      setMessage('Copied. Paste it into an email or ticket.');
    } catch {
      setMessage('Copying is blocked in this browser. Select the text below instead.');
      setFallback(text);
    }
  };

  return (
    <div className="print-hide">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          <ClipboardCopy className="w-4 h-4" />
          Copy for my developer
        </button>
        <span role="status" className="text-sm text-slate-500">{message}</span>
      </div>
      {fallback && (
        <textarea readOnly value={fallback} rows={10} aria-label="Problems to send to your developer" className="mt-3 w-full rounded-lg border border-slate-300 p-3 text-sm" />
      )}
    </div>
  );
}
