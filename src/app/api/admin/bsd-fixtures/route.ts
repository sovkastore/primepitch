import { adminGuard } from "@/lib/admin-auth";
import { NextResponse } from "next/server";
import { countBsdRequest } from "@/lib/bsd-events";
import { bsdEventsForDate, utcDay } from "@/lib/bsd";

export const dynamic = "force-dynamic";
export const revalidate = 0;


export async function GET(req: Request) {
  const denied = await adminGuard(req as unknown as Request);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date"); // e.g., '2026-08-09'
    
    // BSD v2 (lib/bsd.ts): the day's matches, every page, in the old shape.
    // Admin-only and rare, so this one goes straight to BSD; counted so the
    // usage figure in admin stays complete.
    const day = date || utcDay(0);
    let fixtures = await bsdEventsForDate<{ event_date?: string }>(day, () => countBsdRequest("admin fixtures"));
    fixtures = fixtures.filter((f) => f.event_date && f.event_date.startsWith(day));
    
    return NextResponse.json({ fixtures });
  } catch (error: any) {
    console.error("Failed to fetch BSD fixtures:", error);
    return NextResponse.json({ error: error.message, fixtures: [] }, { status: 500 });
  }
}
