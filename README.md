# Bugsopedia
Bugsopedia is a field guide in your pocket. Snap a photo of any bug and the app identifies it instantly, showing its name, habitat, region, diet and fun facts. Catch every species you find, build your personal bug collection and fill in your encyclopedia. Made with Expo for iOS, Android and tablets.

## Getting started

```bash
npm install
cp .env.example .env      # set EXPO_PUBLIC_API_URL to your deployed Worker
npx expo start            # scan the QR code with Expo Go, or press i / a for a simulator
```

### Backend (bug identification)

The app never holds the Claude API key. Photos go to a small Cloudflare Worker in `backend/`:

```bash
cd backend
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy
```

Put the deployed URL in `.env` as `EXPO_PUBLIC_API_URL`.

## Project layout

- `src/app/`: screens (collection, scan result, entry detail)
- `src/lib/`: identification client, collection storage, types
- `backend/`: Cloudflare Worker that calls Claude vision
- `.claude/agents/`: Claude Code subagents (mobile-ui, identification, species-data, qa-tester)
