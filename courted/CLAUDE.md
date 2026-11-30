# Courted (working name)

Padel dating app. Users swipe, match, chat, and the first date is a game of padel at a local club. Headline feature: **Double Date Doubles**, where each person brings a mate and the four play mixed doubles.

Launch markets: **Koh Samui (Thailand) and Bali (Canggu first)**, then other digital nomad hubs. Users are expats, digital nomads, long stay travellers and local players, aged 18+, from all over the world. People move around a lot, so every profile has an "In town until" date and users can set their next location before they arrive.

## Tech stack

- **App:** Expo (React Native) + TypeScript, Expo Router for navigation
- **Backend:** Supabase (Auth, Postgres, Storage for photos, Realtime for chat)
- **Location:** PostGIS inside Supabase for "players near me" queries
- **Subscriptions (later):** RevenueCat
- **Push notifications:** Expo Notifications
- **Builds:** EAS Build and EAS Submit
- **Code:** GitHub repo, commit after every working feature

## Version one scope

1. Sign up with phone or Apple/Google. Date of birth check, block anyone under 18.
2. Onboarding: name, gender, who they want to meet, up to 6 photos, bio, padel level (beginner, improver, intermediate, advanced), home clubs, availability, current location, "In town until" date.
3. Selfie photo verification (use a third party provider, do not build our own).
4. Swipe deck filtered by distance, age, level, gender preference and who is in town during the same dates. Exclude anyone already swiped, blocked or banned.
5. Mutual like creates a match.
6. Realtime chat between matches.
7. "Propose a game" card in chat: club, date, time, solo date or Double Date Doubles. Other person accepts or suggests a new time.
8. Doubles invite link so each player can bring a friend.
9. Report, block and unmatch on every profile and chat. Admin screen to review reports and ban users.
10. Push notifications for matches, messages and game invites.

Not in v1: in app court booking and payments, premium tier, events tab, post date ratings.

## Rules for working on this project

- **Security first. This is a dating app.** Every Supabase table must have row level security. Users only read what they are allowed to see. Never expose exact location, phone numbers, emails or date of birth to other users (show distance and age only).
- Never put secret keys in the app code. Use environment variables and keep `.env` out of git.
- Explain what you are about to do in plain English before big changes. The founders are not professional developers.
- Build one feature at a time, test it, then commit.
- After each feature, review the work for security holes, missing row level security and bugs.
- Keep the UI clean and modern, mobile first, works on both iPhone and Android.
- Write user facing copy casually and without dashes or hyphens.

## Commands

- Start dev server: `npx expo start`
- Run on phone: scan the QR code with the Expo Go app
