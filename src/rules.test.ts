import assert from 'node:assert/strict';
import {cards,catalog,resources,starters,validDeck} from './cards';
import {newGame,act,canAct,aiTurn,legalActions,scaled,forecast,resolveTurn} from './rules';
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
// Forecast and replay use identical combat rules without mutating the source.
const view=newGame(starters.Crown,starters.Nightfall,()=>0.5);
view.sides[0].board[0]={card:{id:'militia',uid:999,reborn:false},attack:2,hp:3,maxHp:3,ward:false,fresh:false,poison:0,frozen:false};
view.sides[1].board[1]={card:{id:'skeleton',uid:998,reborn:false},attack:4,hp:2,maxHp:2,ward:false,fresh:false,poison:0,frozen:false};
view.sides[1].board[2]={card:{id:'wraith',uid:997,reborn:false},attack:3,hp:2,maxHp:2,ward:false,fresh:false,poison:0,frozen:false};
view.sides[0].board[2]={card:{id:'shield-guard',uid:996,reborn:false},attack:1,hp:5,maxHp:5,ward:false,fresh:false,poison:0,frozen:false};
const original=JSON.stringify(view),prediction=forecast(view);
assert.equal(JSON.stringify(view),original);assert.equal(prediction.heroHP[0],23);assert.equal(prediction.heroHP[1],28);
assert(prediction.attacks.some(a=>a.player===1&&a.lane===2&&a.target==='hero'&&a.amount===3));
const baseline=structuredClone(view);act(baseline,0,{type:'end'});if(baseline.winner===null)aiTurn(baseline);
const frames=resolveTurn(view);assert.deepEqual(frames.at(-1)?.state,baseline);assert.equal(JSON.stringify(view),original);assert(frames.some(f=>f.step.kind==='attack'&&f.step.lane===0));
const danger=structuredClone(view);danger.sides[0].hp=3;assert.equal(forecast(danger).winner,1);
const blocked=structuredClone(view);blocked.sides[0].board[1]={card:{id:'shield-guard',uid:995,reborn:false},attack:0,hp:5,maxHp:5,ward:true,fresh:true,poison:0,frozen:false};assert.equal(forecast(blocked).heroHP[0],27);
console.log('Visible-board forecasts, lethal warnings, and replay parity passed.');


import {parseCard} from './cards';
import {testDuel} from './rules';
{
 const {target,...base}=cards.find(c=>c.type==='spell')!;
 const damage={op:'damage',power:3};
 const freeze={op:'freeze',power:0};
 for(const effects of [[damage,{op:'buff',power:2}],[{op:'script',power:2}],[{...damage,power:-1}],[]])
   assert.throws(()=>parseCard({...base,effects}));
 const draft=parseCard({...base,cost:8,effects:[damage,freeze,{op:'resource',power:2}]});
 assert.equal(draft.target,'enemy');
 const game=testDuel(draft,starters.Nightfall);
 const [me,rival]=game.sides;
 const play={type:'play' as const,uid:me.hand[0].uid,lane:1};
 assert.equal(canAct(game,0,play),false);
 rival.board[1]={card:{id:'militia',uid:99,reborn:false},attack:1,hp:3,maxHp:3,ward:false,fresh:false,poison:0,frozen:false};
 assert.ok(act(game,0,play));
 assert.equal(rival.board[1],null);
 assert.equal(me.pool[draft.resource],2);
 assert.equal(catalog[base.id].effects.length,1);
}
