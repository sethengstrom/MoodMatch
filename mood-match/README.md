# MoodMatch

Find cannabinoid profiles for your desired mood and discover dispensaries near you.

## Features

- **Mood selector** — Choose from Relaxed, Social, Creative, Sleepy, Focused, or Energetic
- **Cannabinoid ratios** — See suggested THC, CBD, CBN, CBG, and THCv ratios for your mood
- **Location check** — Enter your ZIP code to verify you're in a legal adult-use state
- **Dispensary finder** — View demo dispensaries in your state with links to their websites
- **Product tips** — Get search guidance for finding matching edibles on dispensary menus

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- [Zippopotam](https://zippopotam.us) (free ZIP → city/state API)

## Project Structure

- `src/lib/moodConfig.ts` — Mood-to-cannabinoid profile mappings
- `src/lib/legalStates.ts` — Legal adult-use state list
- `src/lib/dispensaries.ts` — Demo dispensary data (replace with API in production)
- `src/app/api/zip/[zip]/route.ts` — ZIP code lookup endpoint

## Disclaimer

For educational purposes only. Not medical advice. 21+ only. Consume only where legal.
