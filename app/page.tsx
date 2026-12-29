"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Disc3, Download, Play } from "lucide-react";
import { Artwork } from "@/components/Artwork";
import { Dashboard } from "@/components/Dashboard";
import { AlbumLink, buildFeatures, scopeLabel, type Feature } from "@/components/features";
import { Poster, POSTER_HEIGHT, POSTER_WIDTH, PosterPreview } from "@/components/Poster";
import { PosterEditor } from "@/components/PosterEditor";
import { Slideshow } from "@/components/Slideshow";
import { canShareFile, downloadFile, exportPoster } from "@/lib/exportPoster";
import { DEFAULT_DESIGN, type PosterDesign } from "@/lib/poster";
import { buildStory, coverUrl, plural, type StoryAlbum, type WrappedData } from "@/lib/wrapped";

const YEARS = [2026, 2025, 2024];

const STEPS = [
  {
    title: "Find your fan page",
    text: "Enter the username from your public Bandcamp fan profile.",
    words: "Find You",
    layout: "left",
    palette: "rose",
    pattern: "waves",
  },
  {
    title: "Gather the data",
    text: "We read public collection metadata. No Bandcamp password is requested.",
    words: "Dig In",
    layout: "right",
    palette: "sage",
    pattern: "lines",
  },
  {
    title: "Look back",
    text: "Watch your Wrapped, then download the poster for your story.",
    words: "Look Back",
    layout: "pair",
    palette: "aqua",
    pattern: "stripes",
  },
] as const;

function Tile({ feature, meta }: { feature: Feature; meta: string }) {
  return (
    <article className="tile" id={feature.id}>
      {feature.art}
      <p className="meta"><b>{feature.section}</b> · {meta}</p>
      <h3>{feature.title}</h3>
      <p className="tile-text">{feature.deck}</p>
    </article>
  );
}

function AlbumTile({ album, rank, meta }: { album: StoryAlbum; rank: number; meta: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <article className="tile">
      <div className="album-art">
        {album.image && !failed ? (
          <img src={coverUrl(album.image, "large")} alt={`${album.title} cover`} onError={() => setFailed(true)} />
        ) : (
          <Disc3 aria-label="Cover not available" />
        )}
      </div>
      <p className="meta"><b>Album {rank}</b> · {meta}</p>
      <h3><AlbumLink album={album} /></h3>
      <p className="tile-text">
        by {album.artist}
        {album.count > 1 && ` · ${plural(album.count, "purchase")}`}
      </p>
    </article>
  );
}

