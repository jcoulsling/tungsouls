# Lighting log
## How it works
- tools/bake.py: headless Chrome builds the level and dumps triangles + lightmap charts; Embree traces every lamp on its own (24 direct samples along the tube, 224 gather rays, 4 bounces) plus an AO layer and a 33x25x3 probe grid (flux + direction per lamp). Embree rather than Cycles: the gather rays are shared by all 23 lamps. About 90 s.
- src/lighting.js mixes the 8-bit layers into one HDR lightmap whenever a lamp changes >2% (flicker, death, power, dawn). The probe grid is mixed on the CPU each frame into one 3D texture: lights actors, cars, props, haze, dust, and answers lightAt().
- Real lights: torch (shadow + cookie), "aux" (one roaming shadow lamp: dawn > car alarm > shadow of the actors under the strongest tube), bounce lamp on the lit floor, one effect lamp.
- src/post.js: planar reflection, HDR scene, AO, volumetrics, combine, bloom, film. src/fx.js: dust, drips, rings, sparks.
- An unbaked map still runs: rough probe light worked out from MAP at load, with a console warning.
- mats.js scans were albedo .05-.11; lighting.js lifts the slab to about .2-.3 (MATS[n].color).
- The shutter model had a solid panel across the opening; openDoorway() removes those faces at load.
## Critiques and changes
Lead: beam a smoke puff -> phase function had the wrong sign, near haze cut. Mud mid-ground -> bake, albedo lift. Grain -> cut. Red flood -> emergency gain down. Exit black -> panel removed, dawn fog, shaft. Black zones -> occluded cool ambient. Power-on invisible -> 4 of 5 dead tubes now strike. Edge fringe -> chromatic aberration cut and clamped.
Animation r1: stroller lost in fog, flat back, lens white-out, dark kids, grain on fingers -> near fog ramp, wrap rim, near-field fade, bounce lamp near floor, grain masked near actors.
Animation r2: back too dark, halo, flat monster in chase, red clip, sparkle -> rim from lit floor, depth-weighted upsample, bounce x.28 on him, warm saturation held, roughness from normal variance.
Animation r3: black outline -> isolated by turning AO off (still there) then fog off (gone): it was the fog upsample at MSAA edges; now resolved over 4 sub-pixel depths. Cream front -> torch x.42 on him, x.07 at the shins.
Pushed back: 3:1 on her back only near a tube.
Own finds: ambient stayed at its start value until a lamp changed (stale mixer input), fixed.
Animation r4: ragged arm edge against bright haze -> not a missing average: low-res sample centres fell on full-res pixel corners, so passes disagreed on depth. All passes now share one biased lookup (dT in post.js) and the resolve reads 3x3. Checked at tiers 0, 1, 2. Their fixes in: scalp/arms/mask grey-brown and blotched, shirt grime, denim normals halved, stroller torch 9.5 deg.
Lead, final pass: exposure adapts harder in bright spots (here*.5); tube air-glow fades when the camera itself is under the lamp (post.js, length(m)).

# Part 2 (SFU map)
- Bake: `MAPN=sfu python3 tools/bake.py` (about 3 min, --fast about 1) into assets/lm_sfu. Lamps that never meet share one of 7 channels plus an owner map, so GPU cost no longer grows with the number of lamps. v1's format still loads.
- All colours and levels: PALETTES at the top of src/lighting.js. `toe` sinks weak light to black, `alive` picks how many lamps work (spread out, one over the start), `revive` how many the breakers add.
- Outdoors: lamps, lobby, bus and shelter are baked like the rest; night sky, rain, wet road in lighting.js / fx.js. Lobby lamp behind the glass casts real shadows on the landing.
- Glass: cracks follow s.glass, 'glass' event throws 190 shards that land on the real steps. Pen lamp: 'kennel' drops and swings it, 'kennelend' kills it.
Bugs found: instanced meshes (ivy, firs, shards) were lit as if at the world origin; probes beside a lamp read far too hot; lone hot pixels now clamped to their neighbours; the bounce lamp made a white streak on wet floor.
Lead / owner: more orange -> sodium palette. Violet outdoors -> no red in sky or ambient. Much darker -> 8 lamps, black level, near-zero ambient, white torch as main light. Torch wedge -> the pram's own torch ignores the pram's shadow. Torch ring -> softened within 6 m.
Animation: hoods blown orange -> strong probe light compressed on actors; pink pig held against amber; embers drawn as points that survive distance; no fill in the pen.

# Rooms round (lobby, lift, dark room, study)
- lampDefs -> roomLamps(): everything is placed from MAP.lift / MAP.dark / MAP.study. Levels in PALETTES.sfu.level. White tint = `white`, used only by lobby, cars, dark room; vending went amber, the sick lamps went yellow-green so white means the lobby.
- Garage: `alive` 8 (lobby counted), `stretches` 3 = dead zones of 30 m across are chosen before the living lamps are. `revive` 0: power no longer touches the garage.
- Dark room: uDk/uDkOn, any pixel, fog or torch light inside the box is black until power. Its AO layer is baked 0. Two tubes hung there by hangLamps().
- Lift: cab lamps are baked twice (doors shut / what opening them adds); role 'cab' gives the car a real shadow lamp. s.lift.st 'ride' or s.intro < .8 = flicker and light bars in the door crack.
- Study: one amber strip, role 'night' = nearest street lamp shining in through the glass with shadows, role 'lobby' = from outside. From the steps the lamp is raised (studyOut) and he is darkened (uSil) so he stays a silhouette.
- For maps with MAP.study: no exit lamp, no dawn box, no opened shutter.
- tools/rooms_view.mjs renders any of these states without the game rules.
Bugs found: reflections multiplied orange by orange and went red (now neutral shape x local light); the sensor dot was inside the lintel; the door pane kept its milky colour.
Big one: base and animals have different bays, so the bake signature never matched in base and it silently ran on the rough fallback light. Wheel stops are out of the atlas and bays out of the signature: one bake now serves both games (base prints a harmless "cars or props moved" note about the pen fence). Cold light skips the black level (toe) so the white rooms stay even.
Garage and everything west of it are two groups (half_in / half_out), only one is drawn.
