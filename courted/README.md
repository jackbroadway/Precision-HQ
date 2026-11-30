# Courted

Padel dating app (working name). Expo + TypeScript + Expo Router, with Supabase as the backend.
See [CLAUDE.md](CLAUDE.md) for the product brief and the rules for working on it.

## First time setup

```bash
cd courted
npm install
cp .env.example .env   # then paste your Supabase URL and public key into .env
npx expo start
```

Scan the QR code with the Expo Go app on your phone (camera app on iPhone, Expo Go on Android).

## Folders

| Folder            | What lives there                                                    |
| ----------------- | ------------------------------------------------------------------- |
| `src/app/`        | Screens. Every file is a screen (Expo Router). `_layout.tsx` files set up navigation. |
| `src/app/(tabs)/` | The three screens with the bottom tab bar: Swipe, Matches, Profile. |
| `src/components/` | Reusable pieces of UI (buttons, page wrapper).                      |
| `src/lib/`        | Helpers: the Supabase connection, colours and spacing.              |
| `src/types/`      | TypeScript shapes for our data.                                     |

## Checks

```bash
npm run typecheck
npm run lint
```
