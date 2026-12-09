# Vanguard Card Lab
Three independent turn-based card game prototypes against a local heuristic opponent. Browser-first: TypeScript, Vite, Preact, Excalibur. No backend, accounts or paid services required.

## Run
npm install
npm test
npm run build
npm run dev

## Deployment
Render static site: branch master, build npm install && npm test && npm run build, publish dist. A Blueprint is included. Native Tauri 2 packaging is deferred; the game has no native dependencies.

## Controls
Select a mode, tap a card, select a lane when applicable, then Play. Soulbound cards can instead be sacrificed. Kingdom units may move once per turn. End turn resolves the computer opponent and advances the round. Rules and restart are available in every mode. Decks are shuffled fixed lists of 30 cards, three copies of ten designs. This is a balance experiment, not a finished TCG.
