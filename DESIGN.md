# Netflix Remote — Design Document

## Overview

A self-hosted web application that acts as a universal TV remote, specifically optimized for Netflix. Users open the webapp on their phone/laptop, connect to their TV over the local network, and control it with either a virtual remote control pad or a full keyboard for text input (e.g., Netflix search).

---

## Architecture

```
┌──────────────────────┐       HTTP/WS        ┌──────────────────────┐
│   Browser (Phone)    │ ◄──────────────────► │   Next.js Server     │
│                      │                       │                      │
│  - Remote Control UI │                       │  - API Routes        │
│  - Keyboard Input    │                       │  - TV Adapter Layer  │
│  - Setup/Pairing     │                       │  - Discovery Engine  │
│  - Connection Status │                       │  - Session Store     │
└──────────────────────┘                       └──────────┬───────────┘
                                                          │
                                                          │ WebSocket / HTTP / ADB
                                                          │ (protocol varies by TV)
                                                          ▼
                                               ┌──────────────────────┐
                                               │   Smart TV           │
                                               │                      │
                                               │  - LG webOS (WS)    │
                                               │  - Samsung (WS)     │
                                               │  - Roku (HTTP)      │
                                               │  - Android TV (TLS) │
                                               │  - Apple TV (TCP)   │
                                               │  - Sony Bravia (HTTP)│
                                               │  - Vizio (HTTPS)    │
                                               └──────────────────────┘
```

### Why a Backend is Required

Browsers cannot directly connect to TV protocols due to:
1. **CORS restrictions** — TVs don't serve CORS headers
2. **Origin header filtering** — LG webOS rejects connections with browser origins
3. **Raw TCP/TLS** — Android TV and Apple TV use protobuf over raw TLS sockets
4. **UDP multicast** — SSDP discovery requires raw UDP, unavailable in browsers
5. **ADB protocol** — Fire TV requires the ADB wire protocol

The Next.js server acts as a bridge between the browser and the TV.

---

## Supported Platforms

| Platform | Protocol | Discovery | Auth | Text Input | npm Package |
|----------|----------|-----------|------|------------|-------------|
| **LG webOS** | WebSocket (SSAP) on port 3000/3001 | SSDP | TV prompt → client-key | Native IME API | `lgtv2` |
| **Samsung Tizen** | WebSocket on port 8001/8002 | SSDP / HTTP probe | TV popup → token | Native `sendText` | `samsung-tv-control` |
| **Roku** | HTTP REST (ECP) on port 8060 | SSDP (`roku:ecp`) | None | `Lit_` prefix per char | `roku-client` |
| **Fire TV** | ADB shell on port 5555 | Manual IP | ADB RSA key approval | `input text "..."` | `@u4/adbkit` |
| **Android TV** | Protobuf over TLS on port 6466/6467 | mDNS | TLS cert + 6-digit PIN | Key-by-key only | `androidtv-remote` |
| **Apple TV** | Protobuf over TCP | Bonjour | SRP + 4-digit PIN | Key-by-key only | `node-appletv-x` |
| **Sony Bravia** | HTTP JSON-RPC + IRCC | SSDP | Pre-shared key or PIN | Via Android TV protocol | `bravia` |
| **Vizio** | HTTPS REST on port 7345/9000 | SSDP | PUT pairing + 4-digit PIN | Navigate keyboard only | `vizio-smart-cast` |

### Priority for v1

**Fully implemented:** LG webOS, Samsung, Roku (covers ~70% of smart TVs)
**Stub/placeholder:** Android TV, Fire TV, Apple TV, Sony, Vizio (adapter interface ready, implementation deferred)

---

## TV Adapter Pattern

All TV-specific logic is encapsulated behind a unified `TVAdapter` interface:

```typescript
interface TVAdapter {
  // Lifecycle
  connect(ip: string, options?: any): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  // Pairing
  pair(): Promise<PairResult>;  // Returns { status, clientKey?, token? }

  // Navigation
  sendKey(key: RemoteKey): Promise<void>;

  // Text input
  sendText(text: string): Promise<void>;
  deleteText(count: number): Promise<void>;
  sendEnter(): Promise<void>;
  supportsDirectTextInput(): boolean;

  // Media
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  rewind(): Promise<void>;
  fastForward(): Promise<void>;

  // Volume
  volumeUp(): Promise<void>;
  volumeDown(): Promise<void>;
  mute(): Promise<void>;

  // Apps
  launchApp(appId: string): Promise<void>;
  getApps?(): Promise<App[]>;

  // Power
  powerOff(): Promise<void>;

  // Info
  getInfo(): Promise<TVInfo>;
}

type RemoteKey = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'ENTER' | 'BACK' | 'HOME' | 'MENU' | 'EXIT';
```

Each TV brand has its own adapter class implementing this interface. The server instantiates the correct adapter based on the user's TV selection.

---

## User Flow

### 1. Setup (First Time)

```
[Select TV Type] → [Enter IP or Auto-Discover] → [Pair with TV] → [Save Config] → [Remote UI]
```

