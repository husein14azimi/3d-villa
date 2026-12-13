# Copy-Paste Prompt for Building `villa` (ویلا)

Copy and paste the prompt below into any AI coding assistant along with the villa floor plan image (`10m × 10m` ground floor plan) to recreate this exact Persian RTL, mobile-first 3D Villa Exploration Web App and GitHub Pages static deployment setup.

---

Build a mobile-first, lightweight, richly detailed **3D Interactive Architectural Villa Exploration Web App** named **`villa`** (displayed in Persian UI as **ویلا**) using **Next.js (App Router, TypeScript, Tailwind CSS)** and **Three.js** based on the attached **10m × 10m ground floor plan** (`x ∈ [-5, +5]`, `z ∈ [-5, +5]`, where North = `-Z`, South = `+Z`, West = `-X`, East = `+X`).

### 1. Project Naming, Full Persian (Farsi) RTL Localization & Vazirmatn Typography
- **Project Identity**:
  - Set `"name": "villa"` in `metadata.json`, `<title>villa — ویلا | گشت‌وگذار معماری سه‌بعدی</title>` in `app/layout.tsx`, and `"ویلا"` across all visible UI headings, wordmarks, and title screens.
- **100% Persian RTL & Persian Numerals**:
  - Configure `<html lang="fa" dir="rtl">` in `app/layout.tsx`.
  - Load **Vazirmatn** (`weights 400, 500, 600, 700`) via Google Fonts and set `--font-display`, `--font-body`, and `--font-mono` to `'Vazirmatn', system-ui, -apple-system, sans-serif` with `font-variant-numeric: tabular-nums`.
  - Provide a pure `toPersianDigits(value)` helper that converts all Latin digits (`0–9`) into Persian digits (`۰–۹`) across every HUD counter, room area (`متر مربع`), discovery percentage, blueprint map code, toast message, and modal.
  - Translate **100% of user-facing strings** into natural, idiomatic Persian (Farsi): room titles and descriptions, 8 interactive villa experiences, door/appliance/fuse labels and action verbs, Smart TV channel titles (`شبکه ۰۱ · شومینه`, `شبکه ۰۲ · آسمان شب`, `شبکه ۰۳ · بازی کلاسیک`), discovery ranks (`میهمان تازه‌وارد` → `معمار ارشد ویلا`), customization swatches, pause modal, and WebGL error fallbacks.
  - Keep physical thumb ergonomics consistent regardless of RTL text flow: wrap the bottom movement joystick + action cluster in `dir="ltr"` so the left-thumb analog stick stays on the bottom-left and the jump/mute/lens buttons stay on the bottom-right, while internal text and modals render `dir="rtl"`.

### 2. Mobile-First Auto-Wide Portrait Lens + Wide-Angle Toggle
- Solve the narrow horizontal field-of-view issue on vertical smartphone screens (`9:19.5` portrait) without awkward CSS page rotations:
  - Implement a pure `computeResponsiveFov(aspect, cameraMode, lensMode)` helper (`lensMode: 'normal' | 'wide'`):
    - **Walk Mode (`normal` — auto-wide portrait)**: Computes vertical FOV from a target horizontal FOV (`88°`), clamped between `62°` (desktop landscape) and `94°` (narrow portrait phones `aspect ≈ 0.46`).
    - **Walk Mode (`wide` — لنز عریض)**: Computes vertical FOV from a target horizontal FOV (`104°`), clamped between `78°` (desktop landscape) and `108°` (narrow portrait phones).
    - **Dollhouse Mode (`نمای ماکت`)**: Widens FOV on portrait screens (`72°` normal / `82°` wide vs `54°`/`68°` landscape) and scales orbit camera distance by `1.18×` on portrait screens (`aspect < 1`).
    - **Title Screen Tour**: Uses portrait-aware distance (`15.2m` on portrait vs `13.5m` on landscape) and Dollhouse FOV curve.
  - Smoothly interpolate `camera.fov` toward `targetFov` inside the render loop using `THREE.MathUtils.damp(camera.fov, targetFov, 10, dt)` and update `camera.updateProjectionMatrix()` on `ResizeObserver` events and lens toggles.
  - Expose a **1-tap Wide Lens Toggle** button in the mobile bottom-right thumb zone (`عریض` / `لنز`), in the desktop top utility bar, and inside the **فضا، نور و متریال** customization drawer.

