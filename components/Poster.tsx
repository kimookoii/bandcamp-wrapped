"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { Background, Frame, INK, Lettering, type Box } from "@/components/Artwork";
import { mix, posterVars, type PosterDesign } from "@/lib/poster";
import { exportableCoverUrl, plural, type Story, type StoryAlbum, type WrappedData } from "@/lib/wrapped";

/** CSS size of the poster. Exported at 2x for a 1080 x 1920 PNG. */
export const POSTER_WIDTH = 540;
export const POSTER_HEIGHT = 960;

type PosterProps = { data: WrappedData; story: Story; design: PosterDesign };

/** Largest font size, up to `max`, at which one line of `text` fits `width`. */
const fit = (text: string, width: number, max: number, ratio: number) =>
  Math.min(max, width / (text.length * ratio));

function Cover({ album }: { album: StoryAlbum }) {
  const [failed, setFailed] = useState<string | null>(null);

  return (
    <div className="poster-cover">
      {album.image && failed !== album.image ? (
        <img src={exportableCoverUrl(album.image)} alt="" onError={() => setFailed(album.image)} />
      ) : (
        <span>{album.title}</span>
      )}
    </div>
  );
}

function List({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="poster-list">
      <h4>{title}</h4>
      <ol>
        {rows.map(([name, note], i) => (
          <li key={i}><b>{name}</b><small>{note}</small></li>
        ))}
      </ol>
    </section>
  );
}

const albumRows = (story: Story) =>
  story.albums.slice(0, 5).map((a): [string, string] => [a.title, a.artist]);

const artistRows = (story: Story) =>
  story.artists.slice(0, 5).map((a): [string, string] => [a.name, plural(a.count, "release")]);

function summary(data: WrappedData, story: Story): [string, string][] {
  return [
    story.scope === "year"
      ? [`Purchases in ${story.year}`, data.stats.purchases.toLocaleString("en-US")]
      : ["Artists", story.artistCount.toLocaleString("en-US")],
    ["In collection", data.totalItems.toLocaleString("en-US")],
    ["Busiest month", story.busiest?.name ?? "No dates"],
  ];
}

function TopLine({ story }: { story: Story }) {
  return (
    <div className="poster-top">
      <span>Bandcamp Wrapped <i>Unofficial</i></span>
      <span>@{story.username}</span>
    </div>
  );
}

function Foot({ story }: { story: Story }) {
  return (
    <div className="poster-foot">
      <span>{story.scope === "year" ? `Based on ${story.year} purchases` : "Based on the whole collection"}</span>
      <span>Not affiliated with Bandcamp</span>
    </div>
  );
}

