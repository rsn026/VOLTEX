# VOLTEX — Game Description

## What it is

**VOLTEX** is a browser-based, futuristic 3D arcade racing game. You pilot a
neon hovercar through stylised circuits — from a rain-slick neon city oval to a
desert dust storm, a green valley, and a frozen glacier run — chasing lap
records, beating AI rivals, and climbing a championship ladder. It runs entirely
in the browser (no install) on desktop and mobile, and supports head-to-head
multiplayer over a room code.

The aesthetic is "synthwave / Tron arcade": chrome titles, scanlines, neon
trails, a synth soundtrack, and a real V8 engine sample whose pitch and volume
follow your speed and throttle. The whole thing is built to feel like a coin-op
attract loop the moment you load it.

## Core gameplay loop

1. Pick a mode — **Championship**, **Free Race**, or **Multiplayer**.
2. Pick a car in the **Garage** (each has its own top speed / acceleration /
   handling profile) and a track.
3. Race three laps against AI rivals (or other humans). Manage steering, brake,
   and a limited **nitrous boost**.
4. Earn **credits** for finishing position and lap records. Spend them in the
   **Shop** on car upgrades and cosmetics, or use real money via Stripe Checkout
   for credit packs.
5. Beat a level in Championship to unlock the next, harder one.

## Mechanics

### Driving model
- Custom arcade physics tuned for "drift-friendly grip" — not a sim, but with
  real weight transfer, oversteer when you boost mid-corner, and tire screech
  when grip breaks.
- Speed is reported in km/h on the HUD and feeds back into both visuals
  (motion-blur lines, camera shake) and audio (engine pitch, screech mix).
- **Nitrous boost** is a held action that adds thrust and a high-pass whine
  while it's active, with a cooldown so you can't spam it.

### Tracks
- Four hand-built circuits — **NEON OVAL**, **DESERT STORM**, **GREEN VALLEY**,
  **GLACIER RUN** — each with its own scenery, lighting, particle system
  (rain / dust / snow), and surface feel.
- Lap times persist locally per-track in a **Records** screen so you can chase
  your own best.

### AI opponents
- AI rivals follow the racing line via a waypoint system in
  `components/game/AiBots.tsx`, with three difficulty tiers:
  - **EASY** — slower top speed, wider racing line, more forgiving mistakes.
  - **MEDIUM** — balanced; standard grip; will defend a position.
  - **HARD** — aggressive cornering, near-optimal line, late braking, will
    counter your overtakes.
- In **Championship** mode, the AI difficulty automatically scales with your
  level so the ladder gets progressively harder.

### Championship
- A ladder of levels, each pinned to a specific track + difficulty.
- Levels lock until you beat the previous one. Completing a level credits your
  balance and unlocks the next.
- Persisted in `localStorage` so progress survives reloads.

### Multiplayer
- Real-time, room-code based multiplayer (create a room, share the code,
  others join). Server lives in the `api-server` artifact; the client uses
  `lib/useMultiplayer.ts` to sync race state, positions, and the start gun.

### Economy & Shop
- **Credits** are the in-game currency, earned by finishing races and beating
  records.