### 3. Zero-Asset Lightweight Performance, Real Planar Mirrors & Audio
- **Zero external `.glb`, `.png`, `.hdr`, or `.mp3` downloads** so first load on mobile phones is instant with zero 404 errors.
- Construct **all 3D architecture, furniture, and garden props procedurally** using Three.js geometries assembled into multi-part `THREE.Group` models with calibrated PBR materials.
- **Real Reflective Mirrors (`Reflector`)**: Build circular architectural mirrors in the **Lobby** (`لابی ورودی`), **WC Vanity** (`سرویس بهداشتی`), and **En-suite Bathroom** (`حمام اختصاصی`) using `Reflector` (`three/addons/objects/Reflector.js`, `512×512` render targets) paired with beveled brass/chrome frames and backlit warm LED perimeter halos (`mirrorHaloMat`), with an automatic high-metalness `MeshPhysicalMaterial` clearcoat fallback when software WebGL (`SwiftShader`/`llvmpipe`) is detected.
- Use `THREE.InstancedMesh` for repeated elements (stair balusters, timber privacy slats, atrium river pebbles, pergola louvers, exterior cypress trees, and a zero-GC pooled particle ring buffer).
- Generate all textures procedurally on small `256×256` or `512×512` HTML5 `<canvas>` elements (`THREE.CanvasTexture` with `SRGBColorSpace` and max anisotropy): Oak Parquet, Carrara Marble, Terrazzo, mineral plaster walls, Persian medallion rugs, tiles, grass, pool water caustics, and a live-updating ~10 Hz Smart TV screen.
- Synthesize **all sound effects procedurally via Web Audio API**: wood/tile footsteps, hinged/sliding door sounds, switch clicks, water splashes, welcome chime, and a looping lo-fi pentatonic vinyl record player.

