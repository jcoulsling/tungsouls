# GARAGE (working title) : shared contract
Browser horror game, three.js (r-latest, WebGL2), one self-contained HTML. Player: a MOTHER pushing a TWIN STROLLER with two small kids, trapped at night in an underground parking garage. A monster hunts them. Solve things, get out. Mood reference: late-90s/2000s fog-and-rust survival horror, with modern AAA light. Original design only: no logos, names, characters or creatures from any existing game.

## Owner's rules (from her past projects, verbatim spirit)
- NEVER model your own thing if an existing model can be adapted. Real models, real photo textures. Only plain architecture (slab, wall, post) may be boxes.
- "The lighting isn't good enough and the textures aren't detailed" and "the UI looks like AI sloppy" are complaints she has made before. Do not earn them again.
- Movement must obey physics and weight. No sliding feet, no floating, no clipping, nothing hovering.
- She plays on a PHONE and on desktop. Quality tiers: 0 low phone, 1 good phone, 2 desktop. Tier 1 must hold ~30 fps on a recent phone.
- Children are never shown hurt, grabbed or attacked. When the monster catches you the picture cuts to black.

## Units / axes
Metres, Y up, floor y=0. Yaw 0 faces -Z. forward(yaw) = (-sin yaw, 0, -cos yaw). dt seconds.

