import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { handleRouteError } from "@/shared/utils";
import { createAuditLog } from "@/server/audit";
import type { Role, AuditAction } from "@repo/database";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  if (!["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;

    const manuscript = await prisma.manuscript.findUnique({
      where: { id },
      select: { id: true, title: true, publishedArticleId: true, status: true },
    });

    if (!manuscript) {
      return NextResponse.json(
        { error: "Manuscript not found" },
        { status: 404 },
      );
    }

    // Soft-withdraw instead of permanent cascade deletion to preserve audit history
    await prisma.$transaction(async (tx) => {
      if (manuscript.publishedArticleId) {
        await tx.article.update({
          where: { id: manuscript.publishedArticleId },
          data: { published: false },
        });
      }

      await tx.manuscript.update({
        where: { id: manuscript.id },
        data: { status: "WITHDRAWN" },
      });
    });

    await createAuditLog({
      actorId: user.userId,
      actorRole: user.role as Role,
      action: "MANUSCRIPT_WITHDRAWN" as AuditAction,
      entityType: "MANUSCRIPT",
      entityId: manuscript.id,
      summary: `Withdrew manuscript "${manuscript.title}" (ID: ${manuscript.id}).`,
      metadata: {
        manuscriptTitle: manuscript.title,
        previousStatus: manuscript.status,
      },
      req,
    });

    return NextResponse.json({ message: "Manuscript successfully withdrawn." });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  params: { params: Promise<{ id: string }> },
) {
  return DELETE(req, params);
}
