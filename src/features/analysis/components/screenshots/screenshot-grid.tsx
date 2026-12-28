"use client";

import React, { useState } from 'react';
import { Globe, Pencil, RefreshCw, Plus, Trash2 } from 'lucide-react';
import { getScreenshotUrl, getPageDisplayName } from '@/lib/report-utils';
import { recapturePage } from '@/lib/recapture';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Screenshot } from '@/types';

interface ScreenshotGridProps {
  screenshots: Screenshot[];
  captureJobId: string;
  onScreenshotClick: (index: number) => void;
  onEditClick: (index: number) => void;
  onDeleteClick: (index: number) => void;
  onAddClick: () => void;
  onAddToPage?: (url: string) => void;
  onDeletePage?: (url: string) => void;
  onRefreshScreenshots?: (url: string, newScreenshots: Screenshot[]) => void;
}

export function ScreenshotGrid({
  screenshots,
  captureJobId,
  onScreenshotClick,
  onEditClick,
  onDeleteClick,
  onAddClick,
  onAddToPage,
  onDeletePage,
  onRefreshScreenshots
}: ScreenshotGridProps) {
  // Group screenshots by URL, preserving original indices
  const grouped = React.useMemo(() => {
    const map = new Map<string, { items: { screenshot: Screenshot; index: number }[]; primaryIndex: number }>();
    screenshots.forEach((screenshot, index) => {
      const key = screenshot.url;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { items: [{ screenshot, index }], primaryIndex: index });
      } else {
        existing.items.push({ screenshot, index });
        // Prefer baseline/standard as primary
        const filename = screenshot.data?.filename ?? '';
        if (filename.includes('baseline') || filename.includes('standard')) {
          existing.primaryIndex = index;
        }
      }
    });
    return Array.from(map.values());
  }, [screenshots]);

  return (
    <div className="space-y-6">
      {grouped.map(({ items, primaryIndex }) => {
        const primary = screenshots[primaryIndex];
        const pageName = getPageDisplayName(primary.url, primary.data?.customPageName);
        return (
          <PageGroup
            key={primary.url}
            pageName={pageName}
            items={items}
            primaryIndex={primaryIndex}
            captureJobId={captureJobId}
            screenshots={screenshots}
            onScreenshotClick={onScreenshotClick}
            onEditClick={onEditClick}
            onDeleteClick={onDeleteClick}
            onAddToPage={onAddToPage}
            onDeletePage={onDeletePage}
            onRefreshScreenshots={onRefreshScreenshots}
          />
        );
      })}

      <Button variant="outline" onClick={onAddClick}>Add another page</Button>
    </div>
  );
}

interface PageGroupProps {
  pageName: string;
  items: { screenshot: Screenshot; index: number }[];
  primaryIndex: number;
  captureJobId: string;
  screenshots: Screenshot[];
  onScreenshotClick: (index: number) => void;
  onEditClick: (index: number) => void;
  onDeleteClick: (index: number) => void;
  onAddToPage?: (url: string) => void;
  onDeletePage?: (url: string) => void;
  onRefreshScreenshots?: (url: string, newScreenshots: Screenshot[]) => void;
}

