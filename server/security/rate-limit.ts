import { prisma } from "@/lib/prisma";

export async function consumeRateLimit(key: string, limit = 5, windowMinutes = 60) {
  const now = new Date(); const expiresAt = new Date(now.getTime() + windowMinutes * 60_000);
  return prisma.$transaction(async (transaction) => {
    const current = await transaction.rateLimitBucket.findUnique({ where: { key } });
    if (!current || current.expiresAt <= now) { await transaction.rateLimitBucket.upsert({ where: { key }, update: { count: 1, windowStart: now, expiresAt }, create: { key, count: 1, windowStart: now, expiresAt } }); return true; }
    if (current.count >= limit) return false;
    await transaction.rateLimitBucket.update({ where: { key }, data: { count: { increment: 1 } } }); return true;
  });
}
