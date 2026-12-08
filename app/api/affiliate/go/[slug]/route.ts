import { NextResponse } from "next/server";
import { recordAffiliateClick } from "@/services/content";
import { getCurrentUser } from "@/lib/session";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
import { fail } from "@/lib/http";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    await rateLimit(`affiliate-click:${slug}:${clientIp(request)}`, 30, 60 * 1000);
    const user = await getCurrentUser().catch(() => null);
    const url = await recordAffiliateClick(slug, user?.id);
    return NextResponse.redirect(url);
  } catch (error) {
    return fail(error);
  }
}