function SummaryRow({ data, story }: { data: WrappedData; story: Story }) {
  return (
    <dl className="poster-summary">
      {summary(data, story).map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
    </dl>
  );
}

const CUTOUT_FRAMES: { box: Box; shape: "plaque" | "cushion"; tilt: number }[] = [
  { box: [40, 300, 480, 480], shape: "cushion", tilt: -3 },
  { box: [570, 290, 440, 440], shape: "plaque", tilt: 4 },
  { box: [60, 770, 280, 280], shape: "plaque", tilt: 5 },
  { box: [390, 740, 300, 300], shape: "cushion", tilt: -4 },
  { box: [740, 760, 290, 290], shape: "plaque", tilt: -5 },
];

function Cutout({ data, story, design }: PosterProps) {
  const { accent, pop } = design.colors;

  return (
    <>
      <svg viewBox="0 0 1080 1080">
        <rect width="1080" height="1080" fill={accent} />
        <svg width="1080" height="1080" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <Background pattern="waves" color={mix(accent, "#ffffff", 0.3)} />
        </svg>
        <g fill={pop} stroke={INK} strokeWidth="4">
          {[[1000, 90], [70, 260], [545, 700], [1030, 750]].map(([x, y]) => (
            <path key={x} transform={`translate(${x} ${y})`} d="M0-34 9-11 33-11 14 5 21 29 0 15-21 29-14 5-33-11-9-11Z" />
          ))}
        </g>
        {CUTOUT_FRAMES.map(({ box, shape, tilt }, i) => {
          const image = story.albums[i]?.image;
          return (
            <g key={i} transform={`rotate(${tilt} ${box[0] + box[2] / 2} ${box[1] + box[3] / 2})`}>
              <Frame box={box} shape={shape} edge={pop} src={image ? exportableCoverUrl(image) : undefined} />
            </g>
          );
        })}
        <Lettering lines={["WRAPPED", String(story.year)]} box={[110, 32, 860, 290]} edge={pop} tilt={-4} />
      </svg>

      <div className="poster-body">
        <TopLine story={story} />
        <div className="poster-genre">
          <span>Top Genre</span>
          <strong className="poster-chunky" style={{ fontSize: fit(story.genre, 380, 38, 0.82) }}>{story.genre}</strong>
        </div>
        <div className="poster-columns">
          <List title={story.albumsLabel} rows={albumRows(story)} />
          <List title="Top Artists" rows={artistRows(story)} />
        </div>
        <SummaryRow data={data} story={story} />
        <Foot story={story} />
      </div>
    </>
  );
}

function Classic({ data, story }: PosterProps) {
  return (
    <div className="poster-body">
      <TopLine story={story} />
      <div className="classic-title">WRAPPED <b>{story.year}</b></div>
      <p className="classic-tagline">Your year in independent music</p>

      <div className="classic-genre">
        <div>
          <span>Your top genre</span>
          <strong style={{ fontSize: fit(story.genre, 370, 60, 0.6) }}>{story.genre}</strong>
        </div>
        <div className="classic-stamp">Independent<br />by nature</div>
      </div>

      <div className="classic-albums">
        <h4>{story.albumsLabel}</h4>
        <div className="classic-row">
          {story.albums.slice(0, 5).map((a) => (
            <div key={`${a.title}-${a.artist}`}>
              <Cover album={a} />
              <b>{a.title}</b>
              <small>{a.artist}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="poster-columns">
        <List title="Top Artists" rows={artistRows(story)} />
        <div className="classic-summary">
          <h4>Your Summary</h4>
          <dl>
            {summary(data, story).map(([dt, dd]) => <div key={dt}><dd>{dd}</dd><dt>{dt}</dt></div>)}
          </dl>
        </div>
      </div>
      <Foot story={story} />
    </div>
  );
}

function Editorial({ data, story }: PosterProps) {
  const albums = story.albums.slice(0, 5);

  return (
    <div className="poster-body">
      <TopLine story={story} />
      <div className="editorial-title outlined">Wrapped {story.year}</div>
      <div className="editorial-band">
        Top Genre
        <strong className="poster-chunky" style={{ fontSize: fit(story.genre, 440, 58, 0.8) }}>{story.genre}</strong>
        <div className={`editorial-collage count-${albums.length}`}>
          {albums.map((a) => <Cover key={`${a.title}-${a.artist}`} album={a} />)}
        </div>
      </div>
      <div className="poster-columns">
        <List title={story.albumsLabel} rows={albumRows(story)} />
        <List title="Top Artists" rows={artistRows(story)} />
      </div>
      <SummaryRow data={data} story={story} />
      <Foot story={story} />
    </div>
  );
}

const VIEWS = { cutout: Cutout, classic: Classic, editorial: Editorial };

export function Poster({ ref, ...props }: PosterProps & { ref?: Ref<HTMLDivElement> }) {
  const { template, colors } = props.design;
  const View = VIEWS[template];

  return (
    <div className={`poster poster-${template}`} style={posterVars(colors)} ref={ref}>
      <View {...props} />
    </div>
  );
}

/** The poster scaled to the width of its container. */
export function PosterPreview(props: PosterProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setScale(node.clientWidth / POSTER_WIDTH));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="poster-preview" ref={frame}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <Poster {...props} />
      </div>
    </div>
  );
}
