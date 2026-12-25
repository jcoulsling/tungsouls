# Tung Souls

A game that runs in the browser, on a phone or a computer.

- **Main game:** 15 lands. The last one is every Tung you beat, fused into one.
- **Battle arena:** last Tung standing, on a map cut from everybody's lands.
- **Online:** the battle arena for up to 8 players, or the final boss together for up to 4.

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
