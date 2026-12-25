# Animation log

## Sources and licences
- Mother Female_Adult_14, surgeon Medical_Male_05, kids Female_Child_01 / Male_Child_01, all motion capture: Microsoft Rocketbox, MIT.
- Stroller: Polyfork "pet-stroller" (frame, forks, wheels, pod twice) + "baby-pram" (mattress -> seat pads and backs), CC BY 4.0. Torch: cut from Polyfork "kid-with-a-flashlight", CC BY 4.0.
- Stroller fabric scan: Khronos glTF sample "SheenChair" (CC0 part). Metal, rust, concrete scans: Poly Haven, CC0.
- Nothing was modelled from scratch. Torch clamp on the handle is one of the stroller's own hinge brackets.

## Pipeline
1. `python3 tools/actors_tex.py` 1024 maps, roughness from specular, monster grime, shirts muted.
2. `node tools/actors_build.mjs [mother girl boy monster clips]` FBX -> act_*.glb + act_clips.bin. Thighs re-parented to pelvis, clavicles to Spine2 (head and spine layers no longer drag limbs). Body proportions baked by re-binding, no runtime scale.
3. `python3 tools/actors_stroller.py` widens the pet stroller by splitting it, opens the pod into two seats.
4. `ENTRY=tools/actors_test.js OUT=actors.html node build.mjs` then `node tools/actors_test.mjs actors.html script.js`.

## How it moves
Clip blend by true ground speed (measured from planted feet on the actual rig), phase locked at L/R strikes. Feet captured before procedural layers, heel and ball world anchors, offset released in swing, small correcting steps when standing or turning in place. Then pelvis/spine layers, two-bone IK, fingers.
Monster: body yaw lags, head leads; upper body is sampled and held 35-300 ms then snaps; right leg drags on purpose.

## Bugs found by looking
- Knees bent backwards in crouch: pole was read after the pelvis dropped. Now read from the untouched clip.
- Hands never oriented when blend < 1: slerpQuaternions alias. Fixed; also fixed grab/let-go.
- Chase read as a jogger with a hand on the hip, catch read as a dab. Arms re-posed, trunk pitched further.

## Critiques with lighting
Round 1 from lighting: no albedo under .08/.06, wet patches for rim, daylight between arms and torso, torch pivot at the lens, name 'torchbody', give head heights. -> all done (stroller cloth raised from .02 to about .08, frame lighter than cloth, arms hang 10-25 cm out).
Round 1 to lighting: stroller vanishes in near fog at the play camera; mother's back flat; torch near field white-out; kids too dark; keep the stalk silhouette; no grain on dark actor pixels.
Round 2 to lighting: back went black, outline halo, monster evenly lit in chase, red clipping, hood sparkle. Fixed by them; they pushed back that 3:1 on her back only belongs near a tube (accepted).
Round 3 to lighting: outline (their half-res fog upsample, fixed), torch exposure on him (now x.42 chest, x.07 shins).
Round 2/3 from lighting: scalp and arms too bright and plastic -> darker, blotched, wet roughness patches; orange in the mask -> grey-brown; shirt grime; denim normals halved; stroller torch pitch 6 -> 9.5 deg; keep the stalk silhouette untouched. All done.
- Hair cards dropped: they printed dark slots on the solid hair cap from behind.
- Foot slide meter first reported 180 cm drifts: half was stale meter state, half real scuffing in swing. Added 1.4 cm swing clearance and delayed offset release.

## Measured (real sole vertices, 60 fps, max drift while planted)
push 1.25 turning .24 cm | push run 2.7 turning .73 | walk 1.5 .96 | run 3.4 .77 | crouch .7 .82 | backwards .70 | push run at 30 fps .99
monster wander 1.4, chase .4, search .5 at the 95th percentile (lame right foot drags up to 6.7 on purpose). Hand to grip 0.000 cm in every pushing gait.
CPU for all actors about .5 ms per frame here. 5.8 MB.
Round 4 to lighting: ragged arm edge against haze after their fog resolve; fixed by them in post.js.
Final monster albedo (linear, mean): arm .12/.09/.06, cap .09, mask .08, apron .07/.05/.03.

## Known weak spots
Kids keep the faces of older children on toddler bodies. Apron swings with the thigh as a stiff sheet, no cloth sim. Mother's chest stays fairly upright in the pushing run. Starts and stops are blended, the f_walk_start/stop clips are in the bank but unused. Not tested on a phone. Catch camera is up to game.js (monster.face()).

