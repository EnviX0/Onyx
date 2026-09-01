import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), route: z.string().trim().min(3).max(200), honeypot: z.string().max(0) });
export async function POST(request: Request) {
  const result = schema.safeParse(await request.json());
  if (!result.success) return NextResponse.json({ error: "Enter a valid email and preferred route." }, { status: 400 });
  await prisma.emptyLegInterest.create({ data: { email: result.data.email, route: result.data.route } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
