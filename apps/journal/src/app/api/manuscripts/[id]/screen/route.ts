import { NextRequest, NextResponse } from "next/server";
import { prisma, USER_SELECT } from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { handleRouteError } from "@/shared/utils";
import { sendManuscriptDeskRejectedEmail } from "@/server/mail";
import { trySendEmail } from "@/server/mailer";
import { enforceRateLimit } from "@/server/rate-limit";
import { createAuditLog } from "@/server/audit";
import type { Role } from "@repo/database";
import { z } from "zod";

const screenSchema = z
  .object({
    action: z.enum(["PASS", "DESK_REJECT"]),
    reason: z.string().trim().max(4000).optional(),
    screeningNotes: z.string().trim().max(4000).optional(),
  })
  .refine(
    (data) => {
      if (data.action === "DESK_REJECT") {
        return Boolean(data.reason && data.reason.length >= 5);
      }
      return true;
    },
    {
      message: "A specific desk rejection reason (minimum 5 characters) is required.",
      path: ["reason"],
    },
  );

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
    bucket: "manuscript:screen",
    key: user.userId,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const { id } = await params;
    const body = await req.json();
    const { action, reason, screeningNotes } = screenSchema.parse(body);

    const manuscript = await prisma.manuscript.findUnique({
      where: { id },
      include: {
        author: { select: USER_SELECT },
      },
    });

    if (!manuscript) {
      return NextResponse.json(
        { error: "Manuscript not found" },
        { status: 404 },
      );
    }

    // Only allow screening on un-adjudicated submissions
    const allowableStatuses = ["SUBMITTED", "SCREENING"];
    if (!allowableStatuses.includes(manuscript.status)) {
      return NextResponse.json(
        {
          error: `Cannot screen manuscript in '${manuscript.status}' status. Only submitted manuscripts can be screened.`,
        },
        { status: 400 },
      );
    }

    if (action === "DESK_REJECT") {
      const updated = await prisma.manuscript.update({
        where: { id },
        data: {
          status: "DESK_REJECTED",
          deskRejectReason: reason,
          screeningNotes: screeningNotes || manuscript.screeningNotes,
          decidedAt: new Date(),
        },
      });

      const { emailSent, emailError } = await trySendEmail(
        async () =>
          sendManuscriptDeskRejectedEmail({
            authorEmail: manuscript.author.email,
            authorName: `${manuscript.author.firstName || ""} ${manuscript.author.lastName || ""}`.trim(),
            manuscriptTitle: manuscript.title,
            manuscriptId: manuscript.id,
            reason,
          }),
        "Failed to send desk rejection notice",
        "Desk rejection email error",
      );

      await createAuditLog({
        actorId: user.userId,
        actorRole: user.role as Role,
        action: "MANUSCRIPT_DESK_REJECTED",
        entityType: "MANUSCRIPT",
        entityId: manuscript.id,
        summary: `Desk rejected manuscript "${manuscript.title}". Reason: ${reason}`,
        metadata: {
          manuscriptId: manuscript.id,
          manuscriptTitle: manuscript.title,
          reason,
        },
        req,
      });

      return NextResponse.json({
        message: "Manuscript desk rejected.",
        manuscript: updated,
        emailSent,
        emailError,
      });
    }

    // Action === "PASS"
    const updated = await prisma.manuscript.update({
      where: { id },
      data: {
        status: "UNDER_REVIEW",
        screeningNotes: screeningNotes || manuscript.screeningNotes,
      },
    });

    await createAuditLog({
      actorId: user.userId,
      actorRole: user.role as Role,
      action: "MANUSCRIPT_SCREENED",
      entityType: "MANUSCRIPT",
      entityId: manuscript.id,
      summary: `Passed initial screening for manuscript "${manuscript.title}".`,
      metadata: {
        manuscriptId: manuscript.id,
        manuscriptTitle: manuscript.title,
        screeningNotes,
      },
      req,
    });

    return NextResponse.json({
      message: "Manuscript passed screening and moved to reviewer assignment.",
      manuscript: updated,
    });
  } catch (error) {
    console.error("Manuscript screening error:", error);
    return handleRouteError(error);
  }
}

