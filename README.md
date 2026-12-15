# Vanguard — Duel
A browser-first tactical card battler inspired by small-deck, lane-based duels. 75 original card designs, 24-card decks, six-card hand limit, five lanes, local AI and deck builder.

npm install
npm test
npm run build
npm run dev

Vite + TypeScript + Preact + Excalibur. Render static hosting, no account or backend. Tauri packaging deferred.

## v0.3: resource-only turns
No AP cap. Play any number of affordable cards. Gather +2 (one chosen resource), discard for +2, extra draw and normal recovery each have independent once-per-turn limits. Each card instance can return from the graveyard only once per turn, including via spells. XP is earned per completed turn; level up at 3/8 XP. Existing scaling, hand cap and deck constraints remain.

## v0.4: combat readability
Forecasts use the real resolver on a clone, assuming no new rival plays. They show projected HP, visible-board attacks and lethal threats, not hidden enemy cards. Turn resolution plays recorded snapshots with a fast/skip option. Card affordability, legal targets, unit details, health bars, and battle history are visible during play.


## Card Lab
Open Card Lab from Home and load any template. One draft autosaves locally.
Test duel replaces one opening Crown card and tops up its resource.
Return via Lab to iterate. A draft never changes the saved deck.

src/cards.json defines the catalog. Creature traits use the existing combat
rules. Spells run effects in order, for example
`[{"op":"heroDamage","power":3},{"op":"draw","power":1}]`.
See targets in src/cards.ts for supported operations. Steps share one target.
Move, recover, sacrifice and destroy must come last. Missing targets are skipped.
Positive powers scale by level except draw, resource and sacrifice.
Descriptions are manual. New operation types require rules and AI code.
