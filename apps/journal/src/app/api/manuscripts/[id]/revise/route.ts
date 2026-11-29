import { NextRequest, NextResponse } from "next/server";
import { prisma, USER_SELECT } from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { handleRouteError } from "@/shared/utils";
import { sendManuscriptRevisionEmail } from "@/server/mail";
import { trySendEmail } from "@/server/mailer";
import { enforceRateLimit } from "@/server/rate-limit";
import { createAuditLog } from "@/server/audit";
import type { Prisma, Role } from "@repo/database";
import { z } from "zod";

const reviseSchema = z.object({
  fileUrl: z
    .string()
    .refine(
      (value) =>
        value.startsWith("/") || z.string().url().safeParse(value).success,
      {
        message: "Invalid revised file URL",
      },
    ),
  responseLetter: z.string().trim().max(10000).optional(),
  changeSummary: z.string().trim().max(2000).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  const limited = enforceRateLimit(req, {
    bucket: "manuscript:revise",
    key: user.userId,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const { id } = await params;
    const body = await req.json();
    const { fileUrl, responseLetter, changeSummary } = reviseSchema.parse(body);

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

    const isEditor =
      user.role === "EDITOR" ||
      user.role === "ADMIN" ||
      user.role === "SUPER_ADMIN";

    // Ownership check first — before any status check
    const isAuthor = manuscript.authorId === user.userId;

    if (!isAuthor && !isEditor) {
      return NextResponse.json(
        { error: "Unauthorized: only the author or editorial office can submit revisions." },
        { status: 403 },
      );
    }

    if (manuscript.status !== "REVISION_REQUESTED") {
      return NextResponse.json(
        {
          error: `Cannot submit revision for manuscript in '${manuscript.status}' status. Revisions can only be uploaded when requested by the editor.`,
        },
        { status: 400 },
      );
    }

    const existingRevisions = Array.isArray(manuscript.revisions)
      ? (manuscript.revisions as unknown as Array<Record<string, unknown>>)
      : [];

    const revisionRound = existingRevisions.length + 1;

    const revisionEntry = {
      round: revisionRound,
      fileUrl,
      responseLetter: responseLetter || null,
      changeSummary: changeSummary || null,
      submittedAt: new Date().toISOString(),
      submittedBy: user.userId,
    };

    const updatedRevisions = [...existingRevisions, revisionEntry];

    const updated = await prisma.manuscript.update({
      where: { id },
      data: {
        fileUrl, // Update active file to point to latest revised version
        revisions: updatedRevisions as unknown as Prisma.InputJsonValue,
        status: "REVISED",
      },
      include: {
        author: { select: USER_SELECT },
      },
    });

    const { emailSent, emailError } = await trySendEmail(
      async () =>
        sendManuscriptRevisionEmail({
          authorEmail: manuscript.author.email,
          authorName: `${manuscript.author.firstName || ""} ${manuscript.author.lastName || ""}`.trim(),
          manuscriptTitle: manuscript.title,
          manuscriptId: manuscript.id,
          round: revisionRound,
        }),
      "Failed to send revision notification email",
      "Revision email send error",
    );

    await createAuditLog({
      actorId: user.userId,
      actorRole: user.role as Role,
      action: "MANUSCRIPT_REVISED",
      entityType: "MANUSCRIPT",
      entityId: manuscript.id,
      summary: `Uploaded revision round ${revisionRound} for manuscript "${manuscript.title}". Status moved to REVISED.`,
      metadata: {
        manuscriptId: manuscript.id,
        manuscriptTitle: manuscript.title,
        revisionRound,
        fileUrl,
      },
      req,
    });

    return NextResponse.json({
      message: `Revision round ${revisionRound} submitted successfully.`,
      manuscript: updated,
      emailSent,
      emailError,
    });
  } catch (error) {
    console.error("Revision submission error:", error);
    return handleRouteError(error);
  }
}