export default function Home() {
  const [username, setUsername] = useState("");
  const [year, setYear] = useState(YEARS[0]);
  const [data, setData] = useState<WrappedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  /** Finished PNG waiting for the second tap that iPhone and iPad need. */
  const [readyFile, setReadyFile] = useState<File | null>(null);

  const [design, setDesign] = useState<PosterDesign>(DEFAULT_DESIGN);
  const [picks, setPicks] = useState<StoryAlbum[]>([]);

  const posterRef = useRef<HTMLDivElement>(null);

  const story = useMemo(() => (data ? buildStory(data, picks) : null), [data, picks]);
  const features = useMemo(() => (data && story ? buildFeatures(data, story) : []), [data, story]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setExportError("");
    setData(null);

    try {
      const API_BASE = "https://bandcamp-wrapped.vercel.app";

      const res = await fetch(
        `${API_BASE}/api/wrapped?username=${encodeURIComponent(username)}&year=${year}`
      );
      const json = await res.json();

      if (!res.ok) throw new Error(json.error || "Could not load this profile.");
      if (!json.totalItems) throw new Error("This profile has no public collection to wrap.");

      setPicks([]);
      setData(json);
      setPlaying(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // A prepared PNG no longer matches once the poster changes.
  useEffect(() => setReadyFile(null), [data, picks, design]);

  async function downloadPoster() {
    const node = posterRef.current;
    if (!node || !story) return;

    setExporting(true);
    setExportError("");

    try {
      const png = await exportPoster(node, {
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        background: design.colors.background,
      });
      const file = new File([png], `bandcamp-wrapped-${story.username}-${story.year}.png`, { type: "image/png" });

      // Safari only opens the share sheet directly from a tap, not after waiting.
      if (canShareFile(file)) setReadyFile(file);
      else downloadFile(file);
    } catch (err) {
      console.error("Poster export failed:", err);
      setExportError("The poster could not be exported. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  async function savePoster(file: File) {
    setExportError("");

    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      // Closing the share sheet is not an error.
      if (err instanceof Error && err.name === "AbortError") return;
      console.error("Sharing the poster failed:", err);
      downloadFile(file);
    }
  }

  const form = (
    <form onSubmit={search} className="search-form">
      <label htmlFor="username">Bandcamp fan username</label>
      <div className="search-row">
        <span>bandcamp.com/</span>
        <input
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="your-username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </div>
      <div className="form-row">
        <label htmlFor="year">Year</label>
        <select id="year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {YEARS.map((y) => <option key={y}>{y}</option>)}
        </select>
        <button className="button" disabled={loading || exporting}>
          {loading ? "Reading…" : "Show my Wrapped"}
        </button>
      </div>
      <div role="status">
        {loading && (
          <p className="form-note">Reading your public collection. Large collections can take a few minutes.</p>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && <p className="form-note">Public profile only. No login required.</p>}
    </form>
  );

  const posterControls = story && (
    <>
      {/* The poster must not change while it is being exported. */}
      <div inert={exporting}>
        <PosterEditor
          design={design}
          onDesignChange={setDesign}
          albums={story.albumPool}
          picks={picks}
          onPicksChange={setPicks}
        />
      </div>
      <button
        className="button"
        onClick={() => (readyFile ? savePoster(readyFile) : downloadPoster())}
        disabled={exporting}
      >
        <Download size={17} /> {exporting ? "Preparing PNG…" : readyFile ? "Save poster" : "Download poster"}
      </button>
      <p className="form-note" role="status">
        {readyFile
          ? "Your poster is ready. Tap Save poster, then choose Save Image."
          : "PNG, 1080 × 1920 px, ready for Instagram Stories."}
      </p>
      {exportError && <p className="error" role="alert">{exportError}</p>}
    </>
  );

  const meta = story ? scopeLabel(story) : "";

  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <a className="wordmark" href="#top">Bandcamp Wrapped <i>Unofficial</i></a>
          <nav>
            {story && <a href="#report">Report</a>}
            {story && <a href="#poster">Poster</a>}
            <a href="#how">How it works</a>
          </nav>
        </div>
      </header>

      <main className="wrap" id="top">
        {data && story ? (
          <>
            <article className="lead">
              <div className="lead-art">
                <Artwork
                  words={`${story.year} Wrapped`}
                  covers={story.covers}
                  layout="lead"
                  palette="lilac"
                  pattern="dots"
                  year={story.year}
                  label={`Album covers from the collection of ${story.username}`}
                  notes
                />
              </div>
              <div className="lead-text">
                <p className="meta"><b>Wrapped {story.year}</b> · @{story.username}</p>
                <h1>{story.scope === "year" ? `The Best of Your ${story.year}` : "The Best of Your Collection"}</h1>
                <p className="deck">
                  {story.scope === "year"
                    ? `${plural(data.stats.purchases, "purchase")} from ${plural(story.artistCount, "artist")}. Here is the music you brought home.`
                    : `No dated purchases were found for ${story.year}, so this is a look at your whole public collection.`}
                </p>
                <p className="byline">
                  By <a href={story.profileUrl} target="_blank" rel="noreferrer">{data.name || story.username}</a>
                </p>
                <button className="button" onClick={() => setPlaying(true)}>
                  <Play size={16} /> Play again
                </button>
              </div>
            </article>

            <div className="grid" id="report">
              {features.map((f) => (
                <Tile key={f.id} feature={f} meta={f.id === "monthly" ? String(story.year) : meta} />
              ))}
            </div>

            {story.albums.length > 0 && (
              <section>
                <div className="section-head">
                  <h2 className="outlined">{story.albumsLabel}</h2>
                  <a href={story.profileUrl} target="_blank" rel="noreferrer">see collection</a>
                </div>
                <div className="grid">
                  {story.albums.map((album, i) => (
                    <AlbumTile key={`${album.title}-${album.artist}`} album={album} rank={i + 1} meta={picks.length ? "My pick" : meta} />
                  ))}
                </div>
              </section>
            )}

            <section id="numbers">
              <div className="section-head"><h2 className="outlined">The Numbers</h2></div>
              {data.warning && (
                <p className="notice">
                  <b>Data limitation.</b> {data.warning} {data.datedItems} dated items, {data.undatedItems} without
                  purchase dates.
                </p>
              )}
              <Dashboard data={data} story={story} />
            </section>

            <section id="poster">
              <div className="section-head"><h2 className="outlined">Story Poster</h2></div>
              <div className="poster-section">
                <PosterPreview data={data} story={story} design={design} />
                <div>
                  <p className="meta"><b>Instagram Story</b> · 9:16</p>
                  <h3>Take your {story.year} with you</h3>
                  <p className="deck">Choose a design, colors and your favorite albums.</p>
                  {posterControls}
                </div>
              </div>
            </section>

            <section>
              <div className="section-head"><h2 className="outlined">Another Fan</h2></div>
              {form}
            </section>

            {/* Always full size, so the PNG is 1080 x 1920 on every screen. */}
            <div className="poster-source" aria-hidden="true">
              <Poster data={data} story={story} design={design} ref={posterRef} />
            </div>

            {playing && (
              <Slideshow
                slides={features
                  .filter((f) => f.id !== "monthly" || story.busiest)
                  .map((f) => ({ ...f, meta: f.id === "monthly" ? String(story.year) : meta }))}
                onClose={() => setPlaying(false)}
                finale={
                  <article className="finale">
                    <PosterPreview data={data} story={story} design={design} />
                    <div className="lead-text">
                      <p className="meta"><b>Story Poster</b> · {story.year}</p>
                      <h2>That was your {story.scope === "year" ? story.year : "collection"}</h2>
                      <p className="deck">Make the poster yours, then save it for your story.</p>
                      {posterControls}
                    </div>
                  </article>
                }
              />
            )}
          </>
        ) : (
          <article className="lead">
            <div className="lead-art">
              <Artwork
                words="Your Year in Music"
                layout="lead"
                palette="lilac"
                pattern="dots"
                year={year}
                label="Illustration of records in decorative frames"
                notes
              />
            </div>
            <div className="lead-text">
              <p className="meta"><b>Wrapped {year}</b> · Unofficial fan project</p>
              <h1>Your Year on Bandcamp, Wrapped</h1>
              <p className="deck">A look back at the independent music you brought home.</p>
              {form}
            </div>
          </article>
        )}

        <section id="how">
          <div className="section-head"><h2 className="outlined">How It Works</h2></div>
          <div className="grid">
            {STEPS.map((step, i) => (
              <article className="tile" key={step.title}>
                <Artwork
                  words={step.words}
                  layout={step.layout}
                  palette={step.palette}
                  pattern={step.pattern}
                  year={year}
                  label=""
                />
                <p className="meta"><b>Step {i + 1}</b></p>
                <h3>{step.title}</h3>
                <p className="tile-text">{step.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <span className="wordmark">Bandcamp Wrapped <i>Unofficial</i></span>
          <p>Not affiliated with, endorsed by, or connected to Bandcamp. Made for the love of independent music.</p>
        </div>
      </footer>
    </>
  );
}