### 4. Exact 10m × 10m Architectural Layout, En-suite Flow & Ghost Furniture
Map every zone accurately to the single-story ground floor plan (`WALL_HEIGHT = 3.25m`, **no second floor**):
- **No Collectibles / No Key System**: Pure free-roam architectural exploration and living interaction (no Golden Keys, no key counters, no Victory/Game-Over screen).
- **Ghost Effect on Furniture & Tables**: Interior furniture and tables (sofas, armchairs, coffee tables, dining table/chairs/stools, bed, wardrobe, TV console) render as solid 3D props in the rooms but have **no movement colliders**, letting the player walk smoothly past or over them without snagging. Structural walls, closed doors, decorative staircase, and the swimming pool basin remain solid colliders.
- **No Hallway — En-suite Bathroom Inside Bedroom & Adjacent Doors**:
  1. **Zone ۱ — لابی ورودی (`2.5 m²`, SW corner `x: -5..-3.05, z: 2.95..5.0`)**: Hinged oak front door (`1.06m`), doormat, oak console bench, **real reflective brass mirror**, interactive **صفحه کلید هوشمند ویلا**, and wall-mounted interactive **فیوز کل برق ویلا** (main electrical breaker panel with animated lever & green/red LED).
  2. **Zone ۲ — فضای پله خمیده (`8.0 m²`, West `x: -5..-3.05, z: -1.65..2.95`)**: Non-walkable sculpted straight-to-curved oak staircase (`7` straight + `7` curved treads) with instanced brass balusters and walnut handrail (`TubeGeometry`), plus vertical wood privacy screen (`دید کور`).
  3. **Zone ۳ — نشیمن اصلی (`27 m²`, South-Center `x: -3.05..1.15, z: -0.65..5.0`)**: Persian crimson rug, 2 three-seater sofas + 4 armchairs, walnut coffee table with brass samovar & saffron tea glasses (no backgammon board and no brass standing floor lamp), and interactive **گرامافون وینیل**.
  4. **Zone +۳ — سالن پذیرایی (`20 m²`, South-East `x: 1.15..5.0, z: -0.65..5.0`)**: Timber ceiling beam divider, panoramic floor-to-ceiling South glazing overlooking the **front swimming pool**, teal Persian rug, seating group, marble-and-brass coffee table, overhead brass ring chandelier, and interactive **تلویزیون هوشمند ۶۵ اینچ** cycling 4 animated channels.
  5. **Zone ۴ — آشپزخانه و ناهارخوری (`14.5 m²`, North-East `x: 1.15..5.0, z: -5.0..-0.65`)**: Marble L-counter with interactive **شیر آب آشپزخانه**, **اسپرسوساز باریستا**, **اجاق گاز ۴ شعله** with range hood & stockpot, **یخچال استیل** with a recessed lit interior and properly fixed outward-swinging left-hinged door (`-1.52 rad` around the North-West pivot into the kitchen), peninsula breakfast bar with 3 stools, and dining table + 3 chairs with toggleable **چیدمان میز ناهارخوری**.
  6. **Zone ۵ — نورگیر و حیاط مرکزی (`3.0 m²`, North-Center `x: -0.75..1.15, z: -5.0..-3.20`)**: Glass enclosure bordering Bedroom 7 and Kitchen 4 with interactive **درب شیشه‌ای نورگیر** (sliding), timber skylight louvers, river pebbles, terracotta olive tree, 3 fluttering butterflies, and interactive **آبنمای سنگی نورگیر**.
  7. **Zone ۶ — سرویس بهداشتی میهمان (`3.0 m²`, Center `x: -1.45..1.15, z: -1.85..-0.65`)**: Outer door (`wc_outer_door`) positioned on the WC West wall right beside the Bedroom door (`x = -1.45, z = -1.72..-0.86`, **no hallway**). Tiled vanity anteroom with **real reflective mirror** & interactive **آینه هالو و روشویی**. Replace the inner stall door with a **hanging pleated fabric curtain** on a chrome tension rod (`x = -0.15`) that smoothly slides aside as the player walks through with zero door blocker, leading to both an interactive **توالت فرنگی** and a **توالت ایرانی**.
  8. **Zone ۷ — اتاق خواب مستر (`14.0 m²`, North-West `x: -5.0..-0.75, z: -5.0..-1.85`)**: Expands east directly to the Atrium and Bathroom (no hallway). Its entry door (`bedroom_door`) sits on its South wall (`z = -1.85, x = -2.42..-1.52`) directly adjacent to the WC door. Includes north window, sand rug, queen bed, toggleable **چراغ‌های کنار تخت**, and outward-opening **کمد چوبی بلوط**.
  9. **Zone ۸ — حمام اختصاصی (`2.6 m²`, inside Bedroom 7 at `x: -0.75..1.15, z: -3.20..-1.85`)**: Connected **exclusively to Bedroom 7** via `bathroom_door` (`x = -0.75, z = -3.02..-2.08`), so you enter the Bedroom first to reach the Bathroom. Includes floating vanity, **real reflective backlit mirror**, and interactive **دوش بارانی شیشه‌ای** with water droplet particles.
  10. **Zone ح — حیاط جلویی و استخر (`96 m²`)**: Relocated to the **front (South, `+Z`) of the villa** (`x: -1.6..3.6, z: 6.7..9.9`) on a stone patio terrace directly in front of the Living & Formal Reception panoramic glass wall so the shimmering pool and bobbing beach ball are framed right from inside the living room. Front cypress trees frame the perimeter lawn without obstructing the glass sightline; includes 2 poolside loungers, garden lanterns, and interactive **باربیکیو ذغالی حیاط**.

