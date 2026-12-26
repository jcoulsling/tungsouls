# When the game does not start
The sick-computer screen shows a number in the bottom right corner. The round arrow tries again with the lightest graphics.

| code | meaning | what to do |
|---|---|---|
| 11 | the browser could not read the game's code (very old browser), or it stopped in its first lines | update the browser |
| 12 | the code stopped before the start began | tell us, with the browser's name |
| 21 | no WebGL: graphics acceleration is off, or there is no usable graphics driver | browser settings, turn graphics (hardware) acceleration on, restart the browser |
| 22 | WebGL refused, and the graphics card has given up on this page before | quit the browser completely and open it again. Chrome lifts a block by itself after about two minutes, but after three crashes only a restart helps |
| 23 | the browser only has old WebGL 1 | update browser or graphics driver |
| 24 | the graphics card gave up while starting, in the lightest mode too | restart the browser, update the graphics driver |
| 25 | the graphics came but could not be used | same as 21 |
| 26 | the graphics card gave up again within a minute of starting, in the lightest mode | same as 24 |
| 31 | a file did not download (offline, blocked, server restarting) | wait, press the arrow |
| 32 | a file has the wrong size (cut short, or the page is older than the files) | press the arrow |
| 33 | a file is damaged | press the arrow |
| 41 | pictures | tell us |
| 42 | level | tell us |
| 43 | people | tell us |
| 44 | animals | tell us |
| 45 | light | tell us |
| 46 | first picture | tell us |
| 47 | controls and the rest | tell us |
| 51 | nothing has moved for two minutes while loading (it keeps trying behind the screen, and the screen goes away if it gets there) | wait or press the arrow |

Details go to the browser console as "Lower Level could not start. Code ..".

## A white picture with the buttons on it
That is a lost graphics context: Chrome paints the dead canvas white. Seen by crashing Chrome's graphics process on purpose. After one crash Chrome gives the picture back, after the second Chrome says "Web page caused context loss and was blocked", after the third it refuses WebGL until it is quit. So a start must not crash twice.

## How it holds on
- src/boot.js: a renderer is tried with three power settings, each on a clean canvas, up to five rounds. Steps 0 to 3 make the start lighter each time the card gives up (straight to step 2, no effects, if it gives up early); the step is kept for three days in localStorage `lowerlevel-lite` and travels in the address (`?lite=2`), so browsers without storage work too. `?lite=1..3` can be typed to force a step.
- Downloads: five tries each, a stalled one is dropped after 25 s. A picture that will not decode becomes a grey patch.
- 22, 21: the screen looks every 10 s whether WebGL is back and then starts by itself.
- src/straight.js: browsers that alter canvas pixels get their lightmaps unpacked on the graphics card.
- The failure screen itself is plain old script in src/index.html, so it works when the game's code does not.
- Test: `./mk.sh && node tools/boot_faults.mjs www all` breaks the start in some 50 ways. One name or a comma list also works.