## Files and OWNERS (only edit your own; ask the owner by message for anything else)
- src/map.js      lead. Data only: size, walls, columns, bays, cars, props, light fixtures, zones. She will send her own map later, so NOTHING may hard-code positions: read them from MAP.
- src/mats.js, src/level.js, src/game.js, src/ai.js, src/input.js, src/audio.js, src/ui.*, build.mjs   lead
- src/lighting.js, src/post.js, src/fx.js, tools/bake*.py, assets/lm/*   LIGHTING agent
- src/actors.js, tools/actors*.{mjs,py,html}, assets/mdl/act_*.glb          ANIMATION agent
- notes/lighting.md, notes/animation.md  each agent's running log: decisions, critiques received, what changed

## Assets at runtime
build.mjs embeds every file in assets/{mdl,tx,lm,snd}; `import {buf,tex,glb} from './assets.js'`:
buf('mdl/x.glb') -> ArrayBuffer, tex('tx/name.jpg',{srgb,repeat}) -> THREE.Texture, await glb('mdl/x.glb') -> GLTF.
Total HTML budget 30 MB: lead 7, actors 8, lighting 5, sound 4.

## Actors API (src/actors.js)
export async function makeActors(scene) -> { mother, stroller, monster }
mother.root; mother.update(dt,s)   s={pos:V3,yaw,speed(m/s, signed),turn(rad/s),gait:'stand'|'walk'|'run'|'crouch',pushing:bool,light:bool,aim:V3|null,fear:0..1,act:null|'reach'|'comfort'}
   When pushing, both hands are IK'd to stroller.gripL / gripR (Object3Ds). When light is on and not pushing she holds the torch; when pushing it is clipped to the stroller handle.
   mother.torch: Object3D whose -Z is the beam direction (lighting parents the spot light to it, game swaps to stroller.torch while pushing).
   mother.onStep(cb(foot,'walk'|'run'))  footfall events for sound.
stroller.root; stroller.update(dt,s) s={pos,yaw,vel(m/s signed),yawRate,lean,bump:0..1,kidsFear:0..1,kidsLook:V3|null}; wheels roll by distance, front casters swivel, chassis squashes on bumps.
   stroller.root origin = floor under the centre of its wheelbase; footprint about 0.95 wide x 0.95 long. The handle is toward +Z (behind), mother stands ~1.0 m behind origin.
monster.root; monster.update(dt,s) s={pos,yaw,speed,mode:'idle'|'wander'|'search'|'stalk'|'chase'|'catch',look:V3|null,twitch:0..1}; monster.onStep(cb)
Speeds: walk pushing 1.25, run pushing 2.7, walk alone 1.5, run alone 3.4, crouch .7; monster wander .8, search 1.3, chase 3.05. Foot speed must match these.

## Lighting API (src/lighting.js)
export function makeLighting({renderer,scene,camera,MAP,level,actors,quality}) -> L
L.update(dt,s)  s={t,torchOn,torchFrom:Object3D,power:0..1 (0 = emergency only, 1 = breakers back on),dread:0..1 (monster proximity),monsterPos:V3,playerPos:V3,alarmCar:id|null,exitOpen:0..1,flash:0..1}
L.render(dt)    draws the frame including all post
L.resize(w,h,dpr); L.setQuality(q)
L.lightAt(pos) -> 0..1  how lit a point is (AI uses it: standing in light makes you easier to see). Cheap.
L.event(name,pos) one-shots: 'surge','trip','spark'

## Level API (src/level.js)
export async function makeLevel(scene) -> { root, meshes:{floor,ceiling,walls,columns,...}, fixtures:[{id,pos,rot,len,zone,state:'on'|'flicker'|'dead'|'emergency',tube:Mesh,housing}], cars:[{id,root,pos,yaw,lamps}], shutter, elevator, breaker, exitSigns, solids:[{x0,z0,x1,z1,h}], update(dt,s) }

## Test harness
node build.mjs -> game.html. `game.html?shot` never starts the loop: window.G.ready, then G.set({player:[x,z,yaw],stroller:[x,z,yaw],monster:[x,z,yaw,mode],cam:[px,py,pz,tx,ty,tz]|null,torch,power,pushing,t}), G.step(dt), G.draw(). tools/shot.mjs drives it. Machine: 2 CPU cores, NO GPU, software GL, so frames are slow (seconds). Render few, small (960x540) and only what you will look at. Keep OUT=<own>.html builds so you do not overwrite each other.
Chrome: /usr/bin/google-chrome. Blender 5.3 is available as `import bpy` in python3 (Cycles CPU works). No web except npm, pip, raw.githubusercontent.com and polyfork.dev/cdn.
LOOK at every render with the Read tool and critique it like an art director before calling anything done.

# PART 2 (after v1 shipped). v1 is frozen: lower-level.html and keep/ are never touched.
Two new builds from one codebase, chosen by env vars in build.mjs:
- MAPN=sfu            real map: West Mall Centre parkade, SFU Burnaby, Level P1 Yellow, traced from the owner's photo -> src/map_sfu.js replaces ./map.js at build time; lightmaps come from assets/lm_sfu instead of assets/lm
- GAME=base|animals   base = v1 rules on the new map. animals = the test version below. In code: the global constant GAME_MODE ('base' | 'animals')
Outputs: lower-level-sfu.html (base) and lower-level-animals.html.

## The animals version (owner's idea, her words tidied)
A little bug-like creature (the BITER) runs around biting animals. A bitten animal turns creepy and chases you. You can attack the biter. You keep tapping the FAST button to run faster. Two pigs start in one kennel, one goes into the other kennel so they are apart, one gets bitten, breaks through and eats the other pig. The surgeon monster is not in this version. Mother, stroller, kids, torch, escape route stay as they were.
Tone: scary, never gory. The eating is played by shadow, sound, posture and a dying lamp: no blood, no wounds, no body parts. The eaten pig is simply gone afterwards. Children never harmed.

## Beasts API (src/beasts_view.js, ANIMATION agent; assets/mdl/bst_*.glb embedded only in animals builds)
export async function makeBeasts(scene) -> { make(kind) }   kind: 'pig' | 'husky' | 'xolo' | 'biter'
beast.root, beast.reset(), beast.onStep(cb), beast.face() -> {p,d} (like the monster), beast.size {len,h,w}
beast.update(dt, { pos, yaw, speed, infect:0..1, look:V3|null, mode })
  animals mode: 'idle'|'wander'|'afraid'|'turning'|'search'|'stalk'|'chase'|'eat'|'stun'|'catch'|'penned'
  biter mode:   'scuttle'|'lurk'|'latch'|'hurt'|'dead'|'flee'     latch: clinging to an animal's flank and biting
Yaw convention as before (yaw 0 faces -Z).
Real speeds: pig wander .5, chase 3.0; dogs wander 1.0, chase 3.45; biter scuttle 2.4, flee 3.6.
mother.update gets act:'swing' (hits with the torch, contact at .18 s, total .5 s) with aim = target; works while pushing (one hand off the bar) and alone.

## Change of plan from the owner (both SFU builds, not v1): FIRST PERSON, ORANGE, THE STAIRS
FIRST PERSON: camera sits at the mother's eyes (constant FP = true in SFU builds; third person stays as an option). Her real body stays: arms, hands on the bar, legs when looking down. 
ORANGE: the owner wants the lighting more orange. Think old high-pressure sodium parkade: deep amber pools, black between.
THE STAIRS (finale, continuous with the gate; u = metres west of the gate along the exit axis, MAP.exit + MAP.stairs):
 u 0..13 ramp rising to y=2.4 | 13..17 level glazed vestibule | u=17 glass door, no accessible-door button, opens outward, shuts and LOCKS behind you | 17..19.6 landing | 19.6..23.8 fourteen steps down to y=0 | 23.8..36 sidewalk, street lamps, wet night, a bus shelter glow. Outdoors.
 Sequence: door locks -> kids come out: OLDER one waits at the top by the rail, YOUNGER on her left hip, stroller hauled down in her right hand, step by step -> younger into the stroller at the bottom -> she runs back up -> the monster is hitting the glass, it cracks, he comes THROUGH it -> grab the older one -> down -> strapped in -> run.
 sim exposes: sim.stage = null|'door'|'top'|'carry'|'foot'|'up'|'carry2'|'foot2'|'run', sim.height(x,z) = floor height, sim.glass 0..1 (crack), >1 broken, sim.kids = {older:{at:'seat'|'top'|'arm'}, younger:{at:'seat'|'hip'}}
 The kids are never hurt or grabbed.
Actors additions (ANIMATION): all update() calls may now carry pos.y != 0 (ramp, stairs: feet must land on real steps, use s.ground(x,z) -> y when given). mother.setFirstPerson(bool) hides head/hair from her own camera without holes, mother.eye(outV3) gives a steady eye point. makeActors also returns kids:{older,younger}, each {root, update(dt,{pos,yaw,pose:'stand'|'hip'|'arm',fear,look}), visible}; stroller.setKids({older:bool,younger:bool}) shows/hides the seated ones. stroller.update accepts pitch (rad) and carried:bool (folded back on its rear wheels, held by one hand, bumping down steps). mother act 'haul' = left arm holds a child on her hip, right hand holds the stroller frame; act 'hip' = child on one arm, other hand free.
Level (LEAD): level.stairs = {door:{root,leaf,glass}, ...}, meshes named st_*.
Glass break (LIGHTING fx): L.event('glass',pos) = shards burst outward with real falling, tinkling pieces that catch light; crack pattern driven by s.glass 0..1.

## Finale as built (LEAD)
src/stairs.js -> level.stairs {door:{root,leaf,glass}, sideglass, lamps:[{root,pos}], bus:{root,doors,pos}, shelter, solids, set(open01, broken)}. Everything is in the plain viewer: `DEV=1 MAPN=sfu GAME=animals ENTRY=src/dev/plain.js OUT=plain.html node build.mjs`.
u positions: rail posts etc in the file. Lit bus waits at the curb (north of the steps) and is the goal: front door at level.stairs.bus.pos. Real place reference: West Mall / Strand entrance: banded concrete, ribbon windows, ivy banks, wide steps, cheek walls.
Carry: the stroller goes FIRST, down ahead of her, tipped back on its rear wheels; she stands 1.0 m behind it holding the handle one-handed (right), younger on left hip. stroller.update gets pitch = slope angle, carried:true. Pos y = sim.height() (smooth), real treads = sim.ground().
sim.wob 0..1 = losing balance while carrying (tilt stroller and her; 1 = slip, one hard bump).
New modes for monster.update AND infected beast.update: 'pound' = standing at the closed glass door, hitting it (event `L.event`/sim 'pound' at each hit, M.hit 1 -> 0 decays from each blow); 'burst' = 1.1 s coming through it. Then 'chase'.
sim.task {k:'unload'|'strapY'|'lift'|'strapO', t:0..1} drives short hand actions; mother gets act = that name.

tools/seq.mjs plays real moments and photographs them, e.g. `node tools/seq.mjs sfu.html /tmp/x 900x506 'H.top()' 'H.use();H.run(80)' 'H.run(400,{y:1,until:()=>G.sim.stage=="foot"})'` (H.top = locked out on the landing, H.go = fresh start, H.run(frames,{x,y,run,until,each}), H.look(yaw,pitch), H.use()).


## Owner's decision, Dec 25 (overrides earlier text)
THIRD PERSON IS THE DEFAULT VIEW. First person is optional (pause button, T key, ?view=1). Tune light, exposure and framing for third person first, then check first person.

## New opening and new ways out (owner, Dec 25 night)
Intro: lift car comes down (cutscene inside), doors open on the small lobby. On its LEFT (south) the dark room: sensor doors, bins, a road door at the far end. Going in while it is dark = jump scare, black cut. On its RIGHT (north) the parking garage.
Lift works from the start: up = study room (MAP.study, y=2.4, u 7.6..17) = the ONLY way to the glass door and stairs. The old gate never opens; the ramp and tunnel are gone.
Lights: lobby + both lift cars = cold WHITE/BLUE. Everything else indoors amber or nothing. Dark room: no light at all until sim.power, then harsh white-blue tubes stutter on. Study room: one weak amber pool, rest dark, night light through the glass. Two or three stretches of the garage with no working lamp at all.
level: lifts.{down,up}.{root,cab,glow,pos,set(k)}, sensor[0|1].{n:'in'|'out',z,k,dot,set(k)}, caches[], meshes st_study, st_studyceil, st_studyfloor, dk_back, dk_night. MAP.dark, MAP.lift, MAP.study.
sim: lift {at:'down'|'up', st:'idle'|'open'|'ride', k 0..1 doors, t}, upstairs bool, intro 0..1 or null, darkT, power (= dark room lit).
