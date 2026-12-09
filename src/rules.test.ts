import assert from 'node:assert/strict';
import {cards,catalog,resources,starters,validDeck} from './cards';
import {newGame,act,canAct,aiTurn,legalActions,scaled} from './rules';
assert.equal(cards.length,75);assert.equal(new Set(cards.map(c=>c.id)).size,75);for(const r of resources)assert.equal(cards.filter(c=>c.resource===r).length,15);
for(const ids of Object.values(starters))assert(validDeck(ids));assert(!validDeck(Array(24).fill(cards[0].id)));
const g=newGame();assert.equal(g.sides[0].hand.length,4);assert.equal(g.sides[0].board.length,5);assert.equal(g.sides[0].ap,1);assert(!canAct(g,1,{type:'end'}));
const s=g.sides[0],inst=s.hand[0];assert(act(g,0,{type:'discard',uid:inst.uid}));assert.equal(s.grave[0].uid,inst.uid);assert.equal(s.ap,0);assert(!act(g,0,{type:'draw'}));act(g,0,{type:'end'});aiTurn(g);assert.equal(g.turn,0);assert.equal(s.hand.length,4);
s.xp=3;assert(act(g,0,{type:'level'}));assert.equal(s.level,2);assert.equal(s.ap,0);
assert.equal(scaled(cards[0],3).attack,cards[0].attack+2);
for(let k=0;k<90;k++){const decks=Object.values(starters);const m=newGame(decks[k%3],decks[(k+1)%3]);for(let t=0;t<75&&m.winner===null;t++){const p=m.turn;for(const a of legalActions(m,p))assert(canAct(m,p,a));aiTurn(m,p);for(const side of m.sides){assert(side.hand.length<=6);assert(side.board.length===5);assert(side.ap>=0);assert(Object.values(side.pool).every(v=>v>=0));const all=[...side.deck,...side.hand,...side.grave,...side.board.filter(x=>x!==null).map(x=>x!.card)];assert.equal(all.length,24);assert.equal(new Set(all.map(x=>x.uid)).size,24);for(const i of all)assert(catalog[i.id])}}assert.notEqual(m.winner,null)}
console.log('75 cards, deck constraints, action rules and 90 simulated duels passed.');