@AGENTS.md

# Bugsopedia

Mobile field guide (iOS, Android, tablet) for bugs: snap a photo, the app identifies the bug
and shows name, habitat, region, diet and fun facts; each find is "caught" into a personal collection.

## Layout
- `src/app/` Expo Router screens (`index` collection, `result` scan result, `entry/[id]` detail)
- `src/lib/` identify client, collection storage (AsyncStorage), types, theme
- `src/components/` shared UI
- `backend/` Cloudflare Worker that proxies photos to Claude vision (keeps the API key off-device)

## Rules
- Never put `ANTHROPIC_API_KEY` in the app. It lives only in the Worker (`wrangler secret`).
- The app reads the backend URL from `EXPO_PUBLIC_API_URL` (local `.env`, never committed).
- The Claude model is the `MODEL` var in `backend/wrangler.toml`; changing it needs `npx wrangler deploy`. Verify with `GET <worker-url>/health`.
- Daily scan caps (`LIMIT_*` in `wrangler.toml`, counters in the `LIMITS` KV namespace) are the cost ceiling; do not remove or loosen them without asking.
- Node 22.19+ is required (use nvm). Full setup, troubleshooting and roadmap are in `README.md`.
- Original branding only: no Pokémon names, art, sounds or trade dress.
- Support phones and tablets: lay out with `useWindowDimensions`, test both.
- Facts must be accurate; when unsure, lower `confidence` and say so rather than guess.
- `src/lib/types.ts` `Identification` is the contract between backend and app; change both together.
- Check with `npx tsc --noEmit` and `npx expo lint` before finishing.

## Agents (`.claude/agents/`)
mobile-ui, identification, species-data, qa-tester.
