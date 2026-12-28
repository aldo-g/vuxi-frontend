"use client";

import { useState } from 'react';
import { Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useCurrentUser } from '@/hooks/use-current-user';

/** Floating button that sends us a message about the page it is on. */
export function ReportIssue({ context }: { context: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const { user } = useCurrentUser();

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setMessage('');
      setState('idle');
    }
  };

  const send = async () => {
    setState('sending');
    try {
      const res = await fetch('/api/report-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context, userName: user?.Name, userEmail: user?.email }),
      });
      setState(res.ok ? 'sent' : 'failed');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print-hide fixed bottom-6 right-6 z-40 inline-flex min-h-[44px] items-center gap-2 bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-teal-700"
      >
        <Bug className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">Report issue</span>
      </button>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report an issue</DialogTitle>
            <DialogDescription>Describe the issue and we&apos;ll look into it.</DialogDescription>
          </DialogHeader>
          {state === 'sent' ? (
            <p role="status">Sent. Thank you.</p>
          ) : (
            <>
              <Textarea rows={5} aria-label="What went wrong?" value={message} onChange={(e) => setMessage(e.target.value)} />
              {state === 'failed' && <p role="alert" className="text-sm text-rose-700">Something went wrong. Please try again.</p>}
              <Button onClick={send} disabled={state === 'sending' || !message.trim()}>
                {state === 'sending' ? 'Sending…' : 'Send'}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
