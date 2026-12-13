# Copy-Paste Prompt for Building `villa` (ویلا)

Copy and paste the prompt below into any AI coding assistant along with the villa floor plan image (`10m × 10m` ground floor plan) to recreate this exact Persian RTL, mobile-first 3D Villa Exploration Web App and GitHub Pages static deployment setup.

---

Build a mobile-first, lightweight, richly detailed **3D Interactive Architectural Villa Exploration Game** named **`villa`** (displayed in Persian UI as **ویلا**) using **Next.js (App Router, TypeScript, Tailwind CSS)** and **Three.js** based on the attached **10m × 10m ground floor plan** (`x ∈ [-5, +5]`, `z ∈ [-5, +5]`, where North = `-Z`, South = `+Z`, West = `-X`, East = `+X`).

### 1. Project Naming, Full Persian (Farsi) RTL Localization & Vazirmatn Typography
- **Project Identity**:
  - Set `"name": "villa"` in `metadata.json`, `<title>villa — ویلا | گشت‌وگذار معماری سه‌بعدی</title>` in `app/layout.tsx`, and `"ویلا"` across all visible UI headings, wordmarks, and title screens.
- **100% Persian RTL & Persian Numerals**:
  - Configure `<html lang="fa" dir="rtl">` in `app/layout.tsx`.
  - Load **Vazirmatn** (`weights 400, 500, 600, 700`) via Google Fonts and set `--font-display`, `--font-body`, and `--font-mono` to `'Vazirmatn', system-ui, -apple-system, sans-serif` with `font-variant-numeric: tabular-nums`.
  - Provide a pure `toPersianDigits(value)` helper that converts all Latin digits (`0–9`) into Persian digits (`۰–۹`) across every HUD counter, room area (`متر مربع`), timer, discovery percentage, blueprint map code, toast message, and modal.
  - Translate **100% of user-facing strings** into natural, idiomatic Persian (Farsi): room titles and descriptions, 10 Golden Key names & hints, 8 interactive secrets, door/appliance labels and action verbs, Smart TV channel titles (`شبکه ۰۱ · شومینه`, `شبکه ۰۲ · آسمان شب`, `شبکه ۰۳ · بازی کلاسیک`), discovery ranks (`میهمان تازه‌وارد` → `معمار ارشد ویلا`), customization swatches, pause/victory modals, and WebGL error fallbacks.
  - Keep physical thumb ergonomics consistent regardless of RTL text flow: wrap the bottom movement joystick + action cluster in `dir="ltr"` so the left-thumb analog stick stays on the bottom-left and the jump/mute/lens buttons stay on the bottom-right, while internal text and modals render `dir="rtl"`.

### 2. Mobile-First Auto-Wide Portrait Lens + Wide-Angle Toggle
- Solve the narrow horizontal "keyhole" field-of-view issue on vertical smartphone screens (`9:19.5` portrait) without forcing awkward 45°/90° CSS page rotations or heavy barrel distortion shaders:
  - Implement a pure `computeResponsiveFov(aspect, cameraMode, lensMode)` helper (`lensMode: 'normal' | 'wide'`):
    - **Walk Mode (`normal` — auto-wide portrait)**: Computes vertical FOV from a target horizontal FOV (`88°`), clamped between `62°` (desktop landscape) and `94°` (narrow portrait phones `aspect ≈ 0.46`). This increases horizontal room visibility on portrait phones by ~70% while keeping architectural walls straight and natural.
    - **Walk Mode (`wide` — لنز عریض)**: Computes vertical FOV from a target horizontal FOV (`104°`), clamped between `78°` (desktop landscape) and `108°` (narrow portrait phones), doubling horizontal sightlines for tight interiors like bathrooms, hallways, and kitchen counters.
    - **Dollhouse Mode (`نمای ماکت`)**: Automatically widens FOV on portrait screens (`72°` normal / `82°` wide vs `54°`/`68°` landscape) and scales orbit camera distance by `1.18×` on portrait screens (`aspect < 1`) so the entire 10×10m villa + pool patio fits comfortably inside the mobile viewport.
    - **Title Screen Tour**: Uses portrait-aware distance (`15.2m` on portrait vs `13.5m` on landscape) and Dollhouse FOV curve so the opening flyover frames the full villa on phones.
  - Smoothly interpolate `camera.fov` toward `targetFov` inside the render loop using `THREE.MathUtils.damp(camera.fov, targetFov, 10, dt)` and update `camera.updateProjectionMatrix()` on `ResizeObserver` events (portrait ↔ landscape rotation) and lens toggles.
  - Expose a **1-tap Wide Lens Toggle** button in the mobile bottom-right thumb zone (`عریض` / `لنز`), in the desktop top utility bar, and inside the **فضا، نور و متریال** customization drawer.

