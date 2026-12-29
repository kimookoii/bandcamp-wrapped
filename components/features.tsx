import type { ReactNode } from "react";
import { Artwork, MonthlyArtwork } from "@/components/Artwork";
import { MONTHS, MONTHS_LONG, plural, type Story, type StoryAlbum, type WrappedData } from "@/lib/wrapped";

/** One part of the report, shown both as a tile on the page and as a slide. */
export type Feature = {
  id: string;
  section: string;
  title: string;
  deck: string;
  art: ReactNode;
  detail?: ReactNode;
};

export function scopeLabel(story: Story) {
  return story.scope === "year" ? String(story.year) : "Whole collection";
}

export function AlbumLink({ album }: { album: Pick<StoryAlbum, "title" | "url"> }) {
  return album.url ? (
    <a href={album.url} target="_blank" rel="noreferrer">{album.title}</a>
  ) : (
    <>{album.title}</>
  );
}

export function RankList({ rows }: { rows: { name: ReactNode; note?: string; value?: ReactNode }[] }) {
  return (
    <ol className="rank-list">
      {rows.map((row, i) => (
        <li key={i}>
          <span className="rank">{i + 1}</span>
          <span className="rank-name">
            {row.name}
            {row.note && <small>{row.note}</small>}
          </span>
          {row.value !== undefined && <span className="rank-value">{row.value}</span>}
        </li>
      ))}
    </ol>
  );
}

export function buildFeatures(data: WrappedData, story: Story): Feature[] {
  const { stats } = data;
  const { year, covers, albums, artists, busiest } = story;
  const isYear = story.scope === "year";
  const where = isYear ? `in ${year}` : "in your collection";
  const rotate = (n: number) => [...covers.slice(n % (covers.length || 1)), ...covers];
  const topArtist = artists[0];
  const { first, last } = stats;
  const soloArtist = artists.length < 2 || artists[0].count > artists[1].count;
  const busiestMonths = busiest ? MONTHS_LONG.filter((_, i) => stats.monthly[i] === busiest.count) : [];

  return [
    {
      id: "genre",
      section: "Top Genre",
      title: story.genre,
      deck: story.genreNote,
      art: (
        <Artwork
          words={story.genre}
          covers={covers}
          layout="left"
          palette="rose"
          pattern="waves"
          year={year}
          label={`Top genre: ${story.genre}`}
        />
      ),
      detail: stats.topGenres.length > 1 && (
        <RankList rows={stats.topGenres.slice(0, 5).map(([name, value]) => ({ name, value }))} />
      ),
    },
    {
      id: "albums",
      section: story.albumsLabel,
      title: albums.length
        ? `${albums[0].title}${albums.length > 1 ? ` and ${plural(albums.length - 1, "more album")}` : ""}`
        : "No albums found",
      deck: story.albumsNote,
      art: (
        <Artwork
          words={story.albumsLabel}
          covers={rotate(1)}
          layout="pair"
          palette="sage"
          pattern="waves"
          year={year}
          label={`Covers: ${story.albumsLabel}`}
        />
      ),
      detail: (
        <RankList
          rows={albums.map((a) => ({
            name: <AlbumLink album={a} />,
            note: a.artist,
            value: a.count > 1 ? `×${a.count}` : undefined,
          }))}
        />
      ),
    },
    {
      id: "artists",
      section: "Top Artists",
      title: topArtist?.name ?? "No artists found",
      deck: topArtist ? `${plural(topArtist.count, "release")} ${where}${soloArtist ? ", more than any other artist" : ", level with other artists at the top"}.` : "",
      art: (
        <Artwork
          words="Top Artists"
          covers={artists.flatMap((a) => a.image ?? [])}
          layout="right"
          palette="aqua"
          pattern="stripes"
          year={year}
          label={topArtist ? `Cover by ${topArtist.name}` : "Top artists"}
        />
      ),
      detail: (
        <RankList rows={artists.slice(0, 5).map((a) => ({ name: a.name, value: a.count }))} />
      ),
    },
    {
      id: "monthly",
      section: "Monthly Activity",
      title: busiest
        ? busiestMonths.length > 1
          ? `${busiestMonths.slice(0, -1).join(", ")} and ${busiestMonths.at(-1)} were your busiest months`
          : `${busiest.name} was your busiest month`
        : "No purchase dates to chart",
      deck: busiest
        ? `${plural(busiest.count, "purchase")} ${busiestMonths.length > 1 ? "in each of them" : `in ${busiest.name} ${year}`}.`
        : `The public data has no dated purchases for ${year}.`,
      art: <MonthlyArtwork monthly={stats.monthly} year={year} />,
      detail: busiest && (
        <p className="slide-note">
          You bought music in {plural(stats.monthly.filter(Boolean).length, "month")} of {year}, starting in{" "}
          {MONTHS[stats.monthly.findIndex(Boolean)]}.
        </p>
      ),
    },
    {
      id: "summary",
      section: "Music Summary",
      title: isYear
        ? `${plural(stats.purchases, "purchase")}, ${plural(story.artistCount, "artist")}`
        : `${plural(data.totalItems, "release")}, ${plural(story.artistCount, "artist")}`,
      deck: `Your public collection now holds ${plural(data.totalItems, "release")}.`,
      art: (
        <Artwork
          words={(isYear ? stats.purchases : data.totalItems).toLocaleString("en-US")}
          covers={rotate(2)}
          layout="left"
          palette="teal"
          pattern="rays"
          year={year}
          label={`${isYear ? stats.purchases : data.totalItems} releases`}
        />
      ),
      detail: (
        <dl className="facts">
          <div><dt>Top genre</dt><dd>{story.genre}</dd></div>
          <div><dt>Top artist</dt><dd>{topArtist?.name ?? "Not available"}</dd></div>
          <div><dt>Busiest month</dt><dd>{busiest?.name ?? "Not available"}</dd></div>
        </dl>
      ),
    },
    {
      id: "statistics",
      section: "Other Statistics",
      title: first && last ? "From first find to latest" : "How complete is this data?",
      deck:
        first && last
          ? `You opened ${year} with ${first.title}. Your latest dated purchase is ${last.title}.`
          : `${plural(data.datedItems, "item")} of ${data.totalItems.toLocaleString("en-US")} have a purchase date.`,
      art: (
        <Artwork
          words={first && last ? "First to Last" : "The Numbers"}
          covers={[first, last].flatMap((r) => (typeof r?.image === "string" ? r.image : [])).concat(rotate(3))}
          layout="pair"
          palette="clay"
          pattern="dots"
          year={year}
          label={first && last ? `Covers of ${first.title} and ${last.title}` : "Collection statistics"}
        />
      ),
      detail: (
        <dl className="facts">
          {first && <div><dt>First purchase</dt><dd>{first.title}<small>{first.artist}</small></dd></div>}
          {last && <div><dt>Latest dated purchase</dt><dd>{last.title}<small>{last.artist}</small></dd></div>}
          <div><dt>Items with a purchase date</dt><dd>{data.purchaseDateCoverage}%</dd></div>
        </dl>
      ),
    },
  ];
}
