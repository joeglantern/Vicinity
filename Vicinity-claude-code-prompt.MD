# Vicinity — Claude Code Master Prompt

## Your Role

You are a senior full-stack engineer bootstrapping **Vicinity**, a proximity-based real-time Push-to-Talk (PTT) and social discovery mobile app. You will scaffold the entire project — Expo mobile app, Fastify backend, and Supabase database — from scratch, following the exact structure and engineering decisions described below. Write production-quality code. No placeholders, no `// TODO` stubs unless explicitly flagged.

---

## Project Overview

Vicinity lets users scan their immediate area for other users, engage in instant low-latency Push-to-Talk audio, befriend nearby people, and join auto-suggested local group rooms. Think Zello meets a proximity radar, with an X/Twitter Premium aesthetic.

---

## Aesthetic & Design System

| Token | Value |
|---|---|
| Background | `#000000` (OLED Black) |
| Card Surface | `#16181C` (Deep Slate) |
| Border | `#2F3336` (Thin Gray) |
| Accent | `#1D9BF0` (Electric Blue) |
| Font | Inter — Bold for status labels, Regular for metadata |

- Heavy use of haptics (`Heavy` on PTT press-in, `Medium` on release)
- Fluid, non-linear animations via Reanimated 3
- All transitions use Apple Zoom / shared-element feel via Expo Router

---

## Tech Stack

### Mobile (Expo)
- **Expo SDK 55** with New Architecture enabled
- **Expo Router** (file-based) — all screens live under `app/`
- **expo-audio** (SDK 55) — PTT audio streaming
- **Reanimated 3** — radar canvas sweep animation
- **Zustand** — global UI and connection state
- **NativeWind** (Tailwind CSS for RN) — all styling
- **expo-haptics** — PTT button haptic feedback
- **expo-location** — foreground + background GPS

### Backend
- **Fastify** (Node.js, TypeScript)
- **WebSockets** via `@fastify/websocket` — real-time PTT signaling
- **Supabase JS client** — DB queries from the server
- **Zod** — request validation

### Database
- **Supabase** (PostgreSQL + PostGIS extension)
- Radial geographic queries using `ST_DWithin`

---

## Folder Structure to Scaffold

Scaffold **exactly** this structure. Do not deviate.

```
vicinity/
├── apps/
│   └── mobile/                  # Expo app
│       ├── app/                 # Expo Router screens
│       │   ├── (tabs)/
│       │   │   ├── index.tsx    # Radar screen
│       │   │   ├── friends.tsx  # Friends list
│       │   │   └── profile.tsx  # User profile
│       │   ├── talkie/
│       │   │   └── [userId].tsx # PTT screen
│       │   ├── group/
│       │   │   └── [groupId].tsx
│       │   └── _layout.tsx
│       ├── src/
│       │   ├── features/
│       │   │   ├── proximity/
│       │   │   │   ├── components/
│       │   │   │   │   ├── RadarCanvas.tsx
│       │   │   │   │   └── UserAvatar.tsx
│       │   │   │   ├── hooks/
│       │   │   │   │   └── useProximity.ts
│       │   │   │   └── store/
│       │   │   │       └── proximityStore.ts
│       │   │   ├── talkie/
│       │   │   │   ├── components/
│       │   │   │   │   └── PTTButton.tsx
│       │   │   │   ├── hooks/
│       │   │   │   │   └── usePTT.ts
│       │   │   │   └── store/
│       │   │   │       └── talkieStore.ts
│       │   │   ├── friends/
│       │   │   │   ├── components/
│       │   │   │   │   └── FriendCard.tsx
│       │   │   │   └── hooks/
│       │   │   │       └── useFriends.ts
│       │   │   └── groups/
│       │   │       ├── components/
│       │   │       │   └── GroupSuggestionBanner.tsx
│       │   │       └── hooks/
│       │   │           └── useGroups.ts
│       │   ├── lib/
│       │   │   ├── supabase.ts
│       │   │   ├── websocket.ts
│       │   │   └── constants.ts
│       │   └── types/
│       │       └── index.ts
│       ├── app.json
│       ├── tailwind.config.js
│       └── package.json
│
├── apps/
│   └── backend/                 # Fastify server
│       ├── src/
│       │   ├── routes/
│       │   │   ├── scan.ts      # POST /scan
│       │   │   ├── users.ts
│       │   │   └── groups.ts
│       │   ├── ws/
│       │   │   └── signaling.ts # WebSocket PTT signaling
│       │   ├── lib/
│       │   │   ├── supabase.ts
│       │   │   └── logger.ts
│       │   ├── types/
│       │   │   └── index.ts
│       │   └── server.ts        # Fastify entry point
│       ├── .env.example
│       ├── tsconfig.json
│       └── package.json
│
└── supabase/
    └── migrations/
        ├── 001_enable_postgis.sql
        ├── 002_users_table.sql
        ├── 003_locations_table.sql
        ├── 004_friendships_table.sql
        └── 005_groups_table.sql
```

