# Bandcamp Wrapped Unofficial

A Next.js app that turns a public fan collection profile into an ordered Wrapped slideshow, an editorial three-column report and a 9:16 poster.

## Features
- Public fan profile lookup; no Bandcamp password is requested.
- Slideshow that starts as soon as the profile loads: genre, albums, artists, months, summary, statistics, then the poster with its download button. Arrow keys, Space (pause) and Escape work.
- Editorial report page with artwork built from the real album covers.
- Single-page poster containing top genre, up to five top albums, top artists, and a year summary.
- Poster editor: three designs, eight color sets plus free color pickers, and a picker for your own five top albums.
- PNG export designed for Instagram Stories (9:16; export at 2x from the 540 × 960 CSS poster for 1080 × 1920 output).
- Supporting dashboard with monthly purchases, artists, genres, and first/latest dated purchase.
- Only items with a date recognized by the current data adapter are included in year-specific purchase stats.

## Setup

1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your API.SH key:

   ```env
   APISH_API_KEY=your_api_sh_key_here
   ```

4. Run `npm run dev` and open http://localhost:3000.

## Data limitations

Bandcamp does not provide an official public API for a fan's complete purchase history. This project currently uses a third-party API.SH public fan profile endpoint. Availability and meaning of purchase-date fields depend on that provider and should be verified against real responses. If purchase timestamps are missing, the app warns that the yearly purchase report is incomplete rather than treating every item in a collection as a purchase in the selected year.

The provider response currently does not expose reliable listening counts or spending totals in the fields used by this app. Therefore the poster does not invent “most listened” data or total money spent. “Top albums” are ranked by repeated matching album entries in the dated purchase set; if every entry is unique, the returned order is used as the tie-breaker and should be understood as a selection of albums from that year's purchases, not a listening ranking.

Album covers on the page are loaded from provider URLs. Bandcamp's image host sends no CORS header, so the poster loads its covers through `/api/cover`, which only accepts `bcbits.com` images.

If no dated purchase exists for the selected year, albums and artists are taken from the whole public collection and labelled "Whole collection". Yearly purchase figures stay at zero.

## Structure

- `app/page.tsx`: search, report page, PNG export
- `app/api/wrapped/route.ts`: API.SH data and statistics
- `app/api/cover/route.ts`: cover images for the PNG export
- `components/`: `Artwork` (16:9 illustrations), `features` (report content), `Slideshow`, `Poster`, `Dashboard`
- `components/PosterEditor.tsx`, `lib/poster.ts`: poster designs, colors and album picks
- `lib/wrapped.ts`: types and data shaped for display

## Important

Keep `.env.local` private. Never commit API keys to GitHub. This is an unofficial fan project and is not affiliated with Bandcamp.