function PageGroup({
  pageName,
  items,
  primaryIndex,
  captureJobId,
  screenshots,
  onScreenshotClick,
  onEditClick,
  onDeleteClick,
  onAddToPage,
  onDeletePage,
  onRefreshScreenshots,
}: PageGroupProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const primary = screenshots[primaryIndex];
  const url = primary.url;

  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!captureJobId || isRefreshing) return;
    setIsRefreshing(true);
    try {
      onRefreshScreenshots?.(url, await recapturePage(url, captureJobId));
    } catch (err) {
      toast({
        title: 'Recapture failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="border">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-b px-5 py-2">
        <div className="min-w-0 py-1">
          <p className="truncate text-lg font-semibold">{pageName}</p>
          {url.startsWith('http')
            ? <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-[15px] text-slate-600 hover:underline">{url}</a>
            : <p className="truncate text-[15px] text-slate-600">{url}</p>}
        </div>
        <div className="flex items-center gap-5">
          {captureJobId && (
            <button type="button" onClick={handleRefresh} disabled={isRefreshing} className="text-link gap-2">
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Capturing…' : 'Capture again'}
            </button>
          )}
          {onDeletePage && (confirmDelete ? (
            <>
              <button type="button" onClick={() => onDeletePage(url)} className="text-link text-rose-700">Yes, remove</button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="text-link text-slate-600">Cancel</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="text-link text-slate-600">Remove page</button>
          ))}
        </div>
      </div>

      {/* Screenshots row */}
      <div className="flex gap-4 overflow-x-auto p-5">
        {items.map(({ screenshot, index }) => (
          <ScreenshotThumb
            key={index}
            screenshot={screenshot}
            index={index}
            captureJobId={captureJobId}
            onScreenshotClick={onScreenshotClick}
            onEditClick={onEditClick}
            onDeleteClick={onDeleteClick}
            canDelete={items.length > 1}
          />
        ))}

        {/* Add screenshot to this page */}
        <button
          onClick={() => onAddToPage?.(url)}
          className="flex aspect-video w-44 flex-shrink-0 flex-col items-center justify-center gap-1 self-start border border-dashed border-slate-500 text-slate-600 hover:border-slate-900 hover:text-slate-900"
          title="Add screenshot to this page"
        >
          <Plus className="w-4 h-4" />
          <span className="text-[15px]">Add screenshot</span>
        </button>
      </div>
    </div>
  );
}

interface ScreenshotThumbProps {
  screenshot: Screenshot;
  index: number;
  captureJobId: string;
  onScreenshotClick: (index: number) => void;
  onEditClick: (index: number) => void;
  onDeleteClick: (index: number) => void;
  canDelete: boolean;
}

// "001_x.com_index_05_mobile_open_menu.png" -> "Phone: menu"
function getStateLabel(filename: string): string | null {
  const [, phone, opened] = filename.match(/_\d{2}_(mobile_?)?(?:open_(.*))?\.png$/) ?? [];
  if (!phone && opened === undefined) return null;
  const control = opened?.replace(/_/g, ' ').trim();
  if (opened === undefined) return 'Phone';
  return `${phone ? 'Phone' : 'Opened'}: ${control || 'menu'}`;
}

function ScreenshotThumb({
  screenshot,
  index,
  captureJobId,
  onScreenshotClick,
  onEditClick,
  onDeleteClick,
  canDelete,
}: ScreenshotThumbProps) {
  const imageUrl = getScreenshotUrl(screenshot, captureJobId);
  const filename = screenshot.data?.filename ?? '';
  const label = screenshot.data?.customPageName
    ?? (filename.includes('baseline') || filename.includes('standard') ? 'Baseline'
      : getStateLabel(filename) ?? (filename ? filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
      : 'Screenshot'));

  return (
    <div className="w-44 flex-shrink-0">
      <button
        type="button"
        aria-label={`Enlarge ${label}`}
        className="block aspect-video w-full overflow-hidden border bg-slate-100 hover:border-slate-900"
        onClick={() => onScreenshotClick(index)}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="h-full w-full object-cover object-top"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <Globe className="mx-auto h-6 w-6 text-slate-500" />
        )}
      </button>
      <div className="flex items-center justify-between gap-1">
        <span className="min-w-0 flex-1 truncate text-[15px] text-slate-600 first-letter:uppercase">{label}</span>
        <button
          type="button"
          onClick={() => onEditClick(index)}
          className="flex h-11 w-8 items-center justify-center text-slate-600 hover:text-teal-700"
          aria-label={`Replace ${label}`}
          title="Replace screenshot"
        >
          <Pencil className="h-4 w-4" />
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={() => onDeleteClick(index)}
            className="flex h-11 w-8 items-center justify-center text-slate-600 hover:text-rose-700"
            aria-label={`Delete ${label}`}
            title="Delete this screenshot"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