- The **Shop** sells credit packs via real Stripe Checkout (server-verified —
  the client never trusts the redirect alone; it calls
  `/api/shop/verify-session` to confirm payment before crediting your
  balance, and dedupes by session id so a double-refresh can't double-credit).
- Buying credits requires signing in. Purchased credits, and the cars and
  upgrades bought with them, are stored server-side on the account, so they
  survive cleared browser data and follow the player to other devices. Race and
  ad winnings stay in the browser and are spent first.
- The **Garage** lets you select between three cars (PHANTOM X1, NEON GHOST,
  TITAN VOID), each with distinct stats and silhouettes.

### Audio
- The player engine is a **real Audi V8 sample**, looped seamlessly via an
  overlap-add crossfade in code so the loop never clicks, with a synthesized
  low layer underneath. Pitch, volume and brightness follow the car's speed,
  throttle and boost, updated every frame. There is no gearbox, so revs are
  continuous.
- Tire skid, braking, off-road rumble, wind, nitrous, boost pickup, countdown,
  GO horn, lap chime, finish (fuller fanfare for a win) and menu clicks are
  synthesized with the Web Audio API.
- Race sounds fall silent on pause and in a background tab, and are released
  when you leave the race.
- Races have their own soundtrack, an original 16-bar, 140 BPM loop computed in
  code. It fades in at GO, holds its place on pause, dips under skids, braking
  and nitrous, and fades out at the finish. Settings has a music volume slider
  (default 15%).
- The menus have a **synthwave background music bed** (detuned saw pads → low-pass filter
  with slow LFO, square bass, triangle arpeggio cycling a 4-chord progression
  at ~92 BPM) is also synthesized in code — no music asset to download.
- A single **mute toggle** in **Settings** routes through one master gain, so
  it instantly silences the engine, SFX, and music together. Persisted to
  `localStorage`.

### Controls & accessibility
- Fully **rebindable keys** (steer, accelerate, brake, boost) with duplicate
  detection and a "reset to defaults" button.
- A **MOBILE** platform mode replaces the keyboard with on-screen touch
  buttons sized for thumbs.
- Mute is one tap away from the main menu.

## How AI was used

AI was used in two distinct ways: **inside the game**, and **to build the
game**.

### Inside the game (gameplay AI)
- **Rival drivers** — every non-player car on the track is driven by an AI
  controller (`AiBots.tsx`). It samples upcoming track waypoints, computes a
  target steering angle and throttle, and applies difficulty-scaled noise to
  braking points and racing-line offsets. HARD bots brake later, take a
  tighter apex, and re-attack on the exit; EASY bots brake early and hold a
  wider line.
- **Difficulty scaling** — the championship picks an AI tier based on your
  current level so the ladder ramps without manual tuning.

### To build the game (developer tooling)
- The entire project — physics tuning, AI behaviours, track geometry, UI,
  Stripe checkout flow, multiplayer protocol, audio engine, and the synthwave
  music synth — was built collaboratively with **Replit's AI Agent**.
- AI was used for: scaffolding the React + Three.js + TypeScript project,
  generating the seamless engine-loop crossfade math, designing the AI bot
  controller, debugging multiplayer race-start desync, writing the Stripe
  server-side verification flow, and iterating on the visual style of menus
  and HUD elements.
- All AI-generated code was reviewed, tested in the live preview, and refined
  by hand — the AI was a co-pilot, not an autopilot.

## Feature list (at a glance)

**Modes**
- Championship ladder with locked/unlocked progression
- Free Race (any car, any map, any difficulty)
- Multiplayer with room codes
- Personal Records / leaderboard screen

**Tracks (4)**
- NEON OVAL — neon city night
- DESERT STORM — sandstorm desert
- GREEN VALLEY — daylight countryside
- GLACIER RUN — frozen ice circuit

**Cars (3)**
- PHANTOM X1 — balanced
- NEON GHOST — top-speed bias
- TITAN VOID — heavy grip / acceleration bias

**AI**
- Three difficulty tiers (Easy / Medium / Hard)
- Waypoint-following racing line with per-tier braking & line offsets
- Auto-scaled difficulty in Championship

**Audio**
- Real V8 engine sample, seamlessly looped, reactive to speed and throttle
- Synthesized skid, braking, off-road, nitrous, countdown, lap, finish and UI sounds
- Synthwave menu music and a race soundtrack (in-code, no assets)
- Music volume slider and master mute in Settings

**Economy**
- Earn credits per race
- Stripe-powered credit packs with server-side session verification
- Purchased credits stored per account on the server; winnings and progress in
  `localStorage`

**Customisation**
- Three selectable cars in the Garage
- Fully rebindable keyboard controls with duplicate detection
- Desktop / Mobile platform modes (touch controls on mobile)
- Mute toggle, settings persist across sessions

**UX / polish**
- Animated neon menu background with parallax skyline & moving car
- Title scramble effect on the VOLTEX wordmark
- HUD with live speed, lap time, position, and boost meter
- Auto-handled Stripe success/cancel return URLs with toast feedback
- 60 fps target on modern desktop browsers

**Tech stack**
- TypeScript + React + Vite frontend
- Three.js + React Three Fiber for the 3D world
- Express + PostgreSQL (via Drizzle ORM) backend (`api-server`)
- Web Audio API for all sound and music
- Stripe Checkout for payments
- WebSocket-style room sync for multiplayer
- pnpm monorepo with shared libraries
