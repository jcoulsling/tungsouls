# Our games

Several browser games on one Render site. The front page lists them, and each one lives at its own address, like `/tung-souls/`.

## Adding a game

1. `git pull` first.
2. Make a folder `games/<short-name>/` (lowercase, hyphens).
3. Put the game in it as `index.html`, plus any other files it needs. Use relative paths (`sound.mp3`, not `/sound.mp3`), because the game is not at the top of the site.
4. Add `game.json`: `{ "title": "My Game", "blurb": "One line.", "order": 2 }`
5. Optional: `icon.png` (square, 180px or bigger) for the front page.
6. Give the game a way back: a link to `/` on its title screen. From an iPhone or iPad home screen there is no back button.
7. Commit and push to `main`. Do not edit other games' folders.

Nothing else needs changing: `server.js` finds the folder by itself.

Notes: all games share one address, so prefix anything saved in the browser with the game's name. `/ws` belongs to Tung Souls online play; `/pest-ws` belongs to Pest Control (`online/pest-control.cjs`, loaded by the start line in `package.json`). Another online game needs its own server code, and can be added the same way.

## Tung Souls

- **Main game:** one open world of 14 lands around a middle gate. Each land starts at a camp among small enemies; past them is its fortress over a drop, with traps, a sub boss and the boss on the roof. Every Tung you beat comes back fused into one.
- **Wishes:** start with base Tung, earn rubies in the game, roll for Tungs, weapons and charms. No real money.
- **Battle arena:** last Tung standing, on a map cut from everybody's lands.
- **Online:** every Tung unlocked. Open world together or any boss fight together (up to 4), or the battle arena (up to 8).

## Put it on Render

1. On render.com press **New**, then **Blueprint**.
2. Pick this repo and press **Apply**.
3. When it says **Live**, open the link that ends in `.onrender.com`.

New pushes to `main` update the site by themselves.

## Run it at home

`npm install`, then `npm start`, then open http://localhost:3000

## What is in here

- `games/`: one folder per game.
- `server.js`: serves the front page and the games, and runs the Tung Souls lobbies.
- `source/`: the Tung Souls code before it was packed into `games/tung-souls/index.html`. The models and sounds are only inside that file.

## Tung Souls credits

Most 3D models are by Polyfork (https://polyfork.dev), CC BY 4.0, some of them changed. Some sound effects are from SFX Brain. Built with three.js.

## Pest Control

Robot appliances guard a backyard against pests, in five waves. Both sides set up at the same time without seeing each other, and each picks one new kind between waves (18 appliances, 20 pests). Two players online, two on one phone, or alone against the computer. The speed slider online runs the match at the average of both players' settings.

The code before packing is in `source/pest-control/`: the rules and all the numbers are in `src/sim.js`, and `bal.mjs` plays hundreds of matches to check the balance. Models by Polyfork (https://polyfork.dev), CC BY 4.0, some of them changed. The stapler, blender and iron were made for this game. Sounds from SFX Brain.

## Lower Level

A mother gets two kids in a stroller out of a dark parkade. Alone, or two players online: one plays the mother, the other plays both kids. After the parkade they run across campus to the bus stop. The code before you play is 1917. `index.html` is the mother's old self, `animals.html` is the animals. Online play is in `online/lower-level.cjs`, on `/lower-ws`. The code before packing is in `source/lower-level/`; the models, sounds and textures are only inside the `.bin` files.

Credits: people, animals and motion by Microsoft Rocketbox (MIT). Props, bus, stroller and biter by Polyfork (https://polyfork.dev), CC BY 4.0, changed. Cone and seat fabric: Khronos sample assets (CC BY 4.0, CC0). Surfaces: Poly Haven (CC0). Sounds: CC0 recordings from ESC-50 and SFX Brain. Built with three.js.
