# ویلا (`villa`) — Persian Mobile-First 3D Architectural Villa

Transform the interactive 10×10m architectural 3D villa web application into **ویلا** (`villa`), a 100% Persian (Farsi) RTL experience powered by the **Vazirmatn** typeface and Persian numerals, equipped with an **auto-wide responsive portrait lens and quick wide-angle toggle** specifically engineered so smartphone users see the entire room comfortably without forced screen rotation.

---

## User Review & Critical Decisions

> [!IMPORTANT] All key design and localization preferences were confirmed in Phase 1 clarification. Review the summary below and click **Proceed** when ready to execute.

- **Confirmed Decision 1 — Mobile Lens Strategy**: Implement an **Auto-Wide Portrait Lens** that automatically widens the vertical field of view (`FOV`) on narrow mobile viewports (restoring wide horizontal visibility in natural portrait orientation) paired with a **1-tap Wide-Angle Lens Toggle** for extra-wide framing—avoiding forced 45°/90° page rotation.
- **Confirmed Decision 2 — Full Persian RTL & Numerals**: Localize 100% of the interface, room names, interactive prompts, toast feedback, architectural floor plan, customization drawer, Smart TV channels, and discovery ranks into natural **Persian (Farsi)** with `dir="rtl"`, `lang="fa"`, and **Persian numerals (`۰–۹`)**.
- **Confirmed Decision 3 — Project Naming & Typography**: Display **"ویلا"** across the visible Persian UI and **"villa"** in page/application metadata, using **Vazirmatn** as the primary typeface across display headings, body copy, and tabular numerals.

---

## 1. Overview & Core Concept

- **What It Does**: Lets visitors walk through a richly detailed, single-story 10×10m architectural villa and courtyard garden in real-time 3D—opening hinged and sliding doors, operating kitchen appliances and bathroom fixtures, spinning vinyl records, rolling backgammon dice, switching Smart TV channels, customizing finishes and lighting moods, and collecting 10 hidden Golden Keys.
- **Target Audience & Context**: Mobile-first Persian-speaking players and architectural explorers holding phones vertically in one or two hands, as well as desktop users navigating with keyboard and mouse.
- **Key Value**: Eliminates the narrow "keyhole" camera effect on vertical smartphone screens while delivering a cohesive, culturally authentic Persian architectural tour that deploys as a zero-backend static site on GitHub Pages.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Title & Live Villa Flyover**: Opens to an orbital 3D tour around the sunlit villa with the **ویلا** architectural crest, concise Persian description, and a single primary **"ورود به ویلا"** start button (supporting `Enter`/`Space` and `?autostart=1`).
2. **First-Person Mobile Exploration & Lens Toggle**:
   - The camera automatically adapts its FOV to portrait phone dimensions on entry so walls, furniture clusters, and doorways read clearly at a glance.
   - Tapping the **Lens Toggle** (`نمای استاندارد` ↔ `لنز عریض`) smoothly interpolates the camera FOV (`THREE.MathUtils.damp`) for ultra-wide room inspection without bending straight architectural walls.
   - Left-thumb analog joystick moves the player while right-side drag looks around, direct taps raycast 3D objects, and a centered contextual CTA appears near interactive items.
3. **Dollhouse Cutaway & 2D Blueprint Teleport**: Switching to **نمای ماکت (Dollhouse)** hides the roof automatically and widens framing on portrait phones so the full 10×10m plan fits inside the viewport; opening the **نقشه معماری** modal lets players teleport to any zone in one tap.
4. **Atmosphere, Finishes & Discovery Victory**: The **فضا و متریال** bottom sheet switches sun mood (*صبح*، *طلایی*، *گرگ‌ومیش*، *شب*), floor finish, interior plaster tone, roof cutaway, and tracks all 8 hidden villa interactions; finding all 10 keys triggers the Persian victory modal.

### Visual Identity & Theme
- **Aesthetic Direction**: Warm architectural minimalism—dark slate (`#14171c`) HUD panels paired with brushed brass (`#e3b868`) primary accents and warm ivory (`#f5f1e8`) typography so the sunlit 3D villa interior remains the clear focal anchor.
- **Typography & RTL Hierarchy**:
  - Primary typeface: **Vazirmatn** (`400`, `500`, `600`, `700`) applied globally via `<html lang="fa" dir="rtl">` with `font-variant-numeric: tabular-nums` and native Persian numeral formatting (`۰–۹`) for counts, areas (`متر مربع`), timers, and scores.
  - Strictly single-line compact controls (`whitespace-nowrap shrink-0`) with truncation fallbacks and balanced headline wrapping (`text-wrap: balance`).
- **Mobile HUD & Spatial Discipline**:
  - Top bar + bottom thumb controls occupy `≤ 15%` of mobile viewport height, leaving `≥ 85%` of the 3D scene unobstructed.
  - All interactive buttons meet `≥ 44×44px` hitboxes (`54px` jump button, `108×108px` movement thumbstick).
  - Unboxed metadata (`۰/۱۰ کلید · ۱/۹ فضا`) separated by `·` with zero pill capsules, zero pulsing status dots, and zero `backdrop-filter` over the WebGL canvas.
  - Bottom movement joystick and jump cluster maintain consistent physical left/right screen placement (`dir="ltr"` container for thumb ergonomics) even while text and modals flow `rtl`.

