export type Mode = 'soul'|'kingdom'|'pact';
export type Card = {name:string; cost:number; text:string; kind:'hit'|'guard'|'heal'|'draw'|'unit'|'blast'|'cleanse'|'curse'|'rally'; value:number; soul?:number; corruption?:number; hp?:number};
export type Unit = {name:string; atk:number; hp:number};
export type Side = {hp:number; energy:number; shield:number; corruption:number; score:number; banished:number; fatigue:number; deck:Card[]; hand:Card[]; board:(Unit|null)[]; moved:boolean};
export type Game = {mode:Mode; round:number; sides:[Side,Side]; log:string[]; winner:0|1|'draw'|null};
const c=(name:string,cost:number,kind:Card['kind'],value:number,text:string,extra:Partial<Card>={}):Card=>({name,cost,kind,value,text,...extra});
export const modes={
 soul:{name:'Soulbound',tag:'Sacrifice is your economy',description:'Burn cards forever to gain energy. Every powerful play costs future options.',goal:'Reduce the enemy to 0 health.',rules:'Start with 1 energy. Gain 1 and draw 2 each turn after the opening turn. Sacrifice any card for its soul value; energy carries over. Blocking expires at your next turn. Empty decks inflict increasing fatigue damage.'},
 kingdom:{name:'Kingdoms at War',tag:'Three fronts. One crown.',description:'Deploy troops, shift formations, and fight for control of three lanes.',goal:'Reach 7 victory points, or lead on points after round 15.',rules:'Energy refills to 3–6 as rounds advance. Draw 2 per turn. Each lane holds one unit per side. Move one unit to an adjacent empty lane per turn. After both players act, opposing units deal simultaneous damage; uncontested surviving units score 1 point. Shieldbearers give adjacent allies +1 damage.'},
 pact:{name:'The Hollow Pact',tag:'Power has a price',description:'Invoke forbidden magic, summon horrors, and manage your corruption.',goal:'Defeat your opponent or cause them to reach 10 corruption.',rules:'Energy refills to 3–6. Draw 2 per turn. At 3 corruption, direct damage spells gain +1 damage; at 6 they gain +2 instead and you lose 2 health at the start of each later turn. At 10 corruption you immediately lose. Summons attack at the end of your turn, hitting opposing summons first.'}
} satisfies Record<Mode,{name:string;tag:string;description:string;goal:string;rules:string}>;
export const pools:Record<Mode,Card[]>={
 soul:[
 c('Soul Reaver',3,'hit',6,'Deal 6 damage.',{soul:2}),
 c('Ember Bolt',1,'hit',3,'Deal 3 damage.',{soul:1}),
 c('Blood Aegis',2,'guard',6,'Gain 6 block.',{soul:2}),
 c('Quietus',4,'hit',9,'Deal 9 damage.',{soul:3}),
 c('Renewal',2,'heal',5,'Restore 5 health.',{soul:2}),
 c('Soul Sight',1,'draw',2,'Draw 2 cards.',{soul:1}),
 c('Grave Lance',2,'hit',5,'Deal 5 damage.',{soul:2}),
 c('Wisp',0,'guard',2,'Gain 2 block.',{soul:1}),
 c('Starfall',5,'hit',12,'Deal 12 damage.',{soul:3}),
 c('Last Light',3,'heal',8,'Restore 8 health.',{soul:2})],
 kingdom:[
 c('Militia',1,'unit',2,'2 attack / 3 health.',{hp:3}),
 c('Shieldbearer',2,'unit',1,'1 attack / 6 health. Adjacent allies gain +1 damage.',{hp:6}),
 c('Longbow',2,'unit',4,'4 attack / 2 health.',{hp:2}),
 c('Royal Knight',3,'unit',5,'5 attack / 5 health.',{hp:5}),
 c('Siege Ram',4,'unit',7,'7 attack / 4 health.',{hp:4}),
 c('Field Medic',1,'heal',3,'Restore 3 health to a friendly unit.'),
 c('Volley',2,'blast',3,'Deal 3 damage to a targeted enemy unit.'),
 c('War Banner',2,'rally',1,'All friendly units permanently gain 1 attack.'),
 c('Vanguard',2,'unit',3,'3 attack / 4 health.',{hp:4}),
 c('Reinforcements',1,'draw',2,'Draw 2 cards.')],
 pact:[
 c('Forbidden Flame',2,'hit',5,'Deal 5 damage. +2 corruption.',{corruption:2}),
 c('Void Ritual',3,'hit',8,'Deal 8 damage. +3 corruption.',{corruption:3}),
 c('Purification',2,'cleanse',3,'Remove 3 corruption.'),
 c('Ash Ward',1,'guard',4,'Gain 4 block.'),
 c('Blood Offering',1,'draw',2,'Draw 2 cards. +1 corruption.',{corruption:1}),
 c('Hollow Servant',2,'unit',3,'Summon 3/4. +1 corruption.',{hp:4,corruption:1}),
 c('Abyssal Horror',4,'unit',6,'Summon 6/6. +3 corruption.',{hp:6,corruption:3}),
 c('Whispered Curse',2,'curse',2,'Enemy gains 2 corruption. +1 corruption.',{corruption:1}),
 c('Sanctuary',2,'heal',5,'Restore 5 health.'),
 c('Soul Sever',2,'blast',4,'Deal 4 damage to enemy summon. +1 corruption.',{corruption:1})]
};
function shuffle<T>(a:T[],random:()=>number):T[]{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const label=(p:number)=>p===0?'You':'Rival';
function note(g:Game,s:string){g.log=[s,...g.log].slice(0,30)}
function check(g:Game){
 if(g.winner!==null)return;
 const lost=g.sides.map(s=>s.hp<=0||(g.mode==='pact'&&s.corruption>=10));
 if(lost[0]||lost[1])g.winner=lost[0]&&lost[1]?'draw':lost[0]?1:0;
}
function damage(s:Side,n:number){const absorbed=Math.min(n,s.shield);s.shield-=absorbed;s.hp=Math.max(0,s.hp-n+absorbed)}
function draw(g:Game,p:0|1,n:number){
 const s=g.sides[p];for(let i=0;i<n&&g.winner===null;i++){if(s.deck.length){if(s.hand.length<9)s.hand.push(s.deck.pop()!);else {s.deck.pop();note(g,label(p)+' discarded an overflow card.')}}else{s.fatigue++;if(g.mode!=='kingdom'){s.hp-=s.fatigue;note(g,label(p)+' took '+s.fatigue+' fatigue damage.');check(g)}}}
}
export function newGame(mode:Mode,random=Math.random):Game{
 const make=():Side=>({hp:24,energy:mode==='soul'?1:3,shield:0,corruption:0,score:0,banished:0,fatigue:0,deck:shuffle([...pools[mode],...pools[mode],...pools[mode]],random),hand:[],board:[null,null,null],moved:false});
 const g:Game={mode,round:1,sides:[make(),make()],log:['Round 1 — your turn.'],winner:null};draw(g,0,5);draw(g,1,5);return g;
}
export function canPlay(g:Game,p:0|1,index:number,lane:number):boolean{
 const s=g.sides[p],e=g.sides[p===0?1:0],card=s.hand[index];if(g.winner!==null||!card||s.energy<card.cost||lane<0||lane>2)return false;
 if(card.kind==='unit')return !s.board[lane];
 if(card.kind==='blast')return !!e.board[lane];
 if(card.kind==='heal'&&g.mode==='kingdom')return !!s.board[lane];
 if(card.kind==='rally')return s.board.some(Boolean);
 return true;
}
export function play(g:Game,p:0|1,index:number,lane=1):boolean{
 if(!canPlay(g,p,index,lane))return false;
 const s=g.sides[p],e=g.sides[p===0?1:0],card=s.hand.splice(index,1)[0];s.energy-=card.cost;
 s.corruption+=card.corruption??0;note(g,label(p)+' played '+card.name+'.');check(g);if(g.winner!==null)return true;
 const boost=g.mode==='pact'?(s.corruption>=6?2:s.corruption>=3?1:0):0;
 switch(card.kind){
 case 'hit':damage(e,card.value+boost);break;
 case 'guard':s.shield+=card.value;break;
 case 'heal':if(g.mode==='kingdom')s.board[lane]!.hp+=card.value;else s.hp=Math.min(24,s.hp+card.value);break;
 case 'draw':draw(g,p,card.value);break;
 case 'unit':s.board[lane]={name:card.name,atk:card.value,hp:card.hp!};break;
 case 'blast':e.board[lane]!.hp-=card.value;if(e.board[lane]!.hp<=0)e.board[lane]=null;break;
 case 'cleanse':s.corruption=Math.max(0,s.corruption-card.value);break;
 case 'curse':e.corruption+=card.value;break;
 case 'rally':s.board.forEach(u=>{if(u)u.atk+=card.value});break;
 }check(g);return true;
}
export function sacrifice(g:Game,p:0|1,index:number):boolean{
 const s=g.sides[p],card=s.hand[index];if(g.mode!=='soul'||g.winner!==null||!card)return false;
 s.hand.splice(index,1);s.energy+=card.soul??1;s.banished++;note(g,label(p)+' sacrificed '+card.name+' for '+(card.soul??1)+' energy.');return true;
}
export function move(g:Game,p:0|1,from:number,to:number):boolean{
 const s=g.sides[p];if(g.mode!=='kingdom'||g.winner!==null||s.moved||from<0||to<0||from>2||to>2||Math.abs(from-to)!==1||!s.board[from]||s.board[to])return false;
 s.board[to]=s.board[from];s.board[from]=null;s.moved=true;note(g,label(p)+' shifted to '+['left','center','right'][to]+'.');return true;
}
function start(g:Game,p:0|1){
 const s=g.sides[p];s.shield=0;s.moved=false;s.energy=g.mode==='soul'?s.energy+1:Math.min(6,g.round+2);
 if(g.mode==='pact'&&s.corruption>=6){s.hp-=2;note(g,label(p)+' suffered corruption backlash.');check(g)}
 if(g.winner===null)draw(g,p,2);
}
function attack(g:Game,p:0|1){
 if(g.mode!=='pact'||g.winner!==null)return;
 const s=g.sides[p],e=g.sides[p===0?1:0];
 for(let l=0;l<3;l++){const u=s.board[l];if(!u)continue;const target=e.board[l];if(target){target.hp-=u.atk;if(target.hp<=0)e.board[l]=null}else damage(e,u.atk);note(g,label(p)+' '+u.name+' attacked for '+u.atk+'.');check(g);if(g.winner!==null)return}
}
function resolveKingdom(g:Game){
 const [a,b]=g.sides;
 const atk=(s:Side,i:number)=>(s.board[i]?.atk??0)+[-1,1].filter(d=>s.board[i+d]?.name==='Shieldbearer').length;
 const aa=a.board.map((_,i)=>atk(a,i)),bb=b.board.map((_,i)=>atk(b,i));
 for(let i=0;i<3;i++){if(a.board[i]&&b.board[i]){a.board[i]!.hp-=bb[i];b.board[i]!.hp-=aa[i];if(a.board[i]!.hp<=0)a.board[i]=null;if(b.board[i]!.hp<=0)b.board[i]=null}}
 let x=0,y=0;for(let i=0;i<3;i++){if(a.board[i]&&!b.board[i])x++;if(b.board[i]&&!a.board[i])y++}a.score+=x;b.score+=y;note(g,'Battle resolved: you +'+x+' VP, rival +'+y+' VP.');
 if(a.score>=7||b.score>=7||g.round>=15)g.winner=a.score===b.score?'draw':a.score>b.score?0:1;
}
function ai(g:Game){
 const s=g.sides[1],e=g.sides[0];
 for(let step=0;step<12&&g.winner===null;step++){
 let best:{i:number;l:number;v:number}|null=null;
 s.hand.forEach((card,i)=>{for(let l=0;l<3;l++){if(!canPlay(g,1,i,l)||s.corruption+(card.corruption??0)>=10)continue;
 let v=card.value;
 if(card.kind==='hit')v=card.value+(card.value>=e.hp+e.shield?30:0);
 if(card.kind==='guard')v=s.shield>=4?-2:card.value*.7;
 if(card.kind==='heal')v=g.mode==='kingdom'?Math.min(card.value,Math.max(0,6-s.board[l]!.hp)):Math.min(24-s.hp,card.value);
 if(card.kind==='unit')v=card.value+(card.hp??0)*.6+(e.board[l]?g.mode==='kingdom'?1:-2:3)+(g.mode==='kingdom'&&l===1?1:0);
 if(card.kind==='cleanse')v=s.corruption>=6?12:s.corruption>=3?5:0;
 if(card.kind==='curse')v=e.corruption+card.value>=10?40:3;
 if(card.kind==='blast')v=card.value+(e.board[l]!.hp<=card.value?5:0);
 if(card.kind==='rally')v=s.board.filter(Boolean).length*2;
 if(card.kind==='draw')v=s.hand.length<5&&s.deck.length>=2?4:0;
 v-=(card.corruption??0)*(s.corruption>=5?1.8:.4);v-=card.cost*.15;
 if(v>0&&(!best||v>best.v))best={i,l,v};
 }});
 const choice=best as {i:number;l:number;v:number}|null;
 if(choice){play(g,1,choice.i,choice.l);continue}
 if(g.mode==='soul'&&s.hand.length>=2&&s.hand.some(c=>c.cost>s.energy)){let i=s.hand.findIndex(c=>c.cost>=4);if(i<0)i=s.hand.length-1;sacrifice(g,1,i);continue}break;
 }
 if(g.mode==='kingdom'&&!s.moved){for(let i=0;i<3;i++){if(!s.board[i]||!e.board[i])continue;const to=[i-1,i+1].find(j=>j>=0&&j<3&&!s.board[j]&&!e.board[j]);if(to!==undefined){move(g,1,i,to);break}}}
}
export function endTurn(g:Game){
 if(g.winner!==null)return;attack(g,0);if(g.winner!==null)return;
 if(g.round>1)start(g,1);if(g.winner!==null)return;ai(g);attack(g,1);if(g.winner!==null)return;
 if(g.mode==='kingdom')resolveKingdom(g);if(g.winner!==null)return;
 g.round++;start(g,0);if(g.winner===null)note(g,'Round '+g.round+' — your turn.');
}