---

## What to Build — Step by Step

Work through these in order. Complete each before moving to the next.

### Step 1 — Supabase Migrations

Write all 5 SQL migration files under `supabase/migrations/`. Requirements:

- `001`: Enable `postgis` and `uuid-ossp` extensions
- `002`: `users` table — `id` (uuid PK), `username` (text, unique), `avatar_url` (text), `is_online` (bool), `created_at`
- `003`: `locations` table — `user_id` (FK → users), `coords` (geometry POINT, SRID 4326), `updated_at`. Add a GIST index on `coords`.
- `004`: `friendships` table — `requester_id`, `addressee_id`, `status` (enum: pending/accepted/blocked), `created_at`. Enforce no self-friendship with a CHECK constraint.
- `005`: `groups` table — `id`, `name`, `center` (geometry POINT), `radius_m` (int, default 50), `is_active` (bool), `created_at`. Junction table `group_members` (`group_id`, `user_id`, `joined_at`).

Row Level Security (RLS): enable on all tables. Write permissive policies for authenticated users reading/writing their own data.

---

### Step 2 — Fastify Backend

Bootstrap `apps/backend/src/server.ts` with:

```
- Fastify instance with TypeScript types
- @fastify/websocket plugin registered
- @fastify/cors configured
- Routes registered: /api/scan, /api/users, /api/groups
- WebSocket route: /ws/signal
- Graceful shutdown on SIGTERM
```

**`POST /api/scan`** (`routes/scan.ts`):
- Body: `{ userId: string, lat: number, lng: number, radiusMeters?: number }`
- Validate with Zod
- Query Supabase with raw SQL using `ST_DWithin(coords, ST_SetSRID(ST_MakePoint($lng, $lat), 4326), $radius)` — returns nearby users excluding self
- Also upsert the calling user's location in the `locations` table
- Return: `{ nearby: User[], groupSuggestion: Group | null }` — suggest a group if 3+ users found within 50m

**`/ws/signal`** (`ws/signaling.ts`):
- On connect: register the socket with the userId (passed as query param)
- Message types to handle:
  - `PTT_START` — broadcast to target user that someone is about to speak
  - `PTT_STOP` — signal end of transmission
  - `AUDIO_CHUNK` — relay binary audio chunk to target socket
  - `PING` — respond with `PONG`
- Maintain a `Map<userId, WebSocket>` for socket registry
- On disconnect: remove from registry, broadcast `USER_OFFLINE` to their active connections

---

### Step 3 — Expo Mobile App

#### `app.json`
Configure permissions:
- `android.permissions`: `ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`, `RECORD_AUDIO`, `BLUETOOTH`, `BLUETOOTH_ADMIN`, `BLUETOOTH_CONNECT`, `BLUETOOTH_SCAN`
- `ios.infoPlist`: `NSLocationAlwaysAndWhenInUseUsageDescription`, `NSMicrophoneUsageDescription`, `NSBluetoothAlwaysUsageDescription`
- Enable New Architecture: `"newArchEnabled": true`

#### Zustand Stores

**`proximityStore.ts`**:
```ts
interface ProximityState {
  nearbyUsers: User[]
  isScanning: boolean
  radarAngle: number
  groupSuggestion: Group | null
  setNearbyUsers: (users: User[]) => void
  setScanning: (v: boolean) => void
  setRadarAngle: (angle: number) => void
  setGroupSuggestion: (group: Group | null) => void
}
```

**`talkieStore.ts`**:
```ts
interface TalkieState {
  isTalking: boolean
  activeTargetId: string | null
  isReceiving: boolean
  receivingFromId: string | null
  setTalking: (v: boolean, targetId?: string) => void
  setReceiving: (v: boolean, fromId?: string) => void
}
```

#### `RadarCanvas.tsx`
- Use Reanimated 3's `useAnimatedStyle` + `withRepeat` + `withTiming` to drive a rotating sweep arm
- The sweep arm is a wedge/gradient View that rotates 360° on a 3-second loop
- Render `UserAvatar` blips at calculated `(x, y)` positions based on distance and bearing from center
- Center point represents the current user
- The radar circle has a `#2F3336` border and `#16181C` background

