# Bugsopedia

Bugsopedia is a field guide in your pocket. Snap a photo of any bug and the app identifies it, showing its name, habitat, region, diet and fun facts. Catch every species you find, build your personal bug collection and fill in your encyclopedia. Made with Expo for iOS, Android and tablets.

> **Status: working prototype.** The scan, identify, save loop works end to end on a phone with Expo Go. It has not been tested on tablets, has no automated tests, and still uses Expo's default icon and splash screen. See [Roadmap](#roadmap).

## Contents

1. [How it works](#how-it-works)
2. [What you need](#what-you-need)
3. [Setup, step by step](#setup-step-by-step)
4. [Running the app on a phone](#running-the-app-on-a-phone)
5. [The backend (Cloudflare Worker)](#the-backend-cloudflare-worker)
6. [Choosing the Claude model (Sonnet, Haiku, Opus) and cost](#choosing-the-claude-model-and-cost)
7. [Project layout](#project-layout)
8. [Working on the project (Git workflow)](#working-on-the-project)
9. [Claude Code agents](#claude-code-agents)
10. [Troubleshooting](#troubleshooting)
11. [Security rules](#security-rules)
12. [Roadmap](#roadmap)

---

## How it works

```
 Phone (Expo / React Native app)
   1. user takes or picks a photo
   2. app shrinks it to 1024px JPEG
   3. POST /identify  ───────────────►  Cloudflare Worker (backend/)
                                            4. adds the secret API key
                                            5. sends photo to Claude (vision)
   7. app shows the entry,   ◄─────────────  6. Claude returns structured JSON
      saves it to the on-device
      collection (AsyncStorage)
```

- The **app** never holds the Anthropic API key. Anyone could extract a key from an app, so the key lives only in the Worker.
- The **Worker** is a tiny proxy. It receives a photo, asks Claude to identify the bug, and returns JSON that matches the `Identification` type in `src/lib/types.ts`.
- The **collection** is stored on the device only (AsyncStorage). Deleting the app deletes the collection. There are no user accounts yet.

## What you need

| Tool | Why | Version |
|---|---|---|
| **Git** | get and share the code | any recent |
| **nvm** (Node Version Manager) | installs and switches Node versions | 0.40.x |
| **Node.js** | runs Expo, npm, and Wrangler | **22.19 or newer** (we use 22) |
| **npm** | installs packages; comes with Node | 10+ (comes with Node 22) |
| **Expo account** (free) | required to open the app in Expo Go | n/a |
| **Expo Go** app on your phone | runs the app during development | latest |
| **Cloudflare account** (free) | hosts the backend Worker | email must be verified |
| **Anthropic API key** | pays for the identification calls | from platform.claude.com |

Brandon only needs the Cloudflare and Anthropic pieces if he is going to work on or redeploy the backend. To work on the app alone, he can use the existing deployed Worker URL (ask Alan for it).

> **Node 18 will not work.** Wrangler (the Cloudflare tool) requires Node 22.19+. Ubuntu's default Node is 18, which is why we use nvm.

## Setup, step by step

These steps are for Linux (Ubuntu). macOS is the same except for installing Git. On Windows, use WSL (Ubuntu).

### 1. Install Git

```bash
sudo apt update && sudo apt install -y git curl
```

### 2. Install nvm and Node 22

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
```

Close the terminal and open a new one (this loads nvm). Or load it in the current terminal:

```bash
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
```

Install and use Node 22:

```bash
nvm install 22
nvm use 22
node -v
```

`node -v` must print `v22.19.0` or higher. To make 22 the default for every new terminal:

```bash
nvm alias default 22
```

### 3. Get the code

```bash
git clone https://github.com/ALey5711/Bugsopedia.git
cd Bugsopedia
```

Use the branch your team is working on. If the work is not merged to `main` yet:

```bash
git checkout claude/scaffold-expo-app
```

### 4. Install dependencies

```bash
npm install
```

If you get an `ERESOLVE` error mentioning `react-dom`, you are on an old checkout. Run `git pull` and try again. The repo pins `react-dom` to 19.3.0 to match `react`.

### 5. Create your `.env`

The app reads the backend URL from `EXPO_PUBLIC_API_URL`.

```bash
cp .env.example .env
```

Edit `.env` so it contains the real Worker URL (one line):

```
EXPO_PUBLIC_API_URL=https://bugsopedia-api.bugsopedia.workers.dev
```

`.env` is in `.gitignore`. Never commit it. Restart `npx expo start` after changing it, because Expo reads it at startup.

### 6. Create your Expo account and sign in

Expo Go requires you to be signed in to the **same** account on your laptop and your phone, or it refuses to open the project.

1. Sign up (free) at https://expo.dev/signup. If you used Google or Apple to sign up, also set a password in your account settings, because the command line login needs one.
2. On your laptop:

```bash
npx expo login
```

3. On your phone, open Expo Go and sign in with the same account.

You do **not** need to create a project on expo.dev for development. A project there is only needed later for EAS store builds (see [Roadmap](#roadmap)).

## Running the app on a phone

1. Install **Expo Go** from the App Store or Google Play.
2. Start the dev server:

```bash
npx expo start
```

3. Scan the QR code:
   - **iPhone:** use the normal Camera app, which opens Expo Go.
   - **Android:** use the scanner inside Expo Go.
4. The phone and laptop must be on the **same Wi-Fi**. If they can't connect (guest Wi-Fi, VPN, school or office network), use a tunnel instead:

```bash
npx expo start --tunnel
```

It is slower but works across networks.

Useful keys in the terminal: `r` reloads the app, `i` opens an iOS simulator (Mac only), `a` opens an Android emulator, `Ctrl+C` stops the server.

### Testing checklist

- A clear photo of a real bug gives a sensible name and facts.
- A blurry or distant photo shows a "Not sure" warning with a lower confidence.
- A non-bug (a mug, your hand) says "That doesn't look like a bug."
- Catching the same species twice updates the entry; it does not duplicate it.
- Airplane mode shows an error with a Try again button.
- Camera permission denied shows a helpful message.
- Check a tablet or a wide window, and landscape orientation.

### Useful commands

```bash
npx tsc --noEmit       # type check (run before every commit)
npx expo lint          # lint
npx expo-doctor        # diagnose dependency/config problems
npx expo install <pkg> # add a package with an SDK-compatible version
```

Always add packages with `npx expo install`, not `npm install`, so versions match the Expo SDK. (In restricted networks where `api.expo.dev` is blocked, use the version table in `node_modules/expo/bundledNativeModules.json` and `npm install pkg@version`.)

## The backend (Cloudflare Worker)

The Worker lives in `backend/`. It is already deployed at:

```
https://bugsopedia-api.bugsopedia.workers.dev
```

You only need this section to **redeploy** or to **change the model**.

### One-time setup

1. Create a free Cloudflare account at https://dash.cloudflare.com and **verify your email**. Until you do, deploys fail with error code 10034.
2. Create an Anthropic API key: https://platform.claude.com/settings/keys, then **Create key**. Copy it immediately; it is shown only once. Choose a limited lifetime (90 days) and set a monthly spend limit in the console. Don't use identity federation; a normal key is what the Worker expects.
3. Log in to Cloudflare from the terminal, which opens a browser page you must approve:

```bash
cd backend
npx wrangler login
npx wrangler whoami
```

4. Store the API key as a secret. Type `ANTHROPIC_API_KEY` exactly as written; Wrangler then asks you to paste the real key (it stays hidden):

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

5. Create the storage for the daily scan counters (once). It prints an `id`; paste it into `backend/wrangler.toml` in place of `REPLACE_WITH_ID_FROM_COMMAND_ABOVE`:

```bash
npx wrangler kv namespace create LIMITS
```

6. Deploy:

```bash
npx wrangler deploy
```

The first deploy asks you to register a `workers.dev` subdomain. Our account already has one (`bugsopedia`), so the URL is `https://bugsopedia-api.<subdomain>.workers.dev`. DNS can take a few minutes the first time.

### Check that it works

```bash
curl -si https://bugsopedia-api.bugsopedia.workers.dev/health
```

You should see HTTP 200 and `{"ok":true,"model":"claude-sonnet-5-5"}`. The `model` field tells you which Claude model is live.

To check the identify endpoint without a photo (a correct reply is an error):

```bash
curl -si -X POST https://bugsopedia-api.bugsopedia.workers.dev/identify -H 'content-type: application/json' -d '{}'
```

Expect `HTTP 400` and `{"error":"missing or oversized image"}`. Don't use `curl -s` for this; it hides connection errors.

### Updating the key

```bash
cd backend && npx wrangler secret put ANTHROPIC_API_KEY
```

No redeploy is needed. Do this before the key expires.

## Choosing the Claude model and cost

Every scan is one Claude API call billed to the Anthropic account that owns the key. The app shrinks photos to 1024px first to keep this cheap.

The model is set in `backend/wrangler.toml`:

```toml
[vars]
MODEL = "claude-sonnet-5-5"
```

| Model | ID | Trade-off |
|---|---|---|
| Haiku | `claude-haiku-5-5` | fastest and cheapest; least accurate on look-alike species |
| Sonnet | `claude-sonnet-5-5` | balanced; **current default** |
| Opus | `claude-opus-5-5` | most accurate; most expensive |

Check current prices at https://platform.claude.com before deciding.

### Switching to Haiku

1. Edit `backend/wrangler.toml` and set `MODEL = "claude-haiku-5-5"`.
2. Deploy:

```bash
cd backend && npx wrangler deploy
```

3. **Confirm it took effect:**

```bash
curl -s https://bugsopedia-api.bugsopedia.workers.dev/health
```

It must print `"model":"claude-haiku-5-5"`. You can also see usage per model in the Anthropic console (Usage page), and the variable under the Worker's Settings, then Variables, in the Cloudflare dashboard.

Before committing to a cheaper model, test the same 20 to 30 real bug photos on each model and compare the IDs.

### Controlling cost (scan limits)

The Worker enforces **daily scan caps** (UTC day) before it ever calls Claude. They are set in `backend/wrangler.toml`:

```toml
LIMIT_PER_DEVICE = "10"   # scans per app install per day
LIMIT_PER_IP     = "30"   # scans per network address per day
LIMIT_GLOBAL     = "300"  # scans for the whole app per day
```

- **`LIMIT_GLOBAL` is your cost ceiling.** Worst-case daily spend is `LIMIT_GLOBAL x cost per scan`. Work out the cost per scan from the Anthropic console (Usage page) after a few test scans, then choose the global cap to match your daily budget.
- The per-device limit uses an anonymous random ID the app creates on first launch (`src/lib/device.ts`). It is easy to reset by reinstalling, which is why the per-IP and global caps exist.
- When a cap is hit, the app shows a friendly message ("You've used today's free scans. Come back tomorrow!") and no Claude call is made.
- If the counters can't be read, the Worker **refuses the scan** (HTTP 503) instead of risking unlimited spend.
- Counters live in Cloudflare KV. KV's free plan allows about 1,000 writes a day, and each scan writes 3 counters, so the free plan covers roughly 330 scans a day. That matches the default global cap of 300. For more, use the Workers Paid plan.
- Counts are approximate under heavy simultaneous traffic (KV is not atomic). That is fine for a cost cap, but not for billing users.

To change a limit, edit `wrangler.toml` and run `npx wrangler deploy`. To see today's count, open Cloudflare dashboard, Storage & Databases, KV, `LIMITS`, and look for keys starting with today's date (for example `2026-12-16:global`).

Also do these in the Anthropic console, as a backstop that works even if something in the Worker breaks:

- Set a **monthly spend limit** for the workspace.
- Keep **auto-reload off**, or set a low cap, so the balance can't refill without you.
- Keep the key's lifetime short and rotate it.

Other ideas: a cheaper model, or charging through a subscription so heavier users pay for their own scans.

## Project layout

```
Bugsopedia/
├── src/
│   ├── app/                 Expo Router screens (each file is a route)
│   │   ├── _layout.tsx        navigation stack and header theme
│   │   ├── index.tsx          home: collection grid + Scan buttons
│   │   ├── result.tsx         scan result (loading, error, low confidence, save)
│   │   └── entry/[id].tsx     detail view of a saved bug
│   ├── components/
│   │   └── EntryCard.tsx      shared "facts" layout
│   └── lib/
│       ├── types.ts           Identification + CollectionEntry (the backend contract)
│       ├── identify.ts        resizes photo, calls the Worker
│       ├── collection.ts      AsyncStorage save/load/remove, dedupes by species
│       └── theme.ts           colors
├── backend/
│   ├── src/index.ts           the Worker: /identify and /health
│   └── wrangler.toml          Worker name and MODEL setting
├── .claude/agents/          Claude Code subagents (see below)
├── app.json                 Expo config (name, bundle IDs, permissions text)
├── CLAUDE.md, AGENTS.md     instructions for Claude Code
├── .env.example             template for your local .env
└── README.md
```

Key facts:

- Navigation is **Expo Router** (file based). Routes live in `src/app/`; non-route code goes elsewhere.
- `src/lib/types.ts` is the contract between app and backend. If you change the `Identification` fields, change the Worker's prompt in `backend/src/index.ts` in the same commit.
- `ios/` and `android/` are generated by Expo and git-ignored. Never edit them by hand; configure native things in `app.json`.
- Expo Go only runs Expo's bundled native modules. If you add a library with custom native code, you need a development build (`npx expo run:ios` / `run:android`, or EAS).

## Working on the project

### Branches and pull requests

- Don't commit to `main`. Create a branch for each piece of work:

```bash
git checkout -b yourname/short-description
```

- Before every commit:

```bash
npx tsc --noEmit && npx expo lint
```

- Commit, push, and open a pull request on GitHub for review:

```bash
git add -A
git commit -m "Describe the change"
git push -u origin yourname/short-description
```

- Never commit `.env`, API keys, tokens, or `node_modules`.
- Keep pulling: `git pull` often, so you don't build on an old branch.

### Adding a feature: where things go

- New screen: add a file in `src/app/` and register it in `src/app/_layout.tsx` if it needs a title.
- New saved field on bugs: add it to `types.ts`, the Worker prompt, and (if the stored shape changes) bump the storage key in `collection.ts` (`bugsopedia:collection:v1`) and write a migration.
- Original branding only: no Pokémon names, art, sounds, or trade dress. Store review depends on it.

## Claude Code agents

The repo has Claude Code subagents in `.claude/agents/`, plus `CLAUDE.md` with project rules. If you use Claude Code in this repo, it loads them automatically.

| Agent | Use it for |
|---|---|
| `mobile-ui` | screens, navigation, camera flow, phone and tablet layouts |
| `identification` | the Claude prompt, the Worker, the identify client, low-confidence handling |
| `species-data` | the data model, fact accuracy, collection and progress logic |
| `qa-tester` | type check, lint, tests and edge cases |

## Troubleshooting

Real problems we hit while setting this up:

| Problem | Cause and fix |
|---|---|
| `Wrangler requires at least Node.js v22.19.0` | You are on Node 18. Install Node 22 with nvm (see setup step 2). |
| `Command 'nvm' not found` right after installing it | Open a new terminal, or run the two `export NVM_DIR` / `. nvm.sh` lines. |
| `ERESOLVE ... react-dom` on `npm install` | Old checkout. `git pull`; `react-dom` is pinned to 19.3.0. |
| `You need to be signed in to Expo Go and Expo CLI` | Run `npx expo login` on the laptop and sign in to the **same** account in Expo Go. |
| `Timed out waiting for authorization code` (Wrangler or Expo login) | Browser approval didn't complete. Rerun the login and approve the page right away, in a browser on the same machine. |
| `You need to verify your email address to use Workers` (code 10034) | Click the verification link Cloudflare emailed you, then redeploy. |
| `Subdomain is unavailable` / `invalid` | Pick another workers.dev subdomain: lowercase letters, numbers, hyphens. |
| `curl` prints nothing | Don't use `-s`. Use `curl -si ...`. "Could not resolve host" means DNS is still updating; wait a few minutes. |
| `Backend not configured` in the app | `EXPO_PUBLIC_API_URL` is missing. Create `.env` and restart `npx expo start`. |
| Identification fails (HTTP 502) | Check the API key and credit balance in the Anthropic console, and the model name in `wrangler.toml`. Tail logs: `cd backend && npx wrangler tail`. |
| Phone can't load the app | Same Wi-Fi? Try `npx expo start --tunnel`. |
| `'EXPO_PUBLIC_API_URL=...': No such file` | The `echo` was dropped from the command; use `echo 'EXPO_PUBLIC_API_URL=...' > .env`. |

## Security rules

- The Anthropic API key lives **only** in the Worker secret (`wrangler secret put`). Never put it in the app, `.env`, the repo, a chat, or an issue.
- If a key is ever exposed, delete it in the Anthropic console and make a new one immediately.
- Keep `.env` out of git (it is in `.gitignore`).
- The Worker URL is public by nature (the app calls it), so the daily caps are what protect your credits. Don't raise `LIMIT_GLOBAL` beyond what you are willing to pay in a day.

## Roadmap

Done: scan, identify, entry screen, collection (on device), phone and tablet layouts, Worker proxy, daily scan caps, agents, docs.

Next, roughly in order:

1. **Fix what real-world testing finds** (wrong IDs, slow scans, layout issues).
2. ~~Rate limiting on the Worker~~ (done: daily caps per device, IP and globally). Still to do: real user accounts or purchase-based limits for a public release.
3. **Collection stats and progress** (by group, completion, "new discovery" moment).
4. Search, filter and favorites.
5. Custom app icon, splash screen and logo.
6. Automated tests (the `qa-tester` agent).
7. **Store release:** EAS builds (`eas init`, `eas build`, `eas submit`), Apple Developer and Google Play accounts, a privacy policy, store listings, and a decision on monetization.
8. Optional: cloud sync with accounts, on-device identification for offline use.
