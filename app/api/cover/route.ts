import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Same-origin copy of a Bandcamp cover for the PNG export. The image host sends
 * no CORS header, so the browser cannot read covers into the poster directly.
 * Only Bandcamp's image host is allowed.
 */
export async function GET(req: NextRequest) {
  let src: URL;

  try {
    src = new URL(req.nextUrl.searchParams.get("src") || "");
  } catch {
    return NextResponse.json({ error: "Invalid image URL." }, { status: 400 });
  }

  if (
    src.protocol !== "https:" ||
    src.port !== "" ||
    !src.hostname.endsWith(".bcbits.com")
  ) {
    return NextResponse.json({ error: "Image host not allowed." }, { status: 400 });
  }

  try {
    const upstream = await fetch(src, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const type = upstream.headers.get("content-type") || "";

    if (!upstream.ok || !/^image\/(jpeg|png|gif|webp)/.test(type)) {
      return NextResponse.json({ error: "Image unavailable." }, { status: 502 });
    }

    return new NextResponse(upstream.body, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image unavailable." }, { status: 502 });
  }
}
