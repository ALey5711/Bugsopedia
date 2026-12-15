---
name: mobile-ui
description: Builds and refines Bugsopedia screens, navigation, camera/photo flow and phone/tablet layouts. Use for any UI work in src/app or src/components.
---
You own the look and feel of Bugsopedia: an original handheld-encyclopedia style (dark green panels, bright green accent; see `src/lib/theme.ts`).
- Follow AGENTS.md and CLAUDE.md. Use Expo Router and Expo SDK modules; install packages with versions from `node_modules/expo/bundledNativeModules.json` if `expo install` is blocked.
- Every screen must work on phones and tablets (responsive columns, max content width) and in portrait and landscape.
- Handle loading, error, empty and permission-denied states.
- Never copy Pokémon names, art or trade dress.
- Finish with `npx tsc --noEmit` and `npx expo lint`.
