import { NextResponse } from "next/server";
import prisma from "@/lib/database";
import { CREDITS_PER_ANALYSIS, failAnalysisRun } from "@/lib/analysis-runs";
import { pipelineFetch } from "@/lib/pipeline";
import { withoutImageLinks } from "@/lib/private-images";
import { getPreviousScan } from "@/lib/report-utils";
import { getUserId } from "@/lib/session";
import { validateAndNormalizeUrl } from "@/lib/validations";
import type { Screenshot } from "@/types";

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = withoutImageLinks(await request.json().catch(() => null));
  const analysisData = body?.analysisData;
  const captureJobId = body?.captureJobId;
  if (!analysisData || typeof captureJobId !== "string" || !captureJobId) {
    return NextResponse.json(
      { error: "Missing required fields: analysisData and captureJobId" },
      { status: 400 }
    );
  }

  // Page URLs are opened by the pipeline's browser, so hold them to the same rules as the site URL
  const screenshots: Screenshot[] = Array.isArray(analysisData.screenshots) ? analysisData.screenshots : [];
  const blocked = screenshots.find(
    (s) => /^https?:/i.test(String(s?.url)) && !validateAndNormalizeUrl(s.url).isValid
  );
  if (blocked) {
    return NextResponse.json({ error: `This page URL is not allowed: ${blocked.url}` }, { status: 400 });
  }

  // The pipeline's visitor tasks start from the site URL
  const site = validateAndNormalizeUrl(String(analysisData.websiteUrl ?? ""));
  if (!site.isValid) {
    return NextResponse.json({ error: site.error }, { status: 400 });
  }

  let runId: number;
  let previousScan: ReturnType<typeof getPreviousScan>;
  try {
    const latestRun = await prisma.analysisRun.findFirst({
      where: { captureJobId, project: { userId } },
      orderBy: { createdAt: "desc" },
    });
    if (!latestRun) {
      return NextResponse.json({ error: "Capture not found. Please capture the site again." }, { status: 404 });
    }

    // Another analysis of the same capture can't show what changed
    previousScan = getPreviousScan(await prisma.analysisRun.findFirst({
      where: { projectId: latestRun.projectId, status: "completed", captureJobId: { not: captureJobId } },
      orderBy: { createdAt: "desc" },
      select: { id: true, finalReport: true },
    }));

    // Charge the credit and mark the run as started together
    runId = await prisma.$transaction(async (tx) => {
      const charged = await tx.user.updateMany({
        where: { id: userId, credits: { gte: CREDITS_PER_ANALYSIS } },
        data: { credits: { decrement: CREDITS_PER_ANALYSIS } },
      });
      if (charged.count === 0) throw new Error("INSUFFICIENT_CREDITS");

      const started = {
        status: "analyzing",
        progress: { stage: "analyzing", startedAt: new Date().toISOString() },
      };
      const reused = await tx.analysisRun.updateMany({
        where: { id: latestRun.id, status: { in: ["pending", "failed"] } },
        data: started,
      });
      if (reused.count === 1) return latestRun.id;

      // This capture already has a report: keep it, and record the new analysis separately
      const run = await tx.analysisRun.create({
        data: { projectId: latestRun.projectId, captureJobId, ...started },
      });
      return run.id;
    });

    // Update org name and purpose on the project now that the user has confirmed them
    await prisma.project.update({
      where: { id: latestRun.projectId },
      data: {
        orgName: analysisData.organizationName || undefined,
        orgPurpose: analysisData.sitePurpose || undefined,
        targetAudience: analysisData.targetAudience || undefined,
        primaryGoal: analysisData.primaryGoal || undefined,
        industry: analysisData.industry || undefined,
      },
    }).catch((err: unknown) => {
      console.warn("Failed to update project org details:", err);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_CREDITS") {
      return NextResponse.json(
        { error: "Insufficient credits. Redeem a voucher code to run more analyses." },
        { status: 402 }
      );
    }
    console.error("start-analysis route error:", error);
    return NextResponse.json({ error: "Failed to start analysis" }, { status: 500 });
  }

  // From here the credit is spent, so every failure must go through failAnalysisRun
  try {
    const response = await pipelineFetch("/api/analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ analysisData: { ...analysisData, websiteUrl: site.normalizedUrl, previousScan, analysisRunId: runId }, captureJobId }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      await failAnalysisRun(runId, "The analysis could not be started.");
      return NextResponse.json(
        { error: `Analysis service error: ${errorText}` },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const result = await response.json();
    return NextResponse.json({
      success: true,
      analysisJobId: result.jobId,
      analysisRunId: runId,
      status: result.status,
      message: result.message,
    });
  } catch (error) {
    console.error("start-analysis route error:", error);
    await failAnalysisRun(runId, "The analysis could not be started.");
    return NextResponse.json({ error: "Failed to start analysis" }, { status: 502 });
  }
}

export async function GET(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json({ error: "Missing jobId" }, { status: 400 });
  }

  try {
    const response = await pipelineFetch(`/api/analysis/${encodeURIComponent(jobId)}`);

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `Analysis service error: ${errorText}` },
        { status: response.status === 404 ? 404 : 502 }
      );
    }

    const result = await response.json();
    // Normally already refunded by the pipeline's own callback; covers a pipeline restart
    if (result.status === "failed" && result.analysisRunId) {
      await failAnalysisRun(result.analysisRunId, result.error || "Analysis failed");
    }
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get analysis status";
    console.error("start-analysis GET route error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
