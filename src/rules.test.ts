import assert from 'node:assert/strict';
import {cards,catalog,resources,starters,validDeck} from './cards';
import {newGame,act,canAct,aiTurn,legalActions,scaled} from './rules';
assert.equal(cards.length,75);assert.equal(new Set(cards.map(c=>c.id)).size,75);for(const r of resources)assert.equal(cards.filter(c=>c.resource===r).length,15);
for(const ids of Object.values(starters))assert(validDeck(ids));assert(!validDeck(Array(24).fill(cards[0].id)));
const g=newGame();assert.equal(g.sides[0].hand.length,4);assert.equal(g.sides[0].board.length,5);assert.equal(g.sides[0].gathered,false);assert(!canAct(g,1,{type:'end'}));
const s=g.sides[0],inst=s.hand[0];assert(act(g,0,{type:'discard',uid:inst.uid}));assert.equal(s.grave[0].uid,inst.uid);assert(s.discarded);assert(!act(g,0,{type:'discard',uid:s.hand[0].uid}));assert(act(g,0,{type:'draw'}));assert(!act(g,0,{type:'draw'}));assert(act(g,0,{type:'gather',resource:s.affinities[0]}));assert(!act(g,0,{type:'gather',resource:s.affinities[1]}));assert.equal(s.xp,0);act(g,0,{type:'end'});aiTurn(g);if(g.winner===null){assert.equal(g.turn,0);assert.equal(s.xp,1);assert(!s.extraDrawn&&!s.gathered&&!s.discarded);}
s.xp=3;assert(act(g,0,{type:'level'}));assert.equal(s.level,2);assert(!act(g,0,{type:'level'}));
assert.equal(scaled(cards[0],3).attack,cards[0].attack+2);
// War Tax can immediately fund another card, without an action gate.
const combo=newGame(starters.Crown,starters.Nightfall,()=>0.5);
const cs=combo.sides[0];const allCards=[...cs.hand,...cs.deck];
const tax=allCards.find(i=>i.id==='war-tax')!,guard=allCards.find(i=>i.id==='shield-guard')!;
cs.hand=[tax,guard];cs.deck=allCards.filter(i=>i.uid!==tax.uid&&i.uid!==guard.uid);
cs.pool.Gold=1;
assert(act(combo,0,{type:'play',uid:tax.uid}));assert.equal(cs.pool.Gold,3);
assert(act(combo,0,{type:'play',uid:guard.uid,lane:2}));assert.equal(cs.pool.Gold,0);assert.equal(cs.board[2]?.card.uid,guard.uid);
assert.equal(cs.xp,0);
// Resource generation and recovery cannot loop within one turn.
assert(act(combo,0,{type:'gather',resource:'Gold'}));assert(!act(combo,0,{type:'gather',resource:'Light'}));
assert(act(combo,0,{type:'recover',uid:tax.uid}));assert(act(combo,0,{type:'play',uid:tax.uid}));
assert(!canAct(combo,0,{type:'recover',uid:tax.uid}));
const second=cs.deck.find(i=>i.id==='second-dawn')!;
cs.deck=cs.deck.filter(i=>i.uid!==second.uid);cs.hand.push(second);cs.pool.Light=10;
assert(!canAct(combo,0,{type:'play',uid:second.uid,graveUid:tax.uid}));

for(let k=0;k<90;k++){const decks=Object.values(starters);const m=newGame(decks[k%3],decks[(k+1)%3]);for(let t=0;t<75&&m.winner===null;t++){const p=m.turn;for(const a of legalActions(m,p))assert(canAct(m,p,a));aiTurn(m,p);for(const side of m.sides){assert(side.hand.length<=6);assert(side.board.length===5);assert.equal(new Set(side.recoveredUids).size,side.recoveredUids.length);assert(Object.values(side.pool).every(v=>v>=0));const all=[...side.deck,...side.hand,...side.grave,...side.board.filter(x=>x!==null).map(x=>x!.card)];assert.equal(all.length,24);assert.equal(new Set(all.map(x=>x.uid)).size,24);for(const i of all)assert(catalog[i.id])}}assert.notEqual(m.winner,null)}
console.log('75 cards, deck constraints, unlimited card chains, recovery guards and 90 simulated duels passed.');