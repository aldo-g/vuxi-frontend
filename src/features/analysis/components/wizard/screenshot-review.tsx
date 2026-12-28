"use client";

import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StepHeading } from './step-heading';
import { ScreenshotGrid } from '../screenshots';
import { ScreenshotModal } from '../screenshots/screenshot-modal';
import { EditScreenshotModal } from '../screenshots/edit-screenshot-modal';
import { useToast } from '@/hooks/use-toast';
import type { ScreenshotReviewProps } from '../../types';
import type { Screenshot } from '@/types';

export function ScreenshotReview({
  screenshots,
  failedPages,
  captureJobId,
  organizationName,
  primaryGoal,
  onStartAnalysis,
  onBack,
  isAnalyzing,
  updateAnalysisData,
  error
}: ScreenshotReviewProps) {
  const [selectedScreenshotIndex, setSelectedScreenshotIndex] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStartIndex, setModalStartIndex] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingScreenshot, setEditingScreenshot] = useState<Screenshot | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | undefined>(undefined);
  const [isAddToPageMode, setIsAddToPageMode] = useState(false);
  const [isEditingConfig, setIsEditingConfig] = useState(!organizationName || !primaryGoal);
  const [draftOrg, setDraftOrg] = useState(organizationName);
  const [draftGoal, setDraftGoal] = useState(primaryGoal);
  const { toast } = useToast();
  // A recapture finishes long after the click, so it must not work from the list as it was then
  const latestScreenshots = useRef(screenshots);
  latestScreenshots.current = screenshots;

  // Pages the capture could not open, until the user adds them
  const missingPages = failedPages.filter((url) => !screenshots.some((s) => s.url === url));

  const handleSaveConfig = () => {
    updateAnalysisData({ organizationName: draftOrg, primaryGoal: draftGoal });
    setIsEditingConfig(false);
  };

  const handleCancelConfig = () => {
    setDraftOrg(organizationName);
    setDraftGoal(primaryGoal);
    setIsEditingConfig(false);
  };

  const handleScreenshotClick = (index: number) => {
    setModalStartIndex(index);
    setIsModalOpen(true);
    setSelectedScreenshotIndex(index);
  };

  const handleEditClick = (index: number) => {
    const screenshot = screenshots[index];
    setEditingScreenshot(screenshot);
    setEditingIndex(index);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (index: number) => {
    const screenshotToDelete = screenshots[index];
    
    // Create a new array without the screenshot at the specified index
    const updatedScreenshots = screenshots.filter((_, i) => i !== index);
    
    // Update the analysis data with the new screenshots array
    updateAnalysisData({ screenshots: updatedScreenshots });
    
    // Reset selected index if it was the deleted one
    if (selectedScreenshotIndex === index) {
      setSelectedScreenshotIndex(null);
    } else if (selectedScreenshotIndex !== null && selectedScreenshotIndex > index) {
      setSelectedScreenshotIndex(selectedScreenshotIndex - 1);
    }
    
    // Show success toast
    toast({
      title: "Screenshot deleted",
      description: `Removed screenshot of ${screenshotToDelete.url}`,
      variant: "default"
    });
    
    console.log(`Deleted screenshot at index ${index}. Remaining screenshots: ${updatedScreenshots.length}`);
  };

  const handleAddClick = () => {
    setEditingScreenshot(null);
    setEditingIndex(undefined);
    setIsEditModalOpen(true);
  };

  const handleDeletePage = (url: string) => {
    const updated = screenshots.filter((s) => s.url !== url);
    updateAnalysisData({ screenshots: updated });
    toast({ title: "Page removed", description: `Removed all screenshots for ${url}` });
  };

  const handleAddToPage = (url: string) => {
    setEditingScreenshot({ url, success: true, data: { url } });
    setEditingIndex(undefined);
    setIsAddToPageMode(true);
    setIsEditModalOpen(true);
  };

  const handleRefreshScreenshots = (url: string, newScreenshots: Screenshot[]) => {
    // Replace all screenshots for this URL with the freshly captured ones
    const current = latestScreenshots.current;
    const position = current.findIndex((s) => s.url === url);
    if (position === -1) return; // page was deleted meanwhile
    updateAnalysisData({
      screenshots: [
        ...current.slice(0, position),
        ...newScreenshots,
        ...current.slice(position).filter((s) => s.url !== url),
      ],
    });
  };

  const handleSaveScreenshot = (newScreenshots: Screenshot[]) => {
    if (typeof editingIndex === 'number' && newScreenshots.length === 1) {
      // Editing a single existing screenshot
      const updatedScreenshots = [...screenshots];
      updatedScreenshots[editingIndex] = newScreenshots[0];
      updateAnalysisData({ screenshots: updatedScreenshots });
    } else if (typeof editingIndex === 'number') {
      // Edit replaced with multiple (e.g. recaptured with interactions) — replace the one entry
      const updatedScreenshots = [
        ...screenshots.slice(0, editingIndex),
        ...newScreenshots,
        ...screenshots.slice(editingIndex + 1),
      ];
      updateAnalysisData({ screenshots: updatedScreenshots });
    } else {
      // Add new screenshots
      updateAnalysisData({ screenshots: [...screenshots, ...newScreenshots] });
    }

    // Close edit modal
    closeEditModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalStartIndex(0);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingScreenshot(null);
    setEditingIndex(undefined);
    setIsAddToPageMode(false);
  };

  return (
    <div className="space-y-12">
      <StepHeading title="Check the screenshots">
        Swap or remove anything that looks wrong. The more pages we have, the better the report.
      </StepHeading>

      {missingPages.length > 0 && (
        <div className="bg-slate-100 p-6">
          <p>
            <strong className="font-semibold">We couldn&apos;t open {missingPages.length === 1 ? 'this page' : 'these pages'}.</strong> The site may be blocking us. You can add your own screenshots, or carry on without.
          </p>
          <ul className="mt-4 border-t">
            {missingPages.map((url) => (
              <li key={url} className="flex flex-wrap items-center justify-between gap-x-6 border-b">
                <span className="min-w-0 break-all">{url}</span>
                <button type="button" className="text-link" onClick={() => handleAddToPage(url)}>Add a screenshot</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ScreenshotGrid
        screenshots={screenshots}
        captureJobId={captureJobId}
        onScreenshotClick={handleScreenshotClick}
        onEditClick={handleEditClick}
        onDeleteClick={handleDeleteClick}
        onAddClick={handleAddClick}
        onAddToPage={handleAddToPage}
        onDeletePage={handleDeletePage}
        onRefreshScreenshots={handleRefreshScreenshots}
      />

      <div className="max-w-[640px]">
        <div className="flex items-center justify-between">
          <h2 className="text-[28px]">About the site</h2>
          {!isEditingConfig && <button type="button" className="text-link" onClick={() => setIsEditingConfig(true)}>Edit</button>}
        </div>
        {isEditingConfig ? (
          <div className="mt-4 space-y-5">
            <div>
              <Label htmlFor="review-org" className="mb-2 block">Organisation name</Label>
              <Input id="review-org" value={draftOrg} onChange={e => setDraftOrg(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="review-goal" className="mb-2 block">What should visitors do on the site?</Label>
              <Textarea id="review-goal" value={draftGoal} onChange={e => setDraftGoal(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleSaveConfig}>Save</Button>
              <Button variant="ghost" onClick={handleCancelConfig}>Cancel</Button>
            </div>
          </div>
        ) : (
          <dl className="mt-2 border-t">
            {[['Organisation', organizationName], ['Goal', primaryGoal]].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 border-b py-3">
                <dt className="text-slate-600">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="space-y-4 border-t pt-8">
        {(!organizationName || !primaryGoal) && <p className="text-amber-800">Save an organisation name and a goal before you start the analysis.</p>}
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={onBack} variant="outline">Back</Button>
          <Button onClick={onStartAnalysis} disabled={screenshots.length === 0 || isAnalyzing || !organizationName || !primaryGoal}>
            {isAnalyzing ? 'Starting…' : 'Start the analysis'}
          </Button>
        </div>
      </div>

      {/* Full-Screen Screenshot Modal */}
      <ScreenshotModal
        screenshots={screenshots}
        initialIndex={modalStartIndex}
        isOpen={isModalOpen}
        onClose={closeModal}
        captureJobId={captureJobId}
        onDelete={handleDeleteClick}
      />

      {/* Add/Edit Screenshot Modal */}
      <EditScreenshotModal
        isOpen={isEditModalOpen}
        onClose={closeEditModal}
        onSave={handleSaveScreenshot}
        editingScreenshot={editingScreenshot}
        editingIndex={editingIndex}
        captureJobId={captureJobId}
        addToPageMode={isAddToPageMode}
      />
    </div>
  );
}