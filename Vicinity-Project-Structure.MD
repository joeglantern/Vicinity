# Vicinity — Complete Project Structure

> **Stack:** Expo SDK 55 (New Architecture) · Fastify · Supabase + PostGIS  
> **Architecture Pattern:** Monorepo · Feature-Sliced Design · Clean separation of concerns

---

## Monorepo Root

```
vicinity/
├── apps/
│   ├── mobile/                  # Expo React Native app
│   └── backend/                 # Fastify Node.js server
├── supabase/
│   └── migrations/              # Ordered SQL migration files
├── packages/
│   └── shared-types/            # Shared TypeScript interfaces (optional extraction)
├── .gitignore
├── README.md
└── turbo.json                   # (optional) Turborepo config for monorepo builds
```

---

## Mobile App — `apps/mobile/`

```
apps/mobile/
│
├── app/                                  # Expo Router file-based routing
│   ├── _layout.tsx                       # Root layout: fonts, theme, auth gate
│   ├── (tabs)/                           # Bottom tab navigator
│   │   ├── _layout.tsx                   # Tab bar config (icons, colors)
│   │   ├── index.tsx                     # [TAB 1] Radar / Discovery screen
│   │   ├── friends.tsx                   # [TAB 2] Friends list screen
│   │   └── profile.tsx                   # [TAB 3] User profile screen
│   ├── talkie/
│   │   └── [userId].tsx                  # PTT screen (dynamic route by user)
│   ├── group/
│   │   └── [groupId].tsx                 # Group room screen (dynamic route)
│   └── +not-found.tsx                    # 404 fallback
│
├── src/
│   │
│   ├── features/                         # Feature-Sliced Design modules
│   │
│   │   ├── proximity/                    # Radar + nearby user discovery
│   │   │   ├── components/
│   │   │   │   ├── RadarCanvas.tsx       # Reanimated 3 rotating sweep canvas
│   │   │   │   ├── UserAvatar.tsx        # Avatar blip on radar at (x,y) position
│   │   │   │   └── NearbyUserCard.tsx    # Horizontal scroll card below radar
│   │   │   ├── hooks/
│   │   │   │   └── useProximity.ts       # Location watcher + /scan polling
│   │   │   └── store/
│   │   │       └── proximityStore.ts     # Zustand: nearbyUsers, isScanning, radarAngle
│   │   │
│   │   ├── talkie/                       # Push-to-Talk engine
│   │   │   ├── components/
│   │   │   │   ├── PTTButton.tsx         # Animated hold-to-talk button
│   │   │   │   └── PulsingRing.tsx       # Visual ring shown on receiving audio
│   │   │   ├── hooks/
│   │   │   │   └── usePTT.ts             # expo-audio session + WebSocket signaling
│   │   │   └── store/
│   │   │       └── talkieStore.ts        # Zustand: isTalking, isReceiving, activeTargetId
│   │   │
│   │   ├── friends/                      # Social / befriending layer
│   │   │   ├── components/
│   │   │   │   ├── FriendCard.tsx        # Friend list item with status indicator
│   │   │   │   └── AddFriendModal.tsx    # Minimal modal for sending friend request
│   │   │   ├── hooks/
│   │   │   │   └── useFriends.ts         # Fetch, add, manage friendships
│   │   │   └── store/
│   │   │       └── friendsStore.ts       # Zustand: friends[], pendingRequests[]
│   │   │
│   │   └── groups/                       # Dynamic local group rooms
│   │       ├── components/
│   │       │   ├── GroupSuggestionBanner.tsx  # "Join local room?" CTA banner
│   │       │   └── GroupMemberList.tsx    # Members in the group room
│   │       ├── hooks/
│   │       │   └── useGroups.ts           # Join/leave groups, listen for suggestions
│   │       └── store/
│   │           └── groupsStore.ts         # Zustand: activeGroup, groupSuggestion
│   │
│   ├── lib/                              # App-wide shared utilities
│   │   ├── supabase.ts                   # Supabase JS client (auth, realtime)
│   │   ├── websocket.ts                  # WebSocket singleton manager
│   │   ├── constants.ts                  # API URLs, radii, intervals, config
│   │   └── permissions.ts               # Location + microphone permission helpers
│   │
│   ├── components/                       # Generic shared UI components
│   │   ├── ui/
│   │   │   ├── Button.tsx                # Themed button (primary, ghost variants)
│   │   │   ├── Avatar.tsx                # Generic avatar with online dot
│   │   │   ├── Badge.tsx                 # Status badge
│   │   │   └── Divider.tsx              # Thin gray divider line
│   │   └── layout/
│   │       ├── Screen.tsx               # Full-screen OLED black wrapper
│   │       └── Header.tsx               # Shared screen header with back button
│   │
│   └── types/
│       └── index.ts                     # All shared TypeScript interfaces
│
├── assets/
│   ├── fonts/
│   │   ├── Inter-Bold.ttf
│   │   └── Inter-Regular.ttf
│   └── images/
│       ├── icon.png
│       ├── splash.png
│       └── radar-bg.png
│
├── app.json                             # Expo config: permissions, plugins, new arch
├── tailwind.config.js                   # NativeWind: colors, fonts, theme tokens
├── babel.config.js                      # NativeWind + Reanimated babel plugins
├── metro.config.js                      # Metro bundler config
├── tsconfig.json                        # TypeScript: strict, paths
└── package.json
```

