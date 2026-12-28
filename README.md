# MKS FC 27 – Playable Match Prototype

A browser-based 3D football prototype with desktop keyboard controls and touch controls for mobile.

## Run locally
1. Install Node.js 20 or newer.
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`
5. Run `npm run dev`
6. Open the local URL Vite prints (normally http://localhost:5173).

## Controls
- Desktop: WASD or arrow keys to move; Shift to sprint; J pass; K shoot; L tackle.
- Mobile: left touch joystick; Tackle, Pass and Shoot buttons.
- Pause and Restart are in the top/bottom controls.

## Current prototype features
- 3D pitch, goals, players and ball.
- Player movement and sprinting.
- Pass and shoot actions with simplified ball momentum.
- Basic teammate positioning and opponent chasing.
- Goal detection and scoreboard.
- Match timer, pause and restart.
- Responsive touch controls.

## Important limitations
This is an early playable prototype, not a finished commercial football game. Player models are simple placeholders; AI, collision handling, animation, goalkeeper behavior, fouls, offsides, substitutions, tactics, Ultimate Team, accounts, cloud saves and multiplayer are not implemented. The ball and goal logic are intentionally simplified. Use original or properly licensed art, audio, player likenesses and team branding before release.

## GitHub Pages
This project uses relative Vite asset paths (`base: './'`). Build with `npm run build`, then publish the `dist` folder using GitHub Actions or another static host.