### 3. Zero-Asset Lightweight Performance Strategy
- **Zero external `.glb`, `.png`, `.hdr`, or `.mp3` downloads** so first load on mobile phones is instant with zero 404 errors.
- Construct **all 3D architecture, furniture, and garden props procedurally** using Three.js geometries (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`, `TorusGeometry`, `LatheGeometry`, `TubeGeometry`) assembled into **3–12 part `THREE.Group` models** with calibrated `MeshStandardMaterial` / `MeshPhysicalMaterial` PBR properties (`roughness` contrast `>= 0.25` between adjacent surfaces).
- Use `THREE.InstancedMesh` for repeated elements (stair balusters, timber privacy slats, atrium river pebbles, pergola louvers, exterior cypress trees, and a zero-GC pooled particle ring buffer).
- Generate all textures procedurally on small `256×256` or `512×512` HTML5 `<canvas>` elements (`THREE.CanvasTexture` with `SRGBColorSpace` on albedo maps and `anisotropy` set to max capability):
  - Switchable floor textures: Oak Parquet (`پارکت بلوط`), Carrara Marble (`مرمر کارارا`), Terrazzo (`ترازو`).
  - Micro-bump mineral plaster for interior walls (`سنگ آهک`, `گچ مریم‌گلی`, `سنگ اسلیت`).
  - Geometric Persian medallion rugs (crimson, teal, and sand palettes).
  - Kitchen & bathroom tiles, lawn grass, pool water caustics, and live-updating `CanvasTexture` (~10 Hz) for the 65" Smart TV screen.
- Generate a studio environment map via `RoomEnvironment` + `PMREMGenerator` so brass, chrome, and glass render with realistic reflections.
- Include a software-WebGL (`SwiftShader`/`llvmpipe`) guard reading `WEBGL_debug_renderer_info` that caps pixel ratio to `1`, disables expensive shadow maps/antialiasing, and paces frames via `fenceSync` `afterDraw()` without altering scene content.
- Synthesize **all sound effects procedurally via Web Audio API**: wood/tile footsteps, hinged/sliding door sounds, light switch clicks, water faucet/fountain/shower noise-filtered splashes, dice clatter, golden key chimes, victory fanfare, and a looping lo-fi pentatonic vinyl record player.

### 4. Exact 10m × 10m Architectural Layout & Room Details
Map every zone accurately to the single-story ground floor plan (`WALL_HEIGHT = 3.25m`, **no second floor**):
- **Beginner-Friendly Wide Pathways**: `PLAYER_RADIUS = 0.22m`, doorways `0.79m–1.10m` wide, and interior corridors `1.10m–1.70m` wide so mobile users glide through effortlessly with smooth wall sliding.
1. **Zone ۱ — لابی ورودی (`2.5 m²`, SW corner `x: -5..-3.05, z: 2.95..5.0`)**: Wide hinged oak front door (`1.06m` clear) with brass handles, doormat, oak console bench, ceramic tray, circular brass mirror, and interactive **صفحه کلید هوشمند ویلا**.
2. **Zone ۲ — فضای پله خمیده (`8.0 m²`, West side `x: -5..-3.05, z: -1.65..2.95`)**: Non-walkable sculpted straight-to-curved oak staircase (`7` straight + `7` curved treads) with instanced brass balusters and walnut handrail (`TubeGeometry`), capped under the single-story ceiling, plus instanced vertical wood privacy screen (`دید کور`) positioned west of the bedroom doorway.
3. **Zone ۳ — نشیمن اصلی (`27 m²`, South-Center `x: -3.05..1.15, z: -0.65..5.0`)**: Two 3-seater sofas + four armchairs around crimson Persian rug, walnut coffee table with brass samovar & saffron tea glasses, interactive **تخته نرد** with bouncing dice, interactive **گرامافون وینیل**, toggleable **آباژور ایستاده برنجی**, and wall art.
4. **Zone +۳ — سالن پذیرایی (`20 m²`, South-East `x: 1.15..5.0, z: -0.65..5.0`)**: Ceiling timber beam divider, panoramic floor-to-ceiling South glazing with dark steel mullions, teal Persian rug, sofa & armchairs, marble-and-brass coffee table, overhead brass ring chandelier, and interactive **تلویزیون هوشمند ۶۵ اینچ** cycling 4 animated channels.
5. **Zone ۴ — آشپزخانه و ناهارخوری (`14.5 m²`, North-East `x: 1.15..5.0, z: -5.0..-0.65`)**: Wide `1.13m` west entry opening, marble L-counter with interactive **شیر آب آشپزخانه**, **اسپرسوساز باریستا**, **اجاق گاز ۴ شعله** with range hood & steaming pot, interactive hinged **یخچال استیل** with stocked interior, peninsula breakfast bar with 3 stools, and dining table with 3 chairs + toggleable **چیدمان میز ناهارخوری**.
6. **Zone ۵ — نورگیر و حیاط مرکزی (`3.0 m²`, North-Center `x: -0.75..1.15, z: -5.0..-3.20`)**: Glass walls + interactive **درب شیشه‌ای نورگیر** (sliding), timber pergola skylight louvers, river pebbles, terracotta olive tree, 3 fluttering butterflies, and interactive **آبنمای سنگی نورگیر**.
7. **Zone ۶ — سرویس بهداشتی میهمان (`3.0 m²`, Center `x: -1.45..1.15, z: -1.85..-0.65`)**: Tiled vanity anteroom with interactive **آینه هالو و روشویی**, plus inner WC stall containing both an interactive **توالت فرنگی** and a traditional **توالت ایرانی**.
8. **Zone ۷ — اتاق خواب میهمان (`11.0 m²`, North-West `x: -5.0..-2.05, z: -5.0..-1.85`)**: Wide unobstructed hinged door, north garden window, sand Persian rug, queen bed, toggleable **چراغ‌های کنار تخت**, and interactive **کمد چوبی بلوط**.
9. **Zone ۸ — حمام کامل (`2.6 m²`, Center-North `x: -0.75..1.15, z: -3.20..-1.85`)**: Floating vanity with backlit mirror and interactive **دوش بارانی شیشه‌ای** with falling water droplet particles.
10. **Zone ح — حیاط و محوطه استخر (`96 m²`)**: Extended `140×140m` lawn fading into horizon fog, stone entry walkway, tiled pool patio deck with animated swimming pool & bobbing beach ball, two poolside loungers, interactive **باربیکیو ذغالی حیاط**, garden lanterns, and 16 instanced multi-tiered cypress trees.

### 5. Game Loop, Controls & Mobile-First HUD
- **State Machine** (`document.body.dataset.state` = `'title' | 'playing' | 'paused' | 'gameover'`):
  - Live 3D orbital flyover on Title Screen with bespoke SVG crest and **"ورود به ویلا"** (`data-start="true"`), supporting `?autostart=1` and `Enter`/`Space`.
  - **10 Collectible Golden Keys** (`1` per interior zone + `1` poolside) with proximity pickup, particle bursts, and Persian Victory Modal.
  - **8 Interactive Villa Experiences** tracked in the customization drawer.
- **Controls & Overlays**:
  - Bottom-left `108×108px` virtual analog joystick + right-side drag-to-look + direct tap-to-interact raycasting + centered contextual Interact CTA + `44×44px` minimum hitboxes (`54×54px` jump button).
  - Desktop support: `WASD`/Arrows, mouse drag, `E` interact, `Space` jump, `Esc`/`P` pause.
  - **2D Blueprint Teleport Map** (`نقشه معماری ۱۰×۱۰ متری`) with accurate East/West orientation (`dir="ltr"` floor grid, `dir="rtl"` labels), visited checkmarks, uncollected key icons, and 1-tap room teleportation.
  - **Atmosphere & Materials Sheet** (`فضا، نور و متریال`) to toggle lens mode, lighting mood (*صبح*، *طلایی*، *گرگ‌ومیش*، *شب*), floor material, wall palette, and roof cutaway.
  - Strict HUD rules: no `backdrop-filter` over the WebGL canvas, no static pill capsules, no pulsating status dots, and `<= 15%` aggregate sticky height on mobile.

### 6. GitHub Pages Static Export & Workflow
- Configure `next.config.ts` so `STATIC_EXPORT=true` (or `GITHUB_ACTIONS=true`) sets `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`, and applies `basePath` from `PAGES_BASE_PATH` while keeping `output: 'standalone'` for normal server runs.
- Include `.github/workflows/deploy.yml` using `actions/checkout@v4`, `actions/setup-node@v4` (Node 22 without `cache: "npm"`), `actions/cache@v4` for `~/.npm`, `actions/configure-pages@v5`, conditional `[ -f package-lock.json ] && npm ci || npm install --no-audit --no-fund`, `STATIC_EXPORT=true PAGES_BASE_PATH="${{ steps.pages.outputs.base_path }}" npm run build`, `touch out/.nojekyll`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4` so GitHub Pages works immediately when setting **Source: GitHub Actions**.

### 7. Unit Tests & Verification
- Decouple room bounds, spawn clearances, single-story floor height, non-walkable staircase collider, AABB + door toggling, `computeResponsiveFov`, `toPersianDigits`, and discovery scoring into pure TypeScript (`lib/villa/floorPlan.ts`) tested with `node:test` (`lib/villa/floorPlan.test.ts`).
