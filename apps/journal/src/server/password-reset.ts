import { randomBytes, createHash } from "crypto";
import { prisma } from "@/server/db/prisma";

const RESET_TOKEN_TTL_MS = 1000 * 60 * 60;

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function buildPasswordResetUrl(token: string) {
  return `/auth/reset-password?token=${encodeURIComponent(token)}`;
}

export async function createPasswordResetToken(userId: string) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(token);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export async function consumePasswordResetToken(token: string) {
  const tokenHash = hashResetToken(token);

  // Atomically mark the token as used only if it is still valid.
  // Using updateMany with the full validity predicate in WHERE eliminates the
  // TOCTOU race: a concurrent request with the same token will find count === 0
  // because the first request already set usedAt, so only one ever succeeds.
  const updated = await prisma.passwordResetToken.updateMany({
    where: {
      tokenHash,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { usedAt: new Date() },
  });

  if (updated.count === 0) {
    // Token not found, already used, or expired
    return null;
  }

  // Fetch the now-consumed record so the caller gets the linked user
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      },
    },
  });

  return record;
}
