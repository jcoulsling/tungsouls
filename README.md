# Tung Souls

A game that runs in the browser, on a phone or a computer.

- **Main game:** one open world of 14 lands around a middle gate. Each land starts at a camp among small enemies; past them is its fortress over a drop, with traps, a sub boss and the boss on the roof. Every Tung you beat comes back fused into one.
- **Wishes:** start with base Tung, earn rubies in the game, roll for Tungs, weapons and charms. No real money.
- **Battle arena:** last Tung standing, on a map cut from everybody's lands.
- **Online:** every Tung unlocked. Open world together or any boss fight together (up to 4), or the battle arena (up to 8).

## Put it on Render

1. On render.com press **New**, then **Blueprint**.
2. Pick this repo and press **Apply**.
3. When it says **Live**, open the link that ends in `.onrender.com`.

New pushes to `main` update the game by themselves.

## Run it at home

`npm install`, then `npm start`, then open http://localhost:3000

## What is in here

- `index.html`: the whole game in one file.
- `server.js`: hands out the page, runs the lobbies and passes messages between players.
- `source/`: the code before it was packed into `index.html`. The models and sounds are only inside `index.html`.

## Credits

Most 3D models are by Polyfork (https://polyfork.dev), CC BY 4.0, some of them changed. Some sound effects are from SFX Brain. Built with three.js.
