import { AlbumLink, RankList } from "@/components/features";
import { MONTHS, type Story, type WrappedData } from "@/lib/wrapped";

/** Every figure of the report as plain text columns. */
export function Dashboard({ data, story }: { data: WrappedData; story: Story }) {
  const { stats } = data;
  const max = Math.max(1, ...stats.monthly);

  return (
    <div className="dashboard">
      <dl className="metrics">
        <div><dt>Verified purchases</dt><dd>{stats.purchases}</dd></div>
        <div><dt>Artists supported</dt><dd>{stats.artists}</dd></div>
        <div><dt>Dated items</dt><dd>{data.datedItems}/{data.totalItems}</dd></div>
        <div><dt>Date coverage</dt><dd>{data.purchaseDateCoverage}%</dd></div>
      </dl>

      <div className="grid">
        <section>
          <h3>Purchases by month</h3>
          <div className="month-list">
            {stats.monthly.map((n, i) => (
              <div key={i}>
                <span>{MONTHS[i]}</span>
                <span className="month-track"><i style={{ width: `${(n / max) * 100}%` }} /></span>
                <span>{n}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3>Top artists{story.scope === "collection" && " in your collection"}</h3>
          <RankList rows={story.artists.map((a) => ({ name: a.name, value: a.count }))} />
        </section>

        <section>
          <h3>Genres</h3>
          <RankList
            rows={
              stats.topGenres.length
                ? stats.topGenres.map(([name, value]) => ({ name, value }))
                : [{ name: story.genre, value: data.favorite_genre ? "Profile" : undefined }]
            }
          />
          <h3>Timeline</h3>
          <dl className="facts">
            <div>
              <dt>First purchase</dt>
              <dd>{stats.first ? <AlbumLink album={stats.first} /> : "Not available"}<small>{stats.first?.artist}</small></dd>
            </div>
            <div>
              <dt>Latest dated purchase</dt>
              <dd>{stats.last ? <AlbumLink album={stats.last} /> : "Not available"}<small>{stats.last?.artist}</small></dd>
            </div>
          </dl>
        </section>
      </div>

      <p className="footnote">
        Purchase totals include only releases with a verifiable purchase timestamp in {data.year}. Public
        collection visibility and source data may be incomplete.
      </p>
    </div>
  );
}
