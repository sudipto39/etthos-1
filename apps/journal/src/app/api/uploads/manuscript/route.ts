import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth";
import { enforceRateLimit } from "@/server/rate-limit";
import { saveManuscriptFile, type UploadKind } from "@/server/storage";
import { handleRouteError } from "@/shared/utils";

const ALLOWED_UPLOAD_KINDS = new Set<UploadKind>([
  "manuscript",
  "title-page",
  "cover-letter",
  "data-appendix",
]);

export async function POST(req: NextRequest) {
  const user = await requireAuth(req);
  if (user instanceof NextResponse) return user;

  const limited = enforceRateLimit(req, {
    bucket: "manuscript:upload",
    key: user.userId,
    limit: 24,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawKind = formData.get("kind");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    const kind: UploadKind =
      typeof rawKind === "string" &&
      ALLOWED_UPLOAD_KINDS.has(rawKind as UploadKind)
        ? (rawKind as UploadKind)
        : "manuscript";

    const uploaded = await saveManuscriptFile(file, kind);

    return NextResponse.json({ file: uploaded }, { status: 201 });
  } catch (error) {
    console.error("Manuscript upload error:", error);
    return handleRouteError(error);
  }
}