1. User opens the webapp
2. Selects their TV brand from a list (LG, Samsung, Roku, etc.)
3. Either enters the TV's IP manually or clicks "Scan Network"
4. If pairing is required, the TV shows a prompt — user accepts on the TV
5. Credentials are saved to a local JSON file on the server
6. User is taken to the remote control UI

### 2. Reconnection (Subsequent Uses)

```
[Open Webapp] → [Auto-connect with saved credentials] → [Remote UI]
```

Saved credentials (client-key for LG, token for Samsung, etc.) allow instant reconnection.

### 3. Using the Remote

Two modes, switchable via tabs:

**Remote Mode:**
- D-pad (UP/DOWN/LEFT/RIGHT/ENTER)
- BACK and HOME buttons
- Volume Up/Down/Mute
- Play/Pause/Rewind/FastForward
- Netflix launch button
- Power off button

**Keyboard Mode:**
- Full text input field
- Text is sent to the TV in real-time as you type (debounced)
- Clear button to delete all text
- Enter/Submit button
- Back button to return to remote

---

## UI Design

### Layout (Mobile-First)

```
┌─────────────────────────┐
│  ● Connected to LG TV   │  ← Status bar
├─────────────────────────┤
│  [Remote]  [Keyboard]   │  ← Mode tabs
├─────────────────────────┤
│                          │
│      ┌───┐              │
│      │ ▲ │              │
│  ┌───┼───┼───┐          │
│  │ ◄ │ OK│ ► │          │
│  └───┼───┼───┘          │
│      │ ▼ │              │
│      └───┘              │
│                          │
│  [BACK]        [HOME]   │
│                          │
│  ─────────────────────  │
│                          │
│  [◄◄] [▶/❚❚] [►►]      │  ← Media controls
│                          │
│  [VOL-] ████████ [VOL+] │  ← Volume
│                          │
│  [🔇]  [NETFLIX] [⏻]   │  ← Quick actions
│                          │
└─────────────────────────┘
```

### Keyboard Mode

```
┌─────────────────────────┐
│  ● Connected to LG TV   │
├─────────────────────────┤
│  [Remote]  [Keyboard]   │
├─────────────────────────┤
│                          │
│  ┌─────────────────────┐│
│  │ Breaking Bad    [×] ││  ← Text input field
│  └─────────────────────┘│
│                          │
│  Characters are sent to  │
│  the TV as you type.     │
│                          │
│  [Clear All]  [Enter ↵] │
│                          │
│  [BACK]                  │  ← Navigate back on TV
│                          │
└─────────────────────────┘
```

### Color Scheme

Dark theme to match Netflix aesthetic:
- Background: `#141414` (Netflix dark)
- Cards/buttons: `#2a2a2a`
- Accent: `#E50914` (Netflix red)
- Text: `#FFFFFF`
- Secondary text: `#999999`

---

## API Routes

All routes are under `/api/tv/`:

| Route | Method | Description |
|-------|--------|-------------|
| `/api/tv/discover` | GET | Scan network for TVs |
| `/api/tv/connect` | POST | Connect to a TV `{ type, ip, credentials? }` |
| `/api/tv/disconnect` | POST | Disconnect from current TV |
| `/api/tv/status` | GET | Get connection status |
| `/api/tv/pair` | POST | Initiate pairing |
| `/api/tv/key` | POST | Send a remote key `{ key: "UP" }` |
| `/api/tv/text` | POST | Send text `{ text: "query" }` |
| `/api/tv/text/delete` | POST | Delete characters `{ count: 1 }` |
| `/api/tv/text/enter` | POST | Press enter on text input |
| `/api/tv/media` | POST | Media control `{ action: "play" }` |
| `/api/tv/volume` | POST | Volume control `{ action: "up" }` |
| `/api/tv/launch` | POST | Launch app `{ appId: "netflix" }` |
| `/api/tv/power` | POST | Power off |
| `/api/tv/config` | GET/PUT | Read/save TV configuration |

---

## State Management

### Server-Side
- Single active TV connection managed in-memory (singleton pattern)
- Config persisted to `~/.netflixremote/config.json`
- Structure: `{ tvType, ip, credentials, lastConnected }`

### Client-Side
- React state via hooks
- Polling `/api/tv/status` every 3 seconds for connection state
- Optimistic UI — buttons show press feedback immediately

---

## File Structure

