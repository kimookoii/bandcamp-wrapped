
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type Item = {
  id: number | string;
  type?: string;
  title: string;
  artist: string;
  url?: string;
  artist_url?: string;
  image?: string;
  added?: string | number | null;
  purchase_date?: string | number | null;
  purchased_at?: string | number | null;
  date_added?: string | number | null;
  tags?: string[];
};

function getDate(item: Item): Date | null {
  const raw =
    item.purchase_date ??
    item.purchased_at ??
    item.added ??
    item.date_added;

  if (raw === null || raw === undefined || raw === "") return null;

  let date: Date;

  if (
    typeof raw === "number" ||
    /^\d{9,13}$/.test(String(raw))
  ) {
    const n = Number(raw);
    date = new Date(n < 1e12 ? n * 1000 : n);
  } else {
    date = new Date(raw);
  }

  return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeUsername(input: string) {
  const value = input
    .trim()
    .replace(/^https?:\/\/(www\.)?bandcamp\.com\//i, "")
    .replace(/\/$/, "");

  if (!/^[a-zA-Z0-9_-]+$/.test(value)) {
    throw new Error(
      "Enter a Bandcamp fan username or public profile URL."
    );
  }

  return value;
}

export async function GET(req: NextRequest) {
  try {
    const username = normalizeUsername(
      req.nextUrl.searchParams.get("username") || ""
    );

    const year = Number(
      req.nextUrl.searchParams.get("year") || "2026"
    );

    if (!Number.isInteger(year) || year < 2008 || year > 2100) {
      throw new Error("Invalid year.");
    }

    const apiKey = process.env.APISH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "The data connector is not configured yet. Add APISH_API_KEY to .env.local. The app uses a public-profile data provider and never asks for your Bandcamp password."
        },
        { status: 503 }
      );
    }

    let cursor: string | undefined;
    let profile: any = null;
    let favoriteGenre: string | null = null;

    const items: Item[] = [];
    const seen = new Set<string>();

    for (let page = 0; page < 30; page++) {
      const url = new URL(
        "https://api.api.sh/bandcamp/v1/fan"
      );

      url.searchParams.set("username", username);
      url.searchParams.set("tab", "collection");
      url.searchParams.set("count", "100");

      if (cursor) {
        url.searchParams.set("cursor", cursor);
      }

      const response = await fetch(url, {
        headers: { "x-api-key": apiKey },
        cache: "no-store"
      });

      const payload = await response.json();

      if (!response.ok || payload.success === false) {
        return NextResponse.json(
          {
            error:
              payload.error ||
              `Data provider returned ${response.status}.`
          },
          {
            status: response.status === 404 ? 404 : 502
          }
        );
      }

      profile = payload;

      // Ambil genre favorit dari profil Bandcamp.
      // Simpan nilainya agar tidak hilang saat pagination.
      if (
        typeof payload.favorite_genre === "string" &&
        payload.favorite_genre.trim()
      ) {
        favoriteGenre = payload.favorite_genre.trim();
      }

      if (Array.isArray(payload.items)) {
        // Pages overlap: each holds up to 100 items, but next_cursor only
        // advances by 20. Without this check most items count up to 5 times.
        for (const item of payload.items as Item[]) {
          const key = `${item.type}:${item.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          items.push(item);
        }
      }

      cursor = payload.next_cursor || undefined;

      if (!cursor) break;
    }

    const dated = items
      .map(item => ({
        item,
        date: getDate(item)
      }))
      .filter(x => x.date !== null) as {
        item: Item;
        date: Date;
      }[];

    const inYear = dated
      .filter(x => x.date.getFullYear() === year)
      .sort(
        (a, b) => a.date.getTime() - b.date.getTime()
      );

    const artistCounts = new Map<string, number>();
    const genreCounts = new Map<string, number>();
    const monthly = Array(12).fill(0) as number[];

    for (const row of inYear) {
      artistCounts.set(
        row.item.artist,
        (artistCounts.get(row.item.artist) || 0) + 1
      );

      monthly[row.date.getMonth()]++;

      for (const tag of row.item.tags || []) {
        genreCounts.set(
          tag,
          (genreCounts.get(tag) || 0) + 1
        );
      }
    }

    const topArtists = [...artistCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const albumCounts = new Map<
      string,
      {
        title: string;
        artist: string;
        count: number;
        image?: string;
      }
    >();

    for (const row of inYear) {
      const key = `${row.item.title}\u0000${row.item.artist}`;
      const current = albumCounts.get(key);

      if (current) {
        current.count++;
      } else {
        albumCounts.set(key, {
          title: row.item.title,
          artist: row.item.artist,
          count: 1,
          image: row.item.image
        });
      }
    }

    const topAlbums = [...albumCounts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(
        album =>
          [
            album.title,
            album.artist,
            album.count,
            album.image
          ] as [string, string, number, string?]
      );

    const topGenres = [...genreCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const coverage = items.length
      ? Math.round((dated.length / items.length) * 100)
      : 0;

    // A cursor left after the last page means the page limit was reached.
    const truncated = cursor
      ? `Only the first ${items.length} of ${profile?.collection_count ?? "all"} collection items were read, so this report is incomplete.`
      : undefined;

    const dateWarning =
      dated.length === 0
        ? "The public data source did not return purchase timestamps. We cannot accurately calculate purchases for this year from collection membership alone. No collection item has been treated as a 2026 purchase."
        : coverage < 100
          ? "Some public collection items have no purchase timestamp. They are excluded from the yearly purchase totals, so the report may be incomplete."
          : undefined;

    const warning =
      [truncated, dateWarning].filter(Boolean).join(" ") || undefined;

    return NextResponse.json({
      username,
      name: profile?.name,
      url: profile?.url,
      image: profile?.image,

      // Genre favorit dari profil Bandcamp.
      favorite_genre: favoriteGenre,

      items,
      yearItems: inYear.map(row => row.item),
      totalItems: items.length,
      datedItems: dated.length,
      undatedItems: items.length - dated.length,
      year,
      source: "api.sh public fan profile",
      warning,
      purchaseDateCoverage: coverage,

      stats: {
        purchases: inYear.length,
        artists: artistCounts.size,
        topArtist: topArtists[0]?.[0] || "",
        topArtistCount: topArtists[0]?.[1] || 0,
        topGenres,
        topAlbums,
        monthly,
        topArtists,
        first: inYear[0]?.item,
        last: inYear[inYear.length - 1]?.item
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error."
      },
      { status: 400 }
    );
  }
}
