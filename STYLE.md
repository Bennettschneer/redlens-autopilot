# Redlens reel style (read before every daily run)

Bennett, Dec 18: "I want it exactly more like the Keyframes ad." This replaces the sunny-cartoon look.
Reference frames: kit/reference/ (Keyframes "how does a pile of sand become a chip" reel, and their promo).

**Look (copy the Keyframes ad as closely as possible):**
- Dark, cinematic background (near-black #07080b with soft fog), never sunny cartoon, never neon pink/purple.
- Realistic, glossy 3D objects in macro close-up: PBR/physical materials, studio softbox reflections (env map), warm key light,
  cool rim light, ACES tone mapping, bloom on bright parts, shallow depth of field, slow push-ins and fly-throughs.
- Lots of detail: thousands of instanced small parts (sand grains, rows of chips, piles of objects), match cuts that chain one object into the next.
- Clean white rounded "fact cards" can pop in over the 3D (generic, made up for us: never a real outlet's name, article or logo).
- A small cartoon presenter guy (our own design) pops in at the bottom-right corner reacting/pointing, like their mascot. No real people, no IP.

**Captions (exactly their style):** big text at the top centre, word by word; words already spoken stay in gray, the current word is bold white
with a small pop, key words get a blue text-selection highlight box with the little round handles at the corners.

**Content rules (unchanged):** hook starts "What if...". End: Redlens glass slides onto a phone, the screen tints red, then the real box
(kit/assets/box_front.jpg from photo kit/assets/box_photo.jpg). Only claim "filters blue light" (SGS 28.21% HEV is the only stat).
No health, sleep or eye claims. "Redlens" one word. No real living people, no logos/IP, no scandals. About every other video ties the pitch to night scrolling.

## Daily format (from Dec 23): LEVEL-UP ("same scene, nine keywords later")
Bennett switched the daily series to this format (reference: a "snow globe, 9 keywords later" reel). Example: kit/stories/nightstand-levelup/.
- Pick ONE everyday scene that has a phone in it (nightstand, desk setup, couch, car dash, café table, airplane tray, bathtub ledge, bus seat...). Change the scene every day; don't repeat ones in videos/.
- Script (~65-75 words, Roger voice): "What if you asked AI for <scene>? You get this. Now add nine keywords." then the 9 keywords in order, each its own short beat, then "Same <thing>, nine keywords later," a honest line about the screen, "Keyword ten: Redlens. Screen protector that filters blue light." (Dec 23 Bennett: this end line is better; it overrides any older prompt text that says "Tempered glass that filters blue light") Hook still starts "What if". About every other day the scene is at night (night scrolling), no health/sleep/eye claims.
- The 9 keywords (can swap a couple per scene to keep it fresh, e.g. Glass Transmission, Subsurface Scattering, Volumetric Fog, Motion Blur, Caustics): Bevel + Subdivision, PBR Materials, Reflections, Emissive Lighting, Soft Shadows, Particles, Depth of Field, Bloom, Color Grading.
- Visual: start as a flat gray clay blockout (sharp low-poly geometry, flat hemi light, no bloom/vignette/DOF, screen off), and turn ON exactly one upgrade per keyword: obj() pairs sharp/beveled geometry + clay/real material; refl ramps envMapIntensity/clearcoat; emissive turns on lamp/screen/window and drops the hemi; key.castShadow on at shadows; instanced dust/snow/steam at particles; frame() returns fx {bloom, vignette, dof, focusY, focusR, grade} (engine supports these), and step {label, n, of:9, y:250} for the step title. Captions go at the bottom: CAPY=0.59 CAPSTYLE=kf ./finish.sh. Ending: "10 / 9" Redlens step, glass drops with setGlass, screen tints red, box pops in front (keep it fully in frame and not intersecting other objects).

## Dec 23 update from Bennett (overrides anything above)
- NO presenter / cartoon person popping in. Never draw presenter() again; frame() returns no presenter.
- Level-up reels use as many keywords as possible (20 in kit/stories/twenty-keywords/, the new template): Bevel + Subdivision, PBR Materials, Procedural Textures, Normal Maps, Roughness Maps, Reflections, Glass Transmission, Emissive Lighting, Soft Shadows, Ambient Occlusion, Subsurface Scattering, Volumetric Light, Particles, Caustics, Depth of Field, Chromatic Aberration, Bloom, Lens Flare, Film Grain, Color Grading (engine fx: bloom, vignette, dof, grade, ca, grain, flare{x,y,k}). Add more when they fit a scene (Motion Blur, Anisotropic Highlights, Displacement, Sheen, Iridescence, Volumetric Fog, Rim Light, Global Illumination...).
- Every surface as detailed as possible: procedural color + bump + roughness maps on every object (surface() helper: clay -> flat -> +texture -> +normal -> +roughness tiers), small extra props (cables, legends, pebbles, stems, steam, sticky notes, blinds), contact AO, light shafts, caustics.
- The camera does close-ups that hold on whatever each keyword changes (hold() keyframes), then pulls back.
- Ending line: "Keyword <n+1>: Redlens. Screen protector that filters blue light."
- Dec 24 Bennett: stop opening on a phone scene. Each video needs a genuinely NEW idea/subject (holidays, events, objects people care about), with Redlens only as the payoff at the end (e.g. kit/stories/christmas-tree/: Redlens is the gift under the tree). Perf: avoid transmission materials and shadow-casting alpha instances in big scenes (renders get 4x slower).

## Posting rule (Dec 31 Bennett: "next time can u spread em out")
- Never post a batch at once. Max 1-2 Trial Reels per day, at least ~4 hours apart. If he says "post all" for several videos, post one now and schedule the rest (send_later) spaced out over the following days, and tell him the schedule.

## Sync (Dec 31: Bennett said captions were off from the audio)
- Voices now come with voices/<slug>.align.json (ElevenLabs with-timestamps). Build words.json with `python3 align.py ../voices/<slug>.align.json words.json 1.1` (after atempo 1.1), NOT timing.py. Only fall back to timing.py if the align file is missing.
