"use client";

import { useState } from "react";
import { PALETTES, TEMPLATES, type PosterColors, type PosterDesign } from "@/lib/poster";
import { albumKey, type StoryAlbum } from "@/lib/wrapped";

const MAX_PICKS = 5;

const COLOR_FIELDS: [keyof PosterColors, string][] = [
  ["background", "Background"],
  ["accent", "Main color"],
  ["pop", "Highlight"],
];

const keyOf = (a: StoryAlbum) => albumKey(a.title, a.artist);

export function PosterEditor({
  design,
  onDesignChange,
  albums,
  picks,
  onPicksChange,
}: {
  design: PosterDesign;
  onDesignChange: (design: PosterDesign) => void;
  albums: StoryAlbum[];
  picks: StoryAlbum[];
  onPicksChange: (picks: StoryAlbum[]) => void;
}) {
  const [query, setQuery] = useState("");
  const { colors } = design;
  const picked = new Set(picks.map(keyOf));
  const needle = query.trim().toLowerCase();
  const matches = albums.filter((a) => `${a.title} ${a.artist}`.toLowerCase().includes(needle));

  function toggle(album: StoryAlbum) {
    onPicksChange(
      picked.has(keyOf(album)) ? picks.filter((p) => keyOf(p) !== keyOf(album)) : [...picks, album]
    );
  }

  return (
    <div className="editor">
      <fieldset>
        <legend>Design</legend>
        <div className="editor-options">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={design.template === t.id}
              onClick={() => onDesignChange({ ...design, template: t.id })}
            >
              {t.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Colors</legend>
        <div className="editor-options">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              type="button"
              className="swatch"
              title={p.name}
              aria-label={p.name}
              aria-pressed={COLOR_FIELDS.every(([k]) => colors[k] === p.colors[k])}
              onClick={() => onDesignChange({ ...design, colors: p.colors })}
            >
              {COLOR_FIELDS.map(([k]) => <i key={k} style={{ background: p.colors[k] }} />)}
            </button>
          ))}
        </div>
        <div className="editor-colors">
          {COLOR_FIELDS.map(([k, label]) => (
            <label key={k}>
              <input
                type="color"
                value={colors[k]}
                onChange={(e) => onDesignChange({ ...design, colors: { ...colors, [k]: e.target.value } })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <details>
        <summary>Choose my top albums ({picks.length}/{MAX_PICKS})</summary>
        <input
          className="album-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title or artist"
          aria-label="Search your albums"
        />
        <div className="album-options">
          {matches.map((a) => {
            const checked = picked.has(keyOf(a));
            return (
              <label key={keyOf(a)}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && picks.length >= MAX_PICKS}
                  onChange={() => toggle(a)}
                />
                <span>{a.title}<small>{a.artist}</small></span>
              </label>
            );
          })}
          {!matches.length && <p className="form-note">No album matches.</p>}
        </div>
        {picks.length > 0 && (
          <p className="form-note">
            <button type="button" className="text-button" onClick={() => onPicksChange([])}>Clear my picks</button>
          </p>
        )}
      </details>
    </div>
  );
}
