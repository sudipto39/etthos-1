import { NextRequest, NextResponse } from "next/server";
import { prisma, USER_SELECT } from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { handleRouteError } from "@/shared/utils";
import { getAppBaseUrl } from "@/server/env";
import { sendManuscriptDecisionEmail } from "@/server/mail";
import { trySendEmail } from "@/server/mailer";
import { enforceRateLimit } from "@/server/rate-limit";
import { createAuditLog } from "@/server/audit";
import type { Role, Status } from "@repo/database";
import { z } from "zod";

const decisionSchema = z.object({
  decision: z.enum([
    "ACCEPT",
    "MINOR_REVISIONS",
    "MAJOR_REVISIONS",
    "REJECT",
  ]),
  decisionNote: z
    .string()
    .trim()
    .min(5, "Decision letter / comments must be at least 5 characters.")
    .max(10000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  if (!["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const limited = enforceRateLimit(req, {
    bucket: "manuscript:decision",
    key: user.userId,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const { id } = await params;
    const body = await req.json();
    const { decision, decisionNote } = decisionSchema.parse(body);

    const manuscript = await prisma.manuscript.findUnique({
      where: { id },
      include: {
        author: { select: USER_SELECT },
        assignments: {
          include: {
            review: true,
          },
        },
      },
    });

    if (!manuscript) {
      return NextResponse.json(
        { error: "Manuscript not found" },
        { status: 404 },
      );
    }

    // Guard against re-deciding terminal states
    if (["PUBLISHED", "WITHDRAWN"].includes(manuscript.status)) {
      return NextResponse.json(
        {
          error: `Cannot record editorial decision for a manuscript in '${manuscript.status}' status.`,
        },
        { status: 400 },
      );
    }

    // State machine: decision requires the manuscript to have been reviewed
    const reviewableStatuses = ["UNDER_REVIEW", "AWAITING_DECISION", "REVISED"];
    if (!reviewableStatuses.includes(manuscript.status)) {
      return NextResponse.json(
        {
          error: `Editorial decisions can only be made on manuscripts under review. Current status: '${manuscript.status}'.`,
        },
        { status: 400 },
      );
    }

    // Require at least one submitted review before allowing a decision
    const submittedReviewCount = manuscript.assignments.filter(
      (a) => a.status === "SUBMITTED"
    ).length;
    if (submittedReviewCount === 0) {
      return NextResponse.json(
        { error: "At least one peer review must be submitted before recording an editorial decision." },
        { status: 400 },
      );
    }

    let newStatus: Status;
    if (decision === "ACCEPT") {
      newStatus = "ACCEPTED";
    } else if (decision === "REJECT") {
      newStatus = "REJECTED";
    } else {
      // MINOR_REVISIONS or MAJOR_REVISIONS
      newStatus = "REVISION_REQUESTED";
    }

    const updated = await prisma.manuscript.update({
      where: { id },
      data: {
        status: newStatus,
        decisionNote,
        decidedAt: new Date(),
      },
      include: {
        author: { select: USER_SELECT },
      },
    });

    const { emailSent, emailError } = await trySendEmail(
      async () =>
        sendManuscriptDecisionEmail({
          authorEmail: manuscript.author.email,
          authorName: `${manuscript.author.firstName || ""} ${manuscript.author.lastName || ""}`.trim(),
          manuscriptTitle: manuscript.title,
          manuscriptId: manuscript.id,
          decision,
          decisionNote,
          dashboardUrl: `${getAppBaseUrl(req)}/dashboard`,
        }),
      "Failed to send decision email",
      "Decision email send error",
    );

    await createAuditLog({
      actorId: user.userId,
      actorRole: user.role as Role,
      action: "MANUSCRIPT_DECISION",
      entityType: "MANUSCRIPT",
      entityId: manuscript.id,
      summary: `Recorded editorial decision "${decision}" for manuscript "${manuscript.title}". Status moved to ${newStatus}.`,
      metadata: {
        manuscriptId: manuscript.id,
        manuscriptTitle: manuscript.title,
        decision,
        newStatus,
      },
      req,
    });

    return NextResponse.json({
      message: `Editorial decision recorded successfully as ${decision}.`,
      manuscript: updated,
      emailSent,
      emailError,
    });
  } catch (error) {
    console.error("Editorial decision error:", error);
    return handleRouteError(error);
  }
}