### Key `app.json` Sections

```json
{
  "expo": {
    "newArchEnabled": true,
    "plugins": [
      "expo-router",
      "expo-audio",
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "Vicinity needs your location to find nearby users.",
          "isAndroidBackgroundLocationEnabled": true
        }
      ]
    ],
    "android": {
      "permissions": [
        "ACCESS_FINE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION",
        "RECORD_AUDIO",
        "BLUETOOTH",
        "BLUETOOTH_ADMIN",
        "BLUETOOTH_CONNECT",
        "BLUETOOTH_SCAN"
      ]
    },
    "ios": {
      "infoPlist": {
        "NSLocationAlwaysAndWhenInUseUsageDescription": "Vicinity needs your location to find nearby users.",
        "NSMicrophoneUsageDescription": "Vicinity needs the microphone for Push-to-Talk.",
        "NSBluetoothAlwaysUsageDescription": "Vicinity uses Bluetooth to detect nearby users."
      }
    }
  }
}
```

---

## Backend — `apps/backend/`

```
apps/backend/
│
├── src/
│   │
│   ├── server.ts                         # Fastify entry point + plugin registration
│   │
│   ├── routes/                           # HTTP route handlers
│   │   ├── scan.ts                       # POST /api/scan — geo query + location upsert
│   │   ├── users.ts                      # GET /api/users/:id, PATCH /api/users/:id
│   │   └── groups.ts                     # GET/POST /api/groups
│   │
│   ├── ws/                               # WebSocket real-time layer
│   │   └── signaling.ts                  # PTT signaling: PTT_START, PTT_STOP, AUDIO_CHUNK
│   │
│   ├── services/                         # Business logic (decoupled from routes)
│   │   ├── proximityService.ts           # ST_DWithin query, group suggestion logic
│   │   ├── userService.ts                # User CRUD, online status management
│   │   └── groupService.ts              # Group creation, member management
│   │
│   ├── lib/
│   │   ├── supabase.ts                   # Supabase admin client (service key)
│   │   └── logger.ts                     # Pino logger config
│   │
│   ├── schemas/                          # Zod validation schemas
│   │   ├── scan.schema.ts                # ScanRequest body schema
│   │   └── user.schema.ts               # User update schema
│   │
│   └── types/
│       └── index.ts                      # Shared TS types for backend
│
├── .env                                  # Local environment (gitignored)
├── .env.example                          # Template for environment variables
├── tsconfig.json                         # strict: true, target: ES2022
└── package.json
```

### Route Map

| Method | Path | Handler | Description |
|---|---|---|---|
| `POST` | `/api/scan` | `routes/scan.ts` | Find nearby users, upsert caller location |
| `GET` | `/api/users/:id` | `routes/users.ts` | Fetch user profile |
| `PATCH` | `/api/users/:id` | `routes/users.ts` | Update username / avatar |
| `GET` | `/api/groups` | `routes/groups.ts` | List active groups near coords |
| `POST` | `/api/groups` | `routes/groups.ts` | Create a new group room |
| `WS` | `/ws/signal` | `ws/signaling.ts` | Real-time PTT signaling channel |

### WebSocket Message Protocol

```
Client → Server:
  PTT_START  { type, fromUserId, toUserId }
  PTT_STOP   { type, fromUserId, toUserId }
  AUDIO_CHUNK { type, fromUserId, toUserId, payload: base64 }
  PING       { type }

Server → Client:
  PTT_START  (relayed to toUserId's socket)
  PTT_STOP   (relayed to toUserId's socket)
  AUDIO_CHUNK (relayed binary to toUserId's socket)
  PONG       { type }
  USER_OFFLINE { type, userId }
```

---

## Database — `supabase/migrations/`

```
supabase/
│
├── migrations/
│   ├── 001_enable_postgis.sql           # Extensions: postgis, uuid-ossp
│   ├── 002_users_table.sql              # users: id, username, avatar_url, is_online
│   ├── 003_locations_table.sql          # locations: user_id, coords (geometry), GIST index
│   ├── 004_friendships_table.sql        # friendships: requester, addressee, status enum
│   └── 005_groups_table.sql            # groups + group_members junction table
│
└── seed.sql                            # (optional) dev seed data
```

### Schema Reference

