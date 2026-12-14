import { NextRequest, NextResponse } from "next/server";
import {
  prisma,
  MANUSCRIPT_INCLUDE,
  USER_SELECT,
  REVIEWER_SELECT,
} from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { handleRouteError } from "@/shared/utils";
import type { Role } from "@repo/database";

export async function GET(req: NextRequest) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  try {
    const account = await prisma.user.findUnique({
      where: { id: user.userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isReviewer: true,
      },
    });

    if (!account) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const reviewerRoles: Role[] = [
      "REVIEWER",
      "EDITOR",
      "ADMIN",
      "SUPER_ADMIN",
    ];
    const isEditor =
      user.role === "EDITOR" ||
      user.role === "ADMIN" ||
      user.role === "SUPER_ADMIN";

    const [
      rawMyManuscripts,
      rawPendingAssignments,
      submittedReviews,
      reviewerDirectory,
      editorManuscripts,
      auditLogs,
    ] = await Promise.all([
      prisma.manuscript.findMany({
        where: { authorId: user.userId },
        include: MANUSCRIPT_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
      prisma.reviewAssignment.findMany({
        where: {
          reviewerId: user.userId,
          status: { in: ["ASSIGNED", "ACCEPTED"] },
        },
        include: {
          manuscript: {
            select: {
              id: true,
              title: true,
              abstract: true,
              status: true,
              fileUrl: true,
              dataAppendixUrl: true,
              updatedAt: true,
              // Double-Blind: author details, titlePageUrl, and coverLetterUrl omitted completely from reviewer query
            },
          },
          editor: { select: USER_SELECT },
        },
        orderBy: { invitedAt: "desc" },
      }),
      prisma.review.findMany({
        where: { reviewerId: user.userId },
        include: {
          manuscript: { select: { id: true, title: true, status: true } },
          assignment: { select: { id: true, status: true, submittedAt: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      isEditor
        ? prisma.user.findMany({
            where: {
              isActive: true,
              OR: [{ role: { in: reviewerRoles } }, { isReviewer: true }],
            },
            select: REVIEWER_SELECT,
            orderBy: [{ role: "asc" }, { firstName: "asc" }],
          })
        : Promise.resolve([]),
      isEditor
        ? prisma.manuscript.findMany({
            include: MANUSCRIPT_INCLUDE,
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
      isEditor
        ? prisma.auditLog.findMany({
            take: 12,
            orderBy: { createdAt: "desc" },
            include: {
              actor: { select: USER_SELECT },
            },
          })
        : Promise.resolve([]),
    ]);

    // Double-Blind & Abstract-Only Gate for Reviewers:
    // If an assignment is not yet accepted, hide the fileUrl so reviewer only sees the title and abstract.
    const pendingAssignments = rawPendingAssignments.map((assignment) => {
      const isAccepted = assignment.status === "ACCEPTED";
      return {
        ...assignment,
        manuscript: assignment.manuscript
          ? {
              ...assignment.manuscript,
              fileUrl: isAccepted ? assignment.manuscript.fileUrl : null,
              dataAppendixUrl: isAccepted
                ? assignment.manuscript.dataAppendixUrl
                : null,
            }
          : null,
      };
    });

    // Double-Blind Anonymization for Authors:
    // Mask reviewer identities as "Reviewer 1", "Reviewer 2" and strip confidential comments to editor.
    const myManuscripts = rawMyManuscripts.map((manuscript) => {
      const reviewerIdMap = new Map<string, string>();
      let reviewerIndex = 1;

      const getAnonymousLabel = (reviewerId?: string | null) => {
        if (!reviewerId) return "Reviewer";
        if (!reviewerIdMap.has(reviewerId)) {
          reviewerIdMap.set(reviewerId, `Reviewer ${reviewerIndex++}`);
        }
        return reviewerIdMap.get(reviewerId)!;
      };

      const maskedAssignments = manuscript.assignments.map((assignment) => {
        const anonLabel = getAnonymousLabel(assignment.reviewerId);
        return {
          ...assignment,
          editorNotes: null, // strip internal notes
          reviewer: assignment.reviewer
            ? {
                id: `masked-${assignment.id}`,
                firstName: anonLabel,
                lastName: "",
                email: "",
                role: "REVIEWER" as Role,
                isReviewer: true,
              }
            : null,
        };
      });

      const maskedReviews = manuscript.reviews.map((rev) => {
        const anonLabel = getAnonymousLabel(rev.reviewerId);
        return {
          ...rev,
          confidentialComments: null, // strip confidential notes meant only for editors
          reviewer: rev.reviewer
            ? {
                id: `masked-${rev.id}`,
                firstName: anonLabel,
                lastName: "",
                email: "",
              }
            : null,
        };
      });

      return {
        ...manuscript,
        assignments: maskedAssignments,
        reviews: maskedReviews,
      };
    });

    return NextResponse.json({
      user: account,
      author: { manuscripts: myManuscripts },
      reviewer: { pendingAssignments, submittedReviews },
      editor: {
        manuscripts: editorManuscripts,
        reviewers: reviewerDirectory,
        auditLogs,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return handleRouteError(error);
  }
}