# Part 2
## Sources
Pigs and dogs: Microsoft Rocketbox Pig_Pink_01, Dog_GermanShepard_01 ('husky'), Dog_Beagle_01 ('xolo'), MIT, photo hides. They replaced the flat Polyfork animals. Biter: Polyfork garden-orb-weaver (CC BY 4.0) re-proportioned into a tick; skin = leather scan (Khronos SheenWoodLeatherSofa, CC BY 4.0 / CC0) + Poly Haven rust relief (CC0).
Pipeline: `node tools/actors_beasts_build.mjs geo && python3 tools/actors_beasts_tex.py && node tools/actors_beasts_build.mjs glb`.
Rocketbox animals ship without clips: gaits are footfall-driven (walk, trot, gallop phase tables), every hoof is a world-space plant. Veins are a shortest-path tree over the real skin from the bite to 260 points, more on the face.
## First person
Head hidden by a per-vertex mask (shadow kept), chest hidden only while the eye sits back at the bar. eye(out,pitch) carries the eyes forward when she looks down. Arms subdivided, 2048 maps. Thumb angles solved numerically to close under the bar.
## Finale
Real treads through s.ground; haul, hip, unload, strap, lift, strap; pound, burst; free kids.
## Bugs found by looking
Bone order in the glb is not my order (hooves read the tail's weights). Free kid mirrored to her right side (clone kept a half turn). Red speckle on dark hide: JPEG noise in the eye mask, thresholded. Swing while pushing showed the open sleeve: eye comes forward for the blow.
## Measured
Mother unchanged (max .96 cm). Walk/turn: pig 2.5 cm max, dogs 1.2 to 2.0. Chase median: pig .2, dogs .05 cm; 95th percentile pig 5.2 (hoof tips grazing in swing), dogs .3 to .6. Biter claws median 0, p95 .7 scuttle, 2.9 flee. .13 ms CPU per beast.
## Critiques with lighting, part 2
Round 1 to lighting: patch late materials, keep rose hide rose under sodium, eyes visible at 15 m, hoods and hands blown orange at play view, no fill in the pen.
## Third person pass (default view)
Checked in real play with tools/seq.mjs: unload, haul, strapY, run up, lift, carry2, strapO, pound, burst, kennel scene, chase, swing.
Changed: infected pig keeps its barrel and a bigger head, legs 25 to 30% longer (was 50 to 60, read as a horse on stilts); ears laid back; hide 26% darker; eyes larger and brighter; jaw works in the gallop. Biter now lies on the flank in 'latch'. Mother steps in when a task starts out of arm's reach. Older child's legs straighten as she is set down. Swing reaches lower. Torch arm lower and further right in first person. Sleeve no longer shows an open end while carrying.
Cost: herd of 5 + biter .94 ms, mother + stroller + kids .34 ms per frame (dev build, this machine's CPU, not a phone).
Weak: strapO started from a step above gives one deep lunge as she closes the gap; eating pig is lit too brightly by the torch to be a shape.

# Pig head on the surgeon (GAME=base on the sfu map)
act_monster_head.glb: head and neck cut from the Rocketbox pig (MIT), 2048 infected hide re-packed into a 1536 atlas, neck re-shaped to a tube that leaves the gown collar along the collar's own axis. His own head, cap and mask are cut. `BN=2048 PRE=hi_ ONLY=pig python3 tools/actors_beasts_tex.py && node tools/actors_beasts_build.mjs head`.
Bug found by looking: mode 'behind' was unknown to monster.update, weights summed to zero, NaN, invisible monster at the glass and after. Unknown modes now map to wander or stalk.
# Two-player poses
open, feed, drink, pick, put (s.actK, s.kid), sing (loop), hip + pushing. Stroller: setMood, setOpen, lip(i), mouth(i). Lean is solved until the shoulders are within .50 m of the target. Snack and bottle: Polyfork cookie and wash-bottle-set (CC BY 4.0), tools/actors_props.py. Hoods fold with two morph targets.
Measured: prop centre to mouth 3 cm (cookie edge at the lips), bottle spout at the lips; one-hand grip 0.00 cm; seated to carried child swap: pelvis up to 2 cm, head up to 5 cm, turn 4 degrees. All actors .5 ms per frame in feed.
Fixed on the way: in 'unload' the younger child dropped back into the seat for the second half, and turned the wrong way on the way to her hip.