### 5. Whole-House Lighting Fuse, Dramatic Day-Night Contrast & World-Anchored Interaction
- **Whole-House Fuse (`فیوز کل برق ویلا`) & Day/Night Lighting Contrast**:
  - Wire all 5 interior `PointLight`s, ceiling chandeliers, backlit mirror halos, bedside lamps, Smart TV glow, fridge interior bulb, and exterior path lanterns to a single `houseFuseOn` state controllable via the 3D **جعبه فیوز کل برق** in the Lobby OR inside the **فضا، نور و متریال** drawer.
  - Dynamically scale `scene.environmentIntensity`, `HemisphereLight`, `DirectionalLight` sun/moon angle & intensity, and `toneMappingExposure` across all 4 presets (*صبح*، *طلایی*، *گرگ‌ومیش*، *شب*) and `houseFuseOn` state (e.g., at `شب` with fuse OFF, `environmentIntensity` drops to `0.05` and all lights/emissives turn `0` for genuine moonlit darkness; flipping the fuse ON floods the glass house and front pool terrace with warm architectural tungsten light).
- **World-Anchored Object Interaction Button (Proximity + Facing + Sightline)**:
  - Do **not** render a fixed bottom-center interact prompt on the screen.
  - Activate an interactable in Walk Mode **only** when: (1) player is within reach (`d < item.radius`), (2) camera forward vector is facing/looking toward the object (`dot >= 0.72`), and (3) `hasLineOfSight()` confirms no opaque wall or closed door lies between camera and object.
  - Project each targeted object's top `anchorPos` (`THREE.Vector3`) into viewport coordinates every frame (`translate3d` directly on the button DOM ref at 60fps with viewport margin clamping) so the interact button floats cleanly **at the top of the 3D object**.
- **HUD & Navigation**:
  - For the POV toggle button (`Eye` / `Footprints` Walk ↔ Dollhouse), style the icon in neutral foreground (`#f5f1e8`) without accent coloring.
  - Bottom-left `108×108px` virtual analog joystick + right-side drag-to-look + direct tap raycasting + `44×44px` minimum buttons (`54×54px` jump button).
  - **2D Blueprint Teleport Map** (`نقشه معماری ۱۰×۱۰ متری`) matching the hallway-free Bedroom/En-suite/WC layout and South front pool indicator.
  - Strict HUD rules: no `backdrop-filter` over the WebGL canvas, no static pill capsules, no pulsating dots, and `<= 15%` aggregate sticky height on mobile.

### 6. GitHub Pages Static Export & Workflow
- Configure `next.config.ts` so `STATIC_EXPORT=true` (or `GITHUB_ACTIONS=true`) sets `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`, and applies `basePath` from `PAGES_BASE_PATH` while keeping `output: 'standalone'` for normal server runs.
- Include `.github/workflows/deploy.yml` using `actions/checkout@v4`, `actions/setup-node@v4` (Node 22 without `cache: "npm"`), `actions/cache@v4` for `~/.npm`, `actions/configure-pages@v5`, conditional `[ -f package-lock.json ] && npm ci || npm install --no-audit --no-fund`, `NODE_ENV: production`, `STATIC_EXPORT=true PAGES_BASE_PATH="${{ steps.pages.outputs.base_path }}" npm run build`, `touch out/.nojekyll`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4` so GitHub Pages works immediately when setting **Source: GitHub Actions**.

### 7. Unit Tests & Verification
- Decouple room bounds, spawn clearances, hallway-free Bedroom/En-suite Bathroom access, WC curtain passthrough, ghost furniture passthrough, solid wall/stair/pool colliders, `hasLineOfSight`, `computeResponsiveFov`, `toPersianDigits`, and no-key discovery scoring into pure TypeScript (`lib/villa/floorPlan.ts`) tested with `node:test` (`lib/villa/floorPlan.test.ts`).