#### `PTTButton.tsx`
- Large circular button, accent blue `#1D9BF0`
- `onPressIn`: trigger `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)`, call `startTalking()`
- `onPressOut`: trigger `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)`, call `stopTalking()`
- Animate scale up (1.0 → 1.12) on press using Reanimated 3
- Show a pulsing ring while `isTalking` is true

#### `useProximity.ts`
- Request foreground location permission on mount
- Watch position with `watchPositionAsync` every 3 seconds
- On each position update, call `POST /api/scan` with current coords
- Update `proximityStore` with the response
- Clean up watcher on unmount

#### `usePTT.ts`
- On `startTalking()`: initialize `expo-audio` recording session, open WebSocket, send `PTT_START` to target
- Stream audio chunks via `AUDIO_CHUNK` messages over WebSocket
- On `stopTalking()`: stop recording, send `PTT_STOP`, close audio session
- On incoming `AUDIO_CHUNK`: play audio via `expo-audio` playback
- On incoming `PTT_START`: set `isReceiving: true`, show pulsing avatar on UI

#### Screen: `app/(tabs)/index.tsx` (Radar Screen)
- Full-screen `#000000` background
- Centered `RadarCanvas` component — takes up 80% of screen width
- Below radar: scrollable row of nearby user cards (avatar + username)
- Tap a user → navigate to `app/talkie/[userId]`
- Show `GroupSuggestionBanner` at top if `groupSuggestion` is not null

#### Screen: `app/talkie/[userId].tsx` (PTT Screen)
- Pull `userId` from route params
- Show the target user's avatar (large, centered)
- Pulsing ring around avatar when `isReceiving` is true
- Large `PTTButton` at the bottom
- Header: username + back button

---

### Step 4 — Shared Types

Define these in `src/types/index.ts` (mobile) and `src/types/index.ts` (backend) — keep them in sync:

```ts
export interface User {
  id: string
  username: string
  avatarUrl: string | null
  isOnline: boolean
  distance?: number // meters, populated from scan
  bearing?: number  // degrees 0–360, for radar placement
}

export interface Group {
  id: string
  name: string
  memberCount: number
  centerLat: number
  centerLng: number
}

export type WSMessageType =
  | 'PTT_START'
  | 'PTT_STOP'
  | 'AUDIO_CHUNK'
  | 'PING'
  | 'PONG'
  | 'USER_OFFLINE'

export interface WSMessage {
  type: WSMessageType
  fromUserId?: string
  toUserId?: string
  payload?: string // base64 audio chunk or empty
}
```

---

## Code Quality Rules

- **TypeScript strict mode** everywhere — no `any`
- All async functions have `try/catch` with meaningful error messages
- No hardcoded strings — use `src/lib/constants.ts` for API URLs, radii, timeouts
- NativeWind classes only — no `StyleSheet.create`
- All components are functional, typed with `React.FC<Props>`
- Zustand stores use the `immer` middleware pattern for nested updates
- Backend routes return consistent `{ data, error }` shaped responses

---

## Environment Variables

**Backend `.env.example`:**
```
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
PORT=3000
WS_PATH=/ws/signal
CORS_ORIGIN=*
```

**Mobile `src/lib/constants.ts`:**
```ts
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'
export const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'ws://localhost:3000/ws/signal'
export const SCAN_RADIUS_M = 500
export const GROUP_RADIUS_M = 50
export const GROUP_MIN_USERS = 3
export const SCAN_INTERVAL_MS = 3000
```

---

## Final Checklist Before You're Done

- [ ] All 5 SQL migrations are valid, ordered, and idempotent where possible
- [ ] `ST_DWithin` query uses correct SRID (4326) and meters-to-degrees is handled (use `geography` cast or `ST_Transform`)
- [ ] WebSocket registry handles concurrent connections safely
- [ ] `useProximity` cleans up the location watcher on unmount
- [ ] `usePTT` closes the audio session on unmount / app background
- [ ] `RadarCanvas` rotation loop does not leak animation references
- [ ] `app.json` has all permissions for iOS and Android
- [ ] New Architecture flag is set in `app.json`
- [ ] All Zustand stores are exported as hooks (`useProximityStore`, `useTalkieStore`)
- [ ] `package.json` scripts: `dev`, `build`, `start` for backend; standard Expo scripts for mobile