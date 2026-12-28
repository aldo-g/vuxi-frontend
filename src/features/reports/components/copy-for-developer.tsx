"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
        <Button variant="outline" onClick={copy}>Copy for my developer</Button>
        <span role="status" className="text-sm text-slate-600 empty:-ml-3">{message}</span>
      </div>
      {fallback && (
        <textarea readOnly value={fallback} rows={10} aria-label="Problems to send to your developer" className="mt-3 w-full border border-input p-3 text-sm" />
      )}
    </div>
  );
}