```
netflixremote/
├── DESIGN.md
├── context.md
├── package.json
├── next.config.js
├── tsconfig.json
├── tailwind.config.js
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with dark theme
│   │   ├── page.tsx            # Main page — redirects based on setup state
│   │   ├── setup/
│   │   │   └── page.tsx        # TV selection + IP + pairing
│   │   ├── remote/
│   │   │   └── page.tsx        # Remote control UI
│   │   └── api/
│   │       └── tv/
│   │           ├── discover/route.ts
│   │           ├── connect/route.ts
│   │           ├── disconnect/route.ts
│   │           ├── status/route.ts
│   │           ├── pair/route.ts
│   │           ├── key/route.ts
│   │           ├── text/route.ts
│   │           ├── media/route.ts
│   │           ├── volume/route.ts
│   │           ├── launch/route.ts
│   │           ├── power/route.ts
│   │           └── config/route.ts
│   ├── lib/
│   │   ├── adapters/
│   │   │   ├── types.ts        # TVAdapter interface
│   │   │   ├── index.ts        # Adapter factory
│   │   │   ├── lg-webos.ts     # LG webOS adapter
│   │   │   ├── samsung.ts      # Samsung adapter
│   │   │   ├── roku.ts         # Roku adapter
│   │   │   └── stub.ts         # Stub for unsupported platforms
│   │   ├── discovery.ts        # SSDP/mDNS network scanner
│   │   ├── config.ts           # Config file management
│   │   └── tv-manager.ts       # Singleton connection manager
│   └── components/
│       ├── RemotePad.tsx       # D-pad + buttons
│       ├── MediaControls.tsx   # Play/pause/etc
│       ├── VolumeControl.tsx   # Volume buttons
│       ├── KeyboardInput.tsx   # Text input mode
│       ├── QuickActions.tsx    # Netflix, power, mute
│       ├── StatusBar.tsx       # Connection status
│       └── TVSetup.tsx         # Setup wizard components
```

---

## Key Technical Decisions

### 1. Why Next.js App Router?
- API routes co-located with frontend
- Server-side rendering for fast initial load
- Single `npm run dev` to start everything

### 2. Why not WebSocket between browser and server?
- HTTP polling is simpler and sufficient — remote commands are fire-and-forget
- No need for real-time server→client streaming for a remote control
- Reduces complexity significantly

### 3. Singleton TV connection
- Only one TV connection active at a time (mirrors physical remote behavior)
- Connection state lives in a module-level variable — survives across API requests
- If the user wants to switch TVs, they disconnect first

### 4. Config persistence
- Stored as JSON in `~/.netflixremote/config.json`
- Contains TV type, IP, and encrypted credentials
- Allows auto-reconnect on server restart

---

## Making It Universal: Multi-TV Architecture

The adapter pattern makes it trivial to add new TV brands:

1. **Implement `TVAdapter`** for the new platform
2. **Register it** in the adapter factory (`createAdapter(type)`)
3. **Add the brand** to the setup UI dropdown

### Auto-Discovery Strategy

Run all discovery protocols in parallel:
- SSDP scan for LG, Samsung, Roku, Sony, Vizio
- mDNS scan for Android TV, Apple TV, Chromecast
- Merge by IP, deduplicate, fingerprint by response headers

### Future Extensibility
- **Macros**: Chain multiple commands (e.g., "Open Netflix → Search → Type query")
- **Voice control**: Web Speech API → send text
- **Multi-TV**: Control multiple TVs simultaneously
- **Wake-on-LAN**: Power on TVs remotely

---

## Design Critique & Revision Notes

### Critique 1: Latency
**Issue:** HTTP round-trip per button press may feel sluggish.
**Mitigation:** Keep-alive connections, optimistic UI feedback, consider WebSocket upgrade path for rapid button presses (e.g., holding volume). For v1, HTTP is fine — typical round-trip on LAN is <50ms.

### Critique 2: Security
**Issue:** No authentication on the webapp itself — anyone on the network can control the TV.
**Mitigation:** v1 accepts this (same as any TV remote app). Future: add optional PIN lock on the webapp.

### Critique 3: TV Connection Resilience
**Issue:** TV might disconnect (sleep, network change). Need reconnection logic.
**Mitigation:** Each adapter implements auto-reconnect. Status polling detects disconnection and shows UI prompt.

### Critique 4: Text Input UX
**Issue:** For TVs without native text input (Android TV, Apple TV, Vizio), typing requires navigating an on-screen keyboard character by character.
**Mitigation:** For these platforms, show a note explaining the limitation. For LG/Samsung/Roku which have native text APIs, provide full keyboard experience.

### Critique 5: Discovery Reliability
**Issue:** SSDP is unreliable — UDP packets can be dropped, some routers block multicast.
**Mitigation:** Always provide manual IP entry as fallback. Show "Can't find your TV?" link.

### Critique 6: Mobile UX
**Issue:** Must work perfectly on phones since that's the primary use case.
**Mitigation:** Mobile-first design, large touch targets (48px minimum), viewport meta tag, haptic feedback via Vibration API.

---

## Dependencies

```json
{
  "dependencies": {
    "next": "^14",
    "react": "^18",
    "react-dom": "^18",
    "lgtv2": "^1.4.1",
    "node-ssdp": "^4.0.1",
    "tailwindcss": "^3"
  },
  "devDependencies": {
    "typescript": "^5",
    "@types/react": "^18",
    "@types/node": "^20"
  }
}
```

Samsung and Roku adapters will be added as stubs first, with real implementations using `samsung-tv-control` and `roku-client` packages.

---

## Summary

This is a Next.js webapp that bridges the gap between your phone and your TV. The backend maintains a persistent connection to the TV using brand-specific protocols, while the frontend provides a clean, Netflix-themed remote control UI with both d-pad navigation and keyboard input modes. The adapter pattern ensures any TV brand can be supported by implementing a single interface.