### Interactive Feedback & Motion
- Smooth exponential FOV damping when switching lens presets or toggling Dollhouse view.
- Instant transient Persian feedback toasts below the top bar, Web Audio synthesized effects (chimes, footsteps, water, vinyl, dice), and particle bursts on key collection.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Auto-Wide Responsive Portrait Lens + Wide Toggle vs. Forced Rotation or Curved Fisheye**
  - *Chosen Approach*: Dynamically compute `PerspectiveCamera.fov` from viewport aspect ratio (automatically raising portrait vertical FOV from `62°` desktop baseline to `~92°` on narrow phones, plus a user-selectable `لنز عریض` ultra-wide mode at `~106°` portrait / `~82°` landscape, and wider Dollhouse framing on portrait screens), animated via `THREE.MathUtils.damp`.
  - *Why*: Restores comfortable horizontal room visibility in natural portrait grip without distorting straight architectural lines, breaking touch-drag axes, or colliding with mobile browser chrome.
  - *Alternatives Considered*:
    - *Forced 45° or 90° CSS Page Rotation*: Severely degrades UX—45° clips corners awkwardly, and 90° rotation reverses thumb-drag axes relative to how the phone is held and fights native OS auto-rotation.
    - *Full Post-Processing Barrel Fisheye Shader*: Adds an extra render-target pass (hurting mobile FPS and software-WebGL performance) and bends architectural walls, making doorways harder to judge.

- **Decision 2 — Full Persian RTL Localization with Native Persian Numerals**
  - *Chosen Approach*: Centralize a Persian localization layer (including a Latin-to-Persian digit formatter `toPersianDigits`) covering all architectural zone definitions, collectible keys, secrets, HUD labels, modals, and live TV canvas graphics.
  - *Why*: Ensures zero mixed-language English leftovers in the UI while keeping `RoomId` keys and discovery math decoupled and testable.

- **Decision 3 — Static GitHub Pages Compatibility & Reproducible Prompt**
  - *Chosen Approach*: Preserve conditional static export (`STATIC_EXPORT=true` / `PAGES_BASE_PATH`) and GitHub Actions workflow (`deploy.yml` updated for **villa**), and update the project's reproducible specification prompt (`PROMPT.md`) with every new requirement (name, Persian/Vazirmatn RTL, mobile lens math, and deployment setup).
  - *Why*: Enables one-click static hosting on GitHub Pages (Source: GitHub Actions) and gives the user a complete, self-contained specification prompt for future AI coding sessions.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & State Flow
```
┌──────────────────────────────────────────────────────────────────────┐
│  Root Layout (lang="fa", dir="rtl", Vazirmatn font, title="villa")   │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
┌──────────────────────────────────▼───────────────────────────────────┐
│  App Shell State (title | playing | paused | gameover)               │
│  HUD State · Active Room · Keys · Secrets · LensMode (normal | wide) │
└───────┬──────────────────────────┬────────────────────────┬──────────┘
        │                          │                        │
        ▼                          ▼                        ▼
┌───────────────────┐   ┌───────────────────────┐   ┌──────────────────┐
│  3D Villa Engine  │   │  Persian RTL HUD      │   │  Overlay Modals  │
│  (WebGL Canvas)   │   │  (Top Info & Actions, │   │  · 2D Floor Plan │
│  · Aspect-Aware   │   │   Lens Toggle, Mute,  │   │    Teleport Map  │
│    FOV Controller │   │   Joystick & Jump,    │   │  · Atmosphere &  │
│  · Procedural     │   │   Contextual CTA,     │   │    Materials     │
│    10×10m Rooms   │   │   Persian Toasts)     │   │    Bottom Sheet  │
│  · Raycast & AABB │   └───────────────────────┘   └──────────────────┘
└───────────────────┘
```

### Data Model & State
- **Engine & HUD State**: Extends `VillaHUDState` and `VillaEngineHandle` with `lensMode: 'normal' | 'wide'` (`setLensMode`) alongside existing `cameraMode`, `timeOfDay`, `floorStyle`, `wallTone`, and `roofMode`.
- **Responsive Camera Lens Function**: Pure helper computing target FOV from `(aspectRatio, cameraMode, lensMode)`:
  - *Walk Mode (`normal`)*: Smoothly scales vertical FOV from `62°` (landscape `aspect ≥ 1.15`) up to `92°` (narrow portrait `aspect ≤ 0.50`).
  - *Walk Mode (`wide`)*: Smoothly scales vertical FOV from `82°` (landscape) up to `106°` (narrow portrait), giving ultra-wide architectural sightlines.
  - *Dollhouse Mode*: Scales vertical FOV (`52°` landscape up to `72°` portrait) and slightly adjusts orbit distance on portrait viewports so the entire 10×10m villa remains framed cleanly.
- **Architectural & Localization Data**: All 10 rooms, 10 Golden Keys, 8 Villa Secrets, discovery rank calculations, and procedural 3D interactable labels/messages return clean Persian strings while preserving structural collider IDs and unit-tested collision invariants.

### Interactive Component & State Mapping
- **Lens Toggle Button (Top Utility Bar)** → calls `engine.setLensMode(next)` → updates HUD icon/label (`نمای عریض` / `نمای استاندارد`), emits a short Persian toast, and smoothly damps `camera.fov` in the render loop.
- **ResizeObserver** → updates `camera.aspect` and target FOV automatically whenever the phone rotates between portrait and landscape or resizes.
- **Blueprint Modal & Customize Drawer** → render in RTL with Persian numerals, updated room titles, material swatches, and live state bindings to `teleportToRoom`, `setTimeOfDay`, `setFloorStyle`, `setWallTone`, and `setRoofMode`.
- **Static Export Pipeline** → `npm run build` with `STATIC_EXPORT=true` generates `./out` cleanly with zero runtime server dependencies, deployed automatically by GitHub Actions on push.
