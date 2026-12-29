export type Release = {
  id: number | string;
  type?: string;
  title: string;
  artist: string;
  url?: string;
  artist_url?: string;
  image?: unknown;
  added?: string | number | null;
  purchase_date?: string | number | null;
  purchased_at?: string | number | null;
  date_added?: string | number | null;
  tags?: string[];
};

/** Response of GET /api/wrapped. */
export type WrappedData = {
  username: string;
  name?: string;
  url?: string;
  image?: unknown;
  favorite_genre?: string | null;
  items: Release[];
  yearItems: Release[];
  totalItems: number;
  datedItems: number;
  undatedItems: number;
  year: number;
  source: string;
  warning?: string;
  purchaseDateCoverage: number;
  stats: {
    purchases: number;
    artists: number;
    topArtist: string;
    topArtistCount: number;
    topGenres: [string, number][];
    topAlbums: [string, string, number, unknown?][];
    monthly: number[];
    topArtists: [string, number][];
    first?: Release;
    last?: Release;
  };
};

export type StoryAlbum = {
  title: string;
  artist: string;
  count: number;
  image: string | null;
  url?: string;
};

export type StoryArtist = { name: string; count: number; image: string | null };

/** Everything the UI shows, derived once from the API response. */
export type Story = {
  /**
   * "year": the API found dated purchases in the selected year.
   * "collection": it found none, so albums and artists describe the whole
   * public collection instead, and the UI must label them that way.
   */
  scope: "year" | "collection";
  username: string;
  profileUrl: string;
  year: number;
  genre: string;
  genreNote: string;
  albums: StoryAlbum[];
  /** Heading for `albums`. Only says "top" when something backs the ranking. */
  albumsLabel: string;
  albumsNote: string;
  /** Every release the user can pick a favorite from. */
  albumPool: StoryAlbum[];
  artists: StoryArtist[];
  artistCount: number;
  busiest: { name: string; count: number } | null;
  covers: string[];
};

export const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

export function normalizeImageUrl(value: unknown): string | null {
  if (!value) return null;

  if (Array.isArray(value)) {
    for (const item of value) {
      const result = normalizeImageUrl(item);
      if (result) return result;
    }
    return null;
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return (
      normalizeImageUrl(obj.url) ||
      normalizeImageUrl(obj.src) ||
      normalizeImageUrl(obj.image)
    );
  }

  if (typeof value !== "string") return null;
  const cleaned = value.trim();
  return /^https?:\/\//.test(cleaned) ? cleaned : null;
}

/** Bandcamp serves each cover in fixed sizes, chosen by the _NN suffix. */
const COVER_SIZE = { medium: 16, large: 10 } as const;

export function coverUrl(url: string, size: keyof typeof COVER_SIZE) {
  return url.replace(
    /(bcbits\.com\/img\/a\d+)_\d+\.(jpg|png)/,
    `$1_${COVER_SIZE[size]}.$2`
  );
}

/** Proxy Bandcamp artwork through the Vercel backend for poster export. */
export function exportableCoverUrl(url: string) {
  const apiBase = "https://bandcamp-wrapped.vercel.app";

  return /^https:\/\/[^/]+\.bcbits\.com\//.test(url)
    ? `${apiBase}/api/cover?src=${encodeURIComponent(coverUrl(url, "medium"))}`
    : url;
}

export const albumKey = (title: string, artist: string) => `${title}\u0000${artist}`;

/** `picks` are the user's own favorite albums; they replace the automatic ones. */
export function buildStory(data: WrappedData, picks: StoryAlbum[] = []): Story {
  const { stats } = data;
  const scope = stats.purchases > 0 ? "year" : "collection";
  const pool = scope === "year" ? data.yearItems : data.items;

  const byAlbum = new Map<string, Release>();
  const byArtist = new Map<string, { count: number; image: string | null }>();

  for (const item of pool) {
    const key = albumKey(item.title, item.artist);
    if (!byAlbum.has(key)) byAlbum.set(key, item);

    const entry = byArtist.get(item.artist) ?? { count: 0, image: null };
    entry.count++;
    entry.image ??= normalizeImageUrl(item.image);
    byArtist.set(item.artist, entry);
  }

  // Favorites can come from any year, including items without a purchase date.
  const allAlbums = new Map(
    data.items.map((item) => [albumKey(item.title, item.artist), item])
  );
  const albumPool: StoryAlbum[] = [...allAlbums.values()].map((item) => ({
    title: item.title,
    artist: item.artist,
    count: 1,
    image: normalizeImageUrl(item.image),
    url: item.url,
  }));

  const automatic: StoryAlbum[] =
    scope === "year"
      ? stats.topAlbums.map(([title, artist, count, image]) => ({
        title,
        artist,
        count,
        image: normalizeImageUrl(image),
        url: byAlbum.get(albumKey(title, artist))?.url,
      }))
      : albumPool.slice(0, 5);

  const albums = picks.length ? picks : automatic;
  const hasRepeats = scope === "year" && (automatic[0]?.count ?? 0) > 1;
  const noPlays = "Bandcamp shares no play counts, so you can pick your own favorites for the poster.";
  const [albumsLabel, albumsNote] = picks.length
    ? ["My Top Albums", "Your own favorites."]
    : hasRepeats
      ? ["Top Albums", `The releases you bought most often in ${data.year}.`]
      : scope === "year"
        ? [`Albums From ${data.year}`, `The first releases you bought in ${data.year}. ${noPlays}`]
        : ["Albums From My Collection", `A selection from your public collection. ${noPlays}`];

  const ranked: [string, number][] =
    scope === "year"
      ? stats.topArtists
      : [...byArtist.entries()]
        .map(([name, { count }]): [string, number] => [name, count])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

  const artists = ranked.map(([name, count]) => ({
    name,
    count,
    image: byArtist.get(name)?.image ?? null,
  }));

  const max = Math.max(0, ...stats.monthly);
  const covers = [
    ...albums.map((a) => a.image),
    ...artists.map((a) => a.image),
    ...pool.map((i) => normalizeImageUrl(i.image)),
  ].filter((url): url is string => url !== null);

  const [topGenre] = stats.topGenres;

  return {
    scope,
    username: data.username,
    profileUrl: data.url || `https://bandcamp.com/${data.username}`,
    year: data.year,
    genre: topGenre?.[0] || data.favorite_genre || "Undiscovered",
    genreNote: topGenre
      ? `Tagged on ${plural(topGenre[1], "release")} you bought in ${data.year}.`
      : data.favorite_genre
        ? "The favorite genre on your Bandcamp profile."
        : "Your public data does not include any genre tags.",
    albums,
    albumsLabel,
    albumsNote,
    albumPool,
    artists,
    artistCount: scope === "year" ? stats.artists : byArtist.size,
    busiest: max
      ? { name: MONTHS_LONG[stats.monthly.indexOf(max)], count: max }
      : null,
    covers: [...new Set(covers)].slice(0, 12),
  };
}
