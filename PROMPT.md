# Copy-Paste Prompt for Building Villa Khane 3D

Copy and paste the prompt below into any AI coding assistant along with the villa floor plan image (`10m x 10m` ground floor plan) to recreate this exact interactive mobile-first 3D Villa Game and GitHub Pages static deployment setup.

---

Build a mobile-first, lightweight, richly detailed **3D Interactive Architectural Villa Exploration Game** using **Next.js (App Router, TypeScript, Tailwind CSS)** and **Three.js** based on the attached **10m × 10m ground floor plan** (`x ∈ [-5, +5]`, `z ∈ [-5, +5]`, where North = `-Z`, South = `+Z`, West = `-X`, East = `+X`).

### 1. Zero-Asset Lightweight Performance Strategy (Mobile-First)
- **Zero external `.glb`, `.png`, `.hdr`, or `.mp3` downloads** so the first load on mobile phones is instant and has zero 404 errors.
- Construct **all 3D architecture, furniture, and garden props procedurally** using Three.js primitive/procedural geometries (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`, `TorusGeometry`, `ConeGeometry`, `LatheGeometry`, `TubeGeometry`) assembled into **3–12 part `THREE.Group` models** with calibrated `MeshStandardMaterial` / `MeshPhysicalMaterial` PBR properties (`roughness` contrast >= 0.25 between adjacent surfaces).
- Use `THREE.InstancedMesh` for repeated elements (stair balusters, timber privacy slats, library books, atrium river pebbles, pergola louvers, exterior cypress trees, and pooled particle effects).
- Generate all textures procedurally on small `256×256` or `512×512` HTML5 `<canvas>` elements (`THREE.CanvasTexture` with `SRGBColorSpace` on albedo maps and `anisotropy` set to max capability):
  - Switchable floor textures: Oak Parquet planks, Carrara Marble tiles, Terrazzo chips.
  - Micro-bump mineral plaster for interior walls.
  - Geometric Persian medallion rugs (crimson, teal, and sand palettes).
  - Kitchen subway/square tiles, bathroom tiles, lawn grass, and pool water caustics.
  - Live-updating `CanvasTexture` for the 65" Smart TV screen (~10 FPS redraw).
- Generate a studio environment map via `RoomEnvironment` + `PMREMGenerator` so brass, chrome, and glass render with realistic reflections.
- Include a software-WebGL (`SwiftShader`/`llvmpipe`) guard reading `WEBGL_debug_renderer_info` that caps pixel ratio to `1`, disables expensive shadow maps/antialiasing, and paces frames via `fenceSync` `afterDraw()` without altering scene content.
- Synthesize **all sound effects procedurally via Web Audio API**: wood/tile footsteps, hinged/sliding door sounds, light switch clicks, water faucet/fountain/shower noise-filtered splashes, dice clatter, golden key chimes, victory fanfare, and a looping lo-fi pentatonic vinyl record player.

### 2. Exact 10m × 10m Architectural Layout & Room Details
Map every zone accurately to the attached floor plan (`WALL_HEIGHT = 3.25m`, `MEZZANINE_Y = 2.85m`):
1. **Zone 1 — Entrance Lobby (`2.5 m²`, SW corner `x: -5..-3.1, z: 2.8..5.0`)**:
   - Hinged oak front entrance door (`x = -4.53, z = 4.95`) with brass handles.
   - Woven doormat, oak entry console bench, ceramic key tray, circular brass mirror, and an interactive **Smart Villa Keypad** that plays a welcome chime and flashes amber/emerald.
2. **Zone 2 — Curved Duplex Staircase (`8.0 m²`, West side `x: -5..-2.15, z: -1.6..2.8`)**:
   - 8 straight lower oak treads rising North (`z = 2.65 -> 0.20`), followed by 8 radial curved oak treads pivoting 90° clockwise around `(-2.95, 0.20)` toward the East.
   - Instanced brass balusters and a smooth sweeping walnut handrail (`TubeGeometry` over `CatmullRomCurve3`).
   - Instanced vertical **Decorative Timber Screen (`دید کور`)** separating the curved stair landing from the living hall (`x = -2.38, z = -1.6..-0.65`).
   - **Fully walkable stairs**: implement `getFloorHeightAt(x, z, currentY)` so walking up the curved stairs smoothly elevates the player onto the **Upper Mezzanine Gallery Loft (`M`, `y = 2.85m`)** with glass-and-walnut safety railings, lounge armchair, bookshelf filled with instanced books, and an interactive **Brass Observatory Telescope**.
3. **Zone 3 — Main Living Hall (`27 m²`, South-Center `x: -3.1..1.15, z: -0.65..5.0`)**:
   - Exact furniture cluster from the plan: two 3-seater sofas facing each other (`x = -2.6` and `x = 0.0`), two north armchairs (`z = 0.55`), and two south armchairs (`z = 3.65`) around a crimson Persian rug and walnut coffee table.
   - Coffee table props: brass samovar teapot with saffron tea glasses, plus an interactive **Backgammon (`تخته نرد`) Board with bouncing dice** that roll random 1–6 numbers with clatter audio.
   - Interactive **Vinyl Record Turntable Console** (`x = -2.75, z = 4.35`) with spinning LP disc, moving tonearm, and lo-fi chord playback.
   - Toggleable **Brass Arc Floor Lamp** and framed geometric wall art.
4. **Zone +3 — Formal Reception Salon (`20 m²`, South-East `x: 1.15..5.0, z: -0.65..5.0`)**:
   - Ceiling timber beam divider, panoramic floor-to-ceiling South glazing with dark steel mullions, teal Persian rug, one 3-seater sofa (`x = 1.52`), four armchairs, marble-and-brass coffee table, and overhead brass ring chandelier.
   - East media wall (`x = 4.68, z = 2.1`) with walnut credenza, soundbar, and interactive **65" Smart TV** cycling 4 animated channels (*Standby*, *Hearth Fireplace*, *Night Sky Cosmos*, *Retro Arcade Pong*).
5. **Zone 4 — Chef Kitchen & Peninsula Dining (`14.5 m²`, North-East `x: 1.15..5.0, z: -5.0..-0.65`)**:
   - North L-counter with marble top & tiled backsplash: interactive **Double Sink & Faucet** (running water stream + splash particles), interactive **Espresso Machine** (brew burst + steam), and interactive **4-Burner Gas Stove** (ignites blue flame rings + rising steam from stockpot beneath stainless range hood).
   - East pantry counter with interactive **Stainless Refrigerator** whose hinged door swings open smoothly to reveal lit interior shelves, milk, juice, and fruit.
   - **Peninsula Breakfast Bar** with 3 teal bar stools on the kitchen side + attached **Dining Table** with 3 chairs on the south side and a toggleable **Porcelain Dinnerware & Goblet Feast**.
6. **Zone 5 — Skylight Atrium Courtyard (`3.0 m²`, North-Center `x: -0.75..1.15, z: -5.0..-3.20`)**:
   - Glass curtain walls + wide interactive **Sliding Glass Door** (`x = -0.75, z = -4.05`, `1.08m` clear), open timber pergola louver skylight overhead.
   - Instanced river pebbles, multi-branch terracotta **Olive Tree**, 3 animated fluttering **Butterflies**, and an interactive **3-Tier Stone Water Fountain** with splash particles.
7. **Zone 6 — Guest Powder Room & WC (`3.0 m²`, Center `x: -1.45..1.15, z: -1.85..-0.65`)**:
   - Outer hinged door (`0.86m` clear) off the wide `1.30m` central hallway into a tiled vanity anteroom with interactive **Backlit Halo Mirror & Vessel Sink**.
   - Inner hinged stall door into WC containing **both a Western Pedestal Toilet (interactive lid + flush) AND a traditional Persian Squat Toilet**.
8. **Zone 7 — Guest Bedroom (`11.0 m²`, North-West `x: -5.0..-2.05, z: -5.0..-1.85`)**:
   - Wide unobstructed hinged oak door (`x = -3.02..-2.08`, `0.90m` leaf) opening straight off the `1.63m` wide Living-to-Corridor throat with zero blocking screens or furniture.
   - North garden window, sand Persian rug, tufted queen bed tucked West with headboard, throw blanket & pillows, two nightstands with toggleable **Bedside Reading Lamps**, and an interactive **2-Door Oak Wardrobe** clear of the doorway.
9. **Zone 8 — Full Bathroom (`2.6 m²`, Center-North `x: -0.75..1.15, z: -3.20..-1.85`)**:
   - Wide hinged door (`0.90m` leaf), floating vanity with backlit mirror, and a **Glass-Enclosed Rain Shower** with chrome showerhead that toggles falling water droplet particles.
10. **Exterior Courtyard Garden & Pool Patio**:
    - Extended lawn (`140×140m`) fading smoothly into horizon fog, stone entry path, south-east tiled pool deck with **animated Swimming Pool** & bobbing beach ball, two poolside loungers, interactive **Charcoal BBQ Grill** (glowing embers + smoke), garden path lanterns, and 16 multi-tiered instanced cypress trees framing the horizon.

### 3. Game Loop, Controls & Mobile-First HUD
- **State Machine** (`document.body.dataset.state` = `'title' | 'playing' | 'paused' | 'gameover'`):
  - **Title Screen**: Live 3D orbital flyover around the single-story villa + bespoke architectural `<svg>` crest + **"Enter Villa"** (`data-start="true"`). Supports `?autostart=1` and `Enter`/`Space` to start.
  - **10 Collectible Golden Keys** (`1` in each of the 9 ground-floor plan zones + `1` by the garden pool) with floating spin animation, proximity auto-pickup, particle bursts, and a **Victory Celebration Modal** when all 10 are found.
  - **8 Interactive Villa Secrets** tracked in a checklist inside the Atmosphere drawer.
- **Mobile Touch Ergonomics**:
  - Bottom-left **Virtual Analog Joystick** (`108×108px` thumb zone) + right-side **Drag-to-Look** + **Direct Tap-to-Interact** raycasting on any 3D object + centered **Interact** CTA above bottom controls + **Jump** & **Audio** buttons (`>= 44×44px` hitboxes).
  - Desktop support: `WASD`/Arrow keys, mouse drag-to-look, `E` to interact, `Space` to jump, `Esc`/`P` to pause.
  - **Camera Toggle**: Switch seamlessly between **First-Person Walk Mode** and **Dollhouse 3D Orbit Mode** (which automatically hides the roof for an architectural cutaway view).
  - **Interactive 2D Blueprint Teleport Map**: Visual 10×10m single-floor plan overlay showing visited rooms, uncollected key indicators, and 1-tap room teleportation.
  - **Atmosphere & Finishes Drawer**: Live-switch **Sun/Time** (*Morning*, *Golden*, *Twilight*, *Night*), **Floor Finish** (*Oak Parquet*, *Carrara Marble*, *Terrazzo*), **Wall Tone** (*Limestone*, *Sage*, *Slate*), and **Roof Cutaway** (*Auto*, *Full*, *Cutaway*).
  - Strict HUD rules: no `backdrop-filter` over the WebGL canvas, no static pill badges, no pulsating dots, and keep >= 85% of the viewport clear.

### 4. GitHub Pages Static Export & Workflow
- Configure `next.config.ts` so `STATIC_EXPORT=true` (or `GITHUB_ACTIONS=true`) sets `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`, and applies `basePath` from `PAGES_BASE_PATH` while keeping `output: 'standalone'` for normal server runs.
- Include `.github/workflows/deploy.yml` using `actions/checkout@v4`, `actions/setup-node@v4` (Node 22 without `cache: "npm"` so repositories without `package-lock.json` never fail), `actions/cache@v4` for `~/.npm`, `actions/configure-pages@v5`, conditional `[ -f package-lock.json ] && npm ci || npm install --no-audit --no-fund`, `STATIC_EXPORT=true PAGES_BASE_PATH="${{ steps.pages.outputs.base_path }}" npm run build`, `touch out/.nojekyll`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4` so enabling GitHub Pages requires only selecting **Source: GitHub Actions**.

### 5. Unit Tests & Verification
- Decouple room bounds, spawn clearance checks, single-story floor elevation, non-walkable staircase collider, AABB collision + door toggling, unobstructed bedroom-door walkability, and discovery scoring into pure TypeScript (`lib/villa/floorPlan.ts`) with `node:test` unit tests (`lib/villa/floorPlan.test.ts`).
