import { NextResponse } from "next/server";
import { z } from "zod";
import { airportService } from "@/server/airports/service";

export async function GET(request: Request) {
  const parsed = z.string().trim().min(2).max(80).safeParse(new URL(request.url).searchParams.get("q"));
  if (!parsed.success) return NextResponse.json({ airports: [] });
  return NextResponse.json({ airports: await airportService.search(parsed.data) }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