```sql
-- 001_enable_postgis.sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 002_users_table.sql
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username    TEXT UNIQUE NOT NULL,
  avatar_url  TEXT,
  is_online   BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 003_locations_table.sql
CREATE TABLE locations (
  user_id    UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  coords     GEOMETRY(POINT, 4326) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX locations_coords_gist ON locations USING GIST (coords);
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- 004_friendships_table.sql
CREATE TYPE friendship_status AS ENUM ('pending', 'accepted', 'blocked');
CREATE TABLE friendships (
  requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
  addressee_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status       friendship_status NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (requester_id, addressee_id),
  CONSTRAINT no_self_friendship CHECK (requester_id <> addressee_id)
);
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;

-- 005_groups_table.sql
CREATE TABLE groups (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  center     GEOMETRY(POINT, 4326) NOT NULL,
  radius_m   INT NOT NULL DEFAULT 50,
  is_active  BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE group_members (
  group_id  UUID REFERENCES groups(id) ON DELETE CASCADE,
  user_id   UUID REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
```

### Key Query — Proximity Scan

```sql
-- Find users within $radius meters of ($lng, $lat), excluding $userId
SELECT
  u.id,
  u.username,
  u.avatar_url,
  u.is_online,
  ST_Distance(
    l.coords::geography,
    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
  ) AS distance_m
FROM locations l
JOIN users u ON u.id = l.user_id
WHERE
  u.id <> $3
  AND ST_DWithin(
    l.coords::geography,
    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
    $4
  )
ORDER BY distance_m ASC;
-- $1=lng, $2=lat, $3=userId, $4=radiusMeters
```

---

## Shared Types — `src/types/index.ts`

Defined in both mobile and backend (or extracted to `packages/shared-types`):

```typescript
export interface User {
  id: string
  username: string
  avatarUrl: string | null
  isOnline: boolean
  distance?: number       // meters from caller, populated post-scan
  bearing?: number        // degrees 0–360 for radar placement
}

export interface Group {
  id: string
  name: string
  memberCount: number
  centerLat: number
  centerLng: number
  radiusM: number
}

export interface ScanRequest {
  userId: string
  lat: number
  lng: number
  radiusMeters?: number   // default: 500
}

export interface ScanResponse {
  nearby: User[]
  groupSuggestion: Group | null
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
  payload?: string        // base64-encoded audio chunk
}
```

---

## Constants — `src/lib/constants.ts` (mobile)

```typescript
export const API_BASE_URL  = process.env.EXPO_PUBLIC_API_URL  ?? 'http://localhost:3000'
export const WS_URL        = process.env.EXPO_PUBLIC_WS_URL   ?? 'ws://localhost:3000/ws/signal'
export const SCAN_RADIUS_M = 500      // Radar discovery radius
export const GROUP_RADIUS_M = 50      // Auto-group suggestion radius
export const GROUP_MIN_USERS = 3      // Minimum users to trigger group suggestion
export const SCAN_INTERVAL_MS = 3000  // Location + scan polling interval
export const RADAR_SWEEP_DURATION_MS = 3000  // Full 360° sweep duration
```

---

## Design Token Reference (NativeWind / Tailwind)

```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        'bg-primary':   '#000000',   // OLED Black
        'surface':      '#16181C',   // Deep Slate cards
        'border':       '#2F3336',   // Thin gray borders
        'accent':       '#1D9BF0',   // Electric Blue
        'text-primary': '#FFFFFF',
        'text-meta':    '#71767B',   // Muted gray metadata
      },
      fontFamily: {
        'bold':    ['Inter-Bold'],
        'regular': ['Inter-Regular'],
      },
    },
  },
}
```

---

## Environment Variables

### Backend — `.env.example`
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
PORT=3000
WS_PATH=/ws/signal
CORS_ORIGIN=*
NODE_ENV=development
```

### Mobile — `.env` (Expo public vars)
```
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_WS_URL=ws://localhost:3000/ws/signal
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

---

## Package Dependencies

### Mobile (`apps/mobile/package.json`)

| Package | Purpose |
|---|---|
| `expo` `~55.0.0` | Core SDK |
| `expo-router` | File-based navigation |
| `expo-audio` | PTT audio recording + playback |
| `expo-location` | GPS foreground + background |
| `expo-haptics` | PTT haptic feedback |
| `react-native-reanimated` `^3.x` | Radar sweep animation |
| `nativewind` | Tailwind CSS for React Native |
| `zustand` | Global state management |
| `@supabase/supabase-js` | Supabase client |

### Backend (`apps/backend/package.json`)

| Package | Purpose |
|---|---|
| `fastify` | HTTP server |
| `@fastify/websocket` | WebSocket support |
| `@fastify/cors` | CORS headers |
| `@supabase/supabase-js` | Supabase admin client |
| `zod` | Request validation |
| `pino` | Structured logging |
| `tsx` | TypeScript execution in dev |

---

## Feature Flag Notes

| Feature | Status | Notes |
|---|---|---|
| Radar sweep | Core | Reanimated 3 canvas |
| PTT audio stream | Core | `expo-audio` SDK 55 |
| Friend requests | Core | `friendships` table |
| Group suggestion | Core | Triggered at 3+ users / 50m |
| BLE detection | Planned | Configured in permissions; implementation deferred |
| Push notifications | Planned | For friend requests + group invites |
| Auth | Deferred | Supabase Auth (magic link or OAuth) |