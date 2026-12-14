import { NextRequest, NextResponse } from "next/server";
import { prisma, MANUSCRIPT_INCLUDE } from "@/server/db/prisma";
import { requireAuth } from "@/server/auth";
import { sendManuscriptSubmissionEmail } from "@/server/public-mail";
import { getAppBaseUrl } from "@/server/env";
import { handleRouteError } from "@/shared/utils";
import { enforceRateLimit } from "@/server/rate-limit";
import { createAuditLog } from "@/server/audit";
import type { Prisma, Role } from "@repo/database";
import { z } from "zod";

const fileUrlSchema = (label: string) =>
  z
    .string()
    .refine(
      (value) =>
        value.startsWith("/") || z.string().url().safeParse(value).success,
      {
        message: `Invalid ${label} URL`,
      },
    );

const manuscriptSchema = z.object({
  title: z.string().min(3),
  abstract: z.string().min(10, "Abstract must be at least 10 characters."),
  keywords: z.array(z.string().min(1)).optional(),
  articleType: z
    .enum([
      "RESEARCH_ARTICLE",
      "REVIEW_ARTICLE",
      "CASE_STUDY",
      "SHORT_COMMUNICATION",
      "EDITORIAL",
      "LETTER_TO_EDITOR",
      "BOOK_REVIEW",
    ])
    .optional()
    .default("RESEARCH_ARTICLE"),
  fileUrl: fileUrlSchema("manuscript file"),
  titlePageUrl: fileUrlSchema("title page file"),
  coverLetterUrl: fileUrlSchema("cover letter file"),
  dataAppendixUrl: fileUrlSchema("data appendix file").optional(),
  coverLetter: z.string().trim().max(5000).optional(),
  conflictOfInterest: z.string().trim().max(2000).optional(),
  fundingInfo: z.string().trim().max(2000).optional(),
  ethicsApproval: z.string().trim().max(2000).optional(),
  dataAvailability: z.string().trim().max(2000).optional(),
  coAuthors: z
    .array(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
        affiliation: z.string().min(1),
        orcid: z.string().optional(),
      }),
    )
    .max(25)
    .optional(),
  doubleBlindConfirmed: z.boolean().refine((val) => val === true, {
    message: "You must confirm the manuscript file is anonymized for double-blind review.",
  }),
  apcAgreed: z.boolean().refine((val) => val === true, {
    message: "You must accept the Article Processing Charge terms.",
  }),
  noRefundAgreed: z.boolean().refine((val) => val === true, {
    message: "You must acknowledge the non-refundable policy.",
  }),
});

export async function POST(req: NextRequest) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  if (!["AUTHOR", "EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json(
      { error: "Only author or editor accounts can submit manuscripts." },
      { status: 403 },
    );
  }

  const limited = enforceRateLimit(req, {
    bucket: "manuscript:create",
    key: user.userId,
    limit: 8,
    windowMs: 60 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = manuscriptSchema.parse(body);

    const manuscript = await prisma.manuscript.create({
      data: {
        title: parsed.title,
        abstract: parsed.abstract,
        keywords: parsed.keywords || [],
        articleType: parsed.articleType,
        fileUrl: parsed.fileUrl,
        titlePageUrl: parsed.titlePageUrl,
        coverLetterUrl: parsed.coverLetterUrl,
        dataAppendixUrl: parsed.dataAppendixUrl,
        coverLetter: parsed.coverLetter,
        conflictOfInterest: parsed.conflictOfInterest,
        fundingInfo: parsed.fundingInfo,
        ethicsApproval: parsed.ethicsApproval,
        dataAvailability: parsed.dataAvailability,
        apcAgreed: true,
        noRefundAgreed: true,
        coAuthors:
          parsed.coAuthors && parsed.coAuthors.length > 0
            ? (parsed.coAuthors as unknown as Prisma.InputJsonValue)
            : undefined,
        authorId: user.userId,
        status: "SUBMITTED",
      },
    });

    try {
      await sendManuscriptSubmissionEmail({
        authorEmail: user.email,
        manuscriptTitle: manuscript.title,
        manuscriptId: manuscript.id,
        dashboardUrl: `${getAppBaseUrl(req)}/dashboard`,
      });
    } catch (mailError) {
      console.error("Manuscript submission email error:", mailError);
    }

    await createAuditLog({
      actorId: user.userId,
      actorRole: user.role as Role,
      action: "MANUSCRIPT_SUBMITTED",
      entityType: "MANUSCRIPT",
      entityId: manuscript.id,
      summary: `Submitted manuscript "${manuscript.title}".`,
      metadata: {
        manuscriptTitle: manuscript.title,
      },
      req,
    });

    return NextResponse.json({ manuscript }, { status: 201 });
  } catch (error) {
    console.error("Create manuscript error:", error);
    return handleRouteError(error);
  }
}

export async function GET(req: NextRequest) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter");

    let whereClause: Prisma.ManuscriptWhereInput = {};

    if (filter === "my" || user.role === "AUTHOR") {
      whereClause = { authorId: user.userId };
    } else if (
      (filter === "all" || !filter) &&
      (user.role === "ADMIN" || user.role === "EDITOR")
    ) {
      // No extra filter — return all
    } else {
      whereClause = { authorId: user.userId };
    }

    const manuscripts = await prisma.manuscript.findMany({
      where: whereClause,
      include: MANUSCRIPT_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ manuscripts });
  } catch (error) {
    console.error("Get manuscripts error:", error);
    return handleRouteError(error);
  }
}
