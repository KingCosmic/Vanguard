import {catalog,resources,validDeck,starters,maxHand} from './cards';
import type {Resource,Card} from './cards';
export type Player=0|1;
export type Instance={id:string;uid:number;reborn:boolean};
export type Unit={card:Instance;attack:number;hp:number;maxHp:number;ward:boolean;fresh:boolean;poison:number;frozen:boolean};
export type Side={hp:number;level:number;xp:number;gathered:boolean;extraDrawn:boolean;discarded:boolean;recovered:boolean;recoveredUids:number[];pool:Record<Resource,number>;affinities:Resource[];deck:Instance[];hand:Instance[];grave:Instance[];board:(Unit|null)[];fatigue:number};
export type Game={sides:[Side,Side];turn:Player;round:number;winner:Player|'draw'|null;log:string[]};
export type Action={type:'play';uid:number;lane?:number;to?:number;graveUid?:number}|{type:'gather';resource:Resource}|{type:'discard';uid:number}|{type:'recover';uid:number}|{type:'draw'}|{type:'level'}|{type:'end'};
export type CombatStep={kind:'attack'|'utility'|'card'|'turn';title:string;player:Player;lane?:number;target?:'hero'|'unit';amount?:number};
export type Trace=(state:Game,step:CombatStep)=>void;
const foe=(p:Player):Player=>p===0?1:0;
const name=(p:Player)=>p===0?'You':'Rival';
export function log(g:Game,t:string){g.log=[t,...g.log].slice(0,60)}
function shuffle<T>(a:T[],random:()=>number){for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function check(g:Game){if(g.winner!==null)return;const [a,b]=g.sides;if(a.hp<=0||b.hp<=0)g.winner=a.hp<=0&&b.hp<=0?'draw':a.hp<=0?1:0}
function heal(s:Side,n:number){s.hp=Math.min(30,s.hp+n)}
function hurtHero(g:Game,p:Player,n:number){const s=g.sides[p],d=Math.min(Math.max(0,s.hp),n);s.hp=Math.max(0,s.hp-n);return d}
export function effectPower({op,power}:Card['effects'][number],level:number){
 return power+(power>0&&!['draw','resource','sacrifice'].includes(op)?level-1:0)
}
export function scaled(c:Card,level:number){return {cost:c.cost+(level-1),attack:c.attack+(c.attack>0?level-1:0),hp:c.hp+2*(level-1),power:c.effects.length?effectPower(c.effects[0],level):0}}

export function nextLevelXP(s:Side){return s.level===1?3:s.level===2?8:Infinity}
function draw(g:Game,p:Player,n:number,fatigue=false){const s=g.sides[p];for(let i=0;i<n&&s.hand.length<maxHand;i++){const c=s.deck.pop();if(c)s.hand.push(c);else {if(fatigue){s.fatigue++;hurtHero(g,p,s.fatigue);log(g,name(p)+' took '+s.fatigue+' fatigue damage.')}break}}check(g)}
function destroy(g:Game,p:Player,l:number){const s=g.sides[p],u=s.board[l];if(!u)return;s.board[l]=null;const c=catalog[u.card.id];log(g,c.name+' fell.');
 if(c.trait==='rebirth'&&!u.card.reborn&&s.hand.length<maxHand){u.card.reborn=true;s.hand.push(u.card)}else s.grave.push(u.card);
 if(c.trait==='scavenge')s.pool[c.resource]+=2;
 if(c.trait==='deathburst'){if(g.sides[foe(p)].board[l])hurtUnit(g,foe(p),l,2);else hurtHero(g,foe(p),2)}
}
function hurtUnit(g:Game,p:Player,l:number,n:number){const u=g.sides[p].board[l];if(!u||n<=0)return 0;if(u.ward){u.ward=false;return 0}const d=catalog[u.card.id].trait==='armor'?Math.max(1,n-1):n;const dealt=Math.min(u.hp,d);u.hp-=d;if(u.hp<=0)destroy(g,p,l);return dealt}
function start(g:Game,p:Player,opening=false){const s=g.sides[p];g.turn=p;s.gathered=false;s.extraDrawn=false;s.discarded=false;s.recovered=false;s.recoveredUids=[];for(const r of s.affinities)s.pool[r]+=1;if(!opening)draw(g,p,1,true);if(g.winner!==null)return;
 for(let l=0;l<5;l++){const u=s.board[l];if(u?.poison){const n=u.poison;u.poison=0;hurtUnit(g,p,l,n);check(g);if(g.winner!==null)return}}log(g,name(p)+' — round '+g.round+'.')}
export function newGame(ids:string[]=starters.Crown,enemy:string[]=starters.Nightfall,random=Math.random):Game{
 if(!validDeck(ids)||!validDeck(enemy))throw Error('Invalid deck');let uid=0;
 const side=(list:string[]):Side=>({hp:30,level:1,xp:0,gathered:false,extraDrawn:false,discarded:false,recovered:false,recoveredUids:[],pool:Object.fromEntries(resources.map(r=>[r,0])) as Record<Resource,number>,affinities:resources.filter(r=>list.some(id=>catalog[id].resource===r)),deck:shuffle(list.map(id=>({id,uid:++uid,reborn:false})),random),hand:[],grave:[],board:Array(5).fill(null),fatigue:0});
 const g:Game={sides:[side(ids),side(enemy)],round:1,turn:0,winner:null,log:[]};draw(g,0,4);draw(g,1,4);for(const s of g.sides)for(const r of s.affinities)s.pool[r]=1;start(g,0,true);return g;
}
const laneOk=(l:number|undefined):l is number=>Number.isInteger(l)&&l!>=0&&l!<5;
export function canAct(g:Game,p:Player,a:Action):boolean{
 if(g.winner!==null||g.turn!==p)return false;const s=g.sides[p],e=g.sides[foe(p)];if(a.type==='end')return true;
 switch(a.type){
 case 'gather':return !s.gathered&&s.affinities.includes(a.resource);
 case 'draw':return !s.extraDrawn&&s.hand.length<maxHand&&s.deck.length>0;
 case 'level':return s.level<3&&s.xp>=nextLevelXP(s);
 case 'discard':return !s.discarded&&s.hand.some(c=>c.uid===a.uid);
 case 'recover':return !s.recovered&&s.hp>2&&s.hand.length<maxHand&&s.grave.some(c=>c.uid===a.uid&&!s.recoveredUids.includes(c.uid));
 case 'play':{const inst=s.hand.find(c=>c.uid===a.uid);if(!inst)return false;const c=catalog[inst.id];if(s.pool[c.resource]<scaled(c,s.level).cost)return false;
 if(c.type==='creature')return laneOk(a.lane)&&!s.board[a.lane];
 switch(c.target){case 'enemy':return laneOk(a.lane)&&!!e.board[a.lane];case 'ally':return laneOk(a.lane)&&!!s.board[a.lane];case 'move':return laneOk(a.lane)&&laneOk(a.to)&&Math.abs(a.lane-a.to)===1&&!!s.board[a.lane]&&!s.board[a.to];case 'grave':return s.grave.some(i=>i.uid===a.graveUid&&!s.recoveredUids.includes(i.uid));default:return true}
 }
 }
}
function attack(g:Game,p:Player,trace?:Trace){const s=g.sides[p],e=g.sides[foe(p)];
 for(let l=0;l<5;l++){const u=s.board[l];if(!u)continue;const c=catalog[u.card.id];if(u.fresh){u.fresh=false;if(c.trait!=='charge'){u.frozen=false;continue}}
 if(u.frozen){u.frozen=false;continue}
 if(c.trait==='income'){s.pool[c.resource]++;trace?.(g,{kind:'utility',title:c.name+' generates 1 '+c.resource,player:p,lane:l});continue}
 if(c.trait==='regen')u.hp=Math.min(u.maxHp,u.hp+2);
 let n=u.attack+[-1,1].filter(i=>s.board[l+i]&&catalog[s.board[l+i]!.card.id].trait==='adjacent').length;
 if(c.trait==='berserk'&&u.hp<=u.maxHp/2)n+=2;if(n<=0)continue;
 const targetKind=e.board[l]&&c.trait!=='pierce'?'unit':'hero';const targetName=targetKind==='unit'?catalog[e.board[l]!.card.id].name:(p===0?'rival hero':'your hero');let dealt:number;if(targetKind==='unit'){dealt=hurtUnit(g,foe(p),l,n);const target=e.board[l];if(target&&dealt>0){if(c.trait==='poison')target.poison=2;if(c.trait==='freeze')target.frozen=true}}
 else {dealt=hurtHero(g,foe(p),n);if(c.trait==='thief'&&e.pool.Gold>0){e.pool.Gold--;s.pool.Gold++}}
 if(c.trait==='lifesteal')heal(s,Math.min(3,dealt));if(c.trait==='growth'&&s.board[l]===u){u.attack++;u.hp++;u.maxHp++}
 log(g,c.name+' hits '+targetName+' for '+dealt+' damage.');check(g);trace?.(g,{kind:'attack',title:c.name+' → '+targetName+' · '+dealt+' damage',player:p,lane:l,target:targetKind,amount:dealt});if(g.winner!==null)return;
 }}
export function act(g:Game,p:Player,a:Action,trace?:Trace):boolean{
 if(!canAct(g,p,a))return false;const s=g.sides[p],e=g.sides[foe(p)];
 if(a.type==='end'){s.xp++;attack(g,p,trace);if(g.winner!==null)return true;if(p===1){if(g.round>=35){g.winner=s.hp===e.hp?'draw':s.hp>e.hp?1:0;trace?.(g,{kind:'turn',title:'Round limit reached',player:p});return true}g.round++}start(g,foe(p));trace?.(g,{kind:'turn',title:p===0?'Rival turn':'Your turn · round '+g.round,player:foe(p)});return true}
 const played=a.type==='play'?catalog[s.hand.find(i=>i.uid===a.uid)!.id]:undefined;
 if(a.type==='gather'){s.gathered=true;s.pool[a.resource]+=2;log(g,name(p)+' gathered '+a.resource+'.')}
 if(a.type==='draw'){s.extraDrawn=true;draw(g,p,1)}
 if(a.type==='level'){s.level++;log(g,name(p)+' reached level '+s.level+'. Newly played cards are stronger.')}
 if(a.type==='discard'){s.discarded=true;const i=s.hand.findIndex(x=>x.uid===a.uid),c=s.hand.splice(i,1)[0];s.grave.push(c);s.pool[catalog[c.id].resource]+=2;log(g,name(p)+' exchanged '+catalog[c.id].name+' for resources.')}
 if(a.type==='recover'){s.recovered=true;s.recoveredUids.push(a.uid);const i=s.grave.findIndex(x=>x.uid===a.uid);s.hand.push(s.grave.splice(i,1)[0]);hurtHero(g,p,2);log(g,name(p)+' recovered a card for 2 HP.')}
 if(a.type==='play'){
 const i=s.hand.findIndex(x=>x.uid===a.uid),inst=s.hand.splice(i,1)[0],c=catalog[inst.id],v=scaled(c,s.level),l=a.lane??0;s.pool[c.resource]-=v.cost;log(g,name(p)+' played '+c.name+'.');
 if(c.type==='creature')s.board[l]={card:inst,attack:v.attack,hp:v.hp,maxHp:v.hp,ward:c.trait==='ward',fresh:true,poison:0,frozen:false};
 else {
 s.grave.push(inst);
 for(const step of c.effects){
 const power=effectPower(step,s.level);
 const u=s.board[l];
 switch(step.op){
 case 'damage':hurtUnit(g,foe(p),l,power);break;
 case 'heroDamage':hurtHero(g,foe(p),power);break;
 case 'heal':heal(s,power);break;
 case 'mend':if(u)u.hp=Math.min(u.maxHp,u.hp+power);break;
 case 'buff':if(u)u.attack+=power;break;
 case 'sweep':for(let j=0;j<5;j++)hurtUnit(g,foe(p),j,power);break;
 case 'freeze':if(e.board[l])e.board[l].frozen=true;break;
 case 'destroy':destroy(g,foe(p),l);break;
 case 'move':s.board[a.to!]=u;s.board[l]=null;break;
 case 'draw':draw(g,p,power);break;
 case 'recover':{const k=s.grave.findIndex(x=>x.uid===a.graveUid);if(k>=0&&s.hand.length<maxHand){s.recoveredUids.push(s.grave[k].uid);s.hand.push(s.grave.splice(k,1)[0])}break}
 case 'drain':heal(s,hurtHero(g,foe(p),power));break;
 case 'cleanse':if(u){u.poison=0;u.frozen=false;u.hp=Math.min(u.maxHp,u.hp+power)}break;
 case 'resource':s.pool[c.resource]+=power;break;
 case 'sacrifice':destroy(g,p,l);s.pool[c.resource]+=power;break;
 case 'ward':if(u)u.ward=true;break;
 case 'weaken':if(e.board[l])e.board[l].attack=Math.max(0,e.board[l]!.attack-power);break;
 }
 }
 }
 }check(g);trace?.(g,{kind:played?'card':'utility',title:played?name(p)+' played '+played.name:a.type==='draw'?name(p)+' drew a card':g.log[0],player:p,lane:a.type==='play'&&(played?.type==='creature'||played?.target==='enemy'||played?.target==='ally'||played?.target==='move')?a.lane:undefined});return true
}
export function legalActions(g:Game,p:Player):Action[]{const s=g.sides[p],a:Action[]=[{type:'end'},{type:'level'},{type:'draw'},...s.affinities.map(resource=>({type:'gather' as const,resource})),...s.grave.map(c=>({type:'recover' as const,uid:c.uid}))];
 for(const inst of s.hand){const c=catalog[inst.id];a.push({type:'discard',uid:inst.uid});if(c.type==='creature'||c.target==='enemy'||c.target==='ally'){for(let lane=0;lane<5;lane++)a.push({type:'play',uid:inst.uid,lane})}else if(c.target==='move'){for(let lane=0;lane<5;lane++)for(const to of [lane-1,lane+1])a.push({type:'play',uid:inst.uid,lane,to})}else if(c.target==='grave'){for(const i of s.grave)a.push({type:'play',uid:inst.uid,graveUid:i.uid})}else a.push({type:'play',uid:inst.uid})}
 return a.filter(x=>canAct(g,p,x))}
function score(g:Game,p:Player,a:Action):number{const s=g.sides[p],e=g.sides[foe(p)];
 if(a.type==='end')return -20;if(a.type==='level')return 9;if(a.type==='draw')return s.hand.length<3?7:2;
 if(a.type==='gather')return s.hand.some(i=>catalog[i.id].resource===a.resource&&scaled(catalog[i.id],s.level).cost>s.pool[a.resource])?6:.2;
 if(a.type==='recover')return s.hand.length<2&&s.hp>8?2:-2;
 if(a.type==='discard')return s.hand.length>=5&&s.pool[catalog[s.hand.find(i=>i.uid===a.uid)!.id].resource]<3?2:-2;
 const c=catalog[s.hand.find(i=>i.uid===a.uid)!.id],v=scaled(c,s.level),l=a.lane??0,u=s.board[l],t=e.board[l];let n=0;
 if(c.type==='creature')return 3+v.attack*.6+v.hp*.25+(t?Math.min(v.hp,t.attack)*.3:2)+(c.trait==='charge'?1:0)-(v.cost*.15)+(c.trait==='income'?1:0);
 for(const step of c.effects){
 const power=effectPower(step,s.level);
 switch(step.op){
 case 'damage':n+=Math.min(t!.hp,power)+(t!.hp<=power?4:0)-(t!.ward?2:0);break;
 case 'heroDamage':case 'drain':n+=power+(e.hp<=power?40:0)+(step.op==='drain'?Math.min(30-s.hp,power):0);break;
 case 'heal':n+=Math.min(30-s.hp,power)*(s.hp<12?1.6:.7);break;
 case 'mend':case 'cleanse':n+=Math.min(u!.maxHp-u!.hp,power)+(u!.frozen||u!.poison?2:0);break;
 case 'buff':n+=power*1.7;break;
 case 'sweep':n+=e.board.reduce((sum,b)=>sum+(b?Math.min(power,b.hp)+(b.hp<=power?3:0):0),0);break;
 case 'freeze':n+=t!.frozen?0:t!.attack*.9;break;
 case 'destroy':n+=t!.attack+t!.hp*.5;break;
 case 'move':n+=e.board[l]&&!e.board[a.to!]?3:0;break;
 case 'draw':n+=Math.min(maxHand-s.hand.length+1,s.deck.length,power)*2;break;
 case 'recover':n+=s.hand.length<=3?3:0;break;
 case 'resource':n+=8;break;
 case 'sacrifice':n+=u!.attack<=1?2:-3;break;
 case 'ward':n+=u!.ward?0:Math.min(5,e.board[l]?.attack??1);break;
 case 'weaken':n+=Math.min(t!.attack,power)*1.4;break;
 }
 }return n-v.cost*.15
}
export function aiTurn(g:Game,p:Player=1,trace?:Trace){for(let i=0;i<100&&g.turn===p&&g.winner===null;i++){const a=legalActions(g,p).filter(a=>a.type!=='end').sort((a,b)=>score(g,p,b)-score(g,p,a))[0];if(!a||score(g,p,a)<=0)break;act(g,p,a,trace)}if(g.turn===p&&g.winner===null)act(g,p,{type:'end'},trace)}

// Public forecast: resolve the visible battlefield only, with no new rival plays.
// Uses the real combat resolver, including ward, armor, poison, growth and death effects.
export function forecast(g:Game){
 const copy=structuredClone(g);const attacks:CombatStep[]=[];const record:Trace=(_,s)=>{if(s.kind==='attack')attacks.push(s)};
 if(copy.winner===null&&copy.turn===0){act(copy,0,{type:'end'},record);if(copy.winner===null)act(copy,1,{type:'end'},record)}
 return {attacks,heroHP:[copy.sides[0].hp,copy.sides[1].hp] as [number,number],winner:copy.winner};
}
export type ReplayFrame={state:Game;step:CombatStep;hpDelta:[number,number]};
export function resolveTurn(g:Game):ReplayFrame[]{
 const copy=structuredClone(g),frames:ReplayFrame[]=[];let hp:[number,number]=[g.sides[0].hp,g.sides[1].hp];
 const record:Trace=(state,step)=>{const next:[number,number]=[state.sides[0].hp,state.sides[1].hp];frames.push({state:structuredClone(state),step,hpDelta:[next[0]-hp[0],next[1]-hp[1]]});hp=next};
 if(act(copy,0,{type:'end'},record)&&copy.winner===null)aiTurn(copy,1,record);
 // A terminal event can happen without an attack, e.g. fatigue or a round limit.
 if(!frames.length||JSON.stringify(frames[frames.length-1].state)!==JSON.stringify(copy))record(copy,{kind:'turn',title:copy.winner===null?'Your turn':'Duel complete',player:copy.turn});
 return frames;
}


// Replace one opening instance, keeping its UID and the 24-card total.
export function testDuel(card:Card,enemy:string[]){
 const game=newGame(starters.Crown,enemy);
 const side=game.sides[0];
 const id='@draft';
 catalog[id]={...card,id};
 side.hand[0].id=id;
 if(!side.affinities.includes(card.resource))side.affinities.push(card.resource);
 side.pool[card.resource]=Math.max(side.pool[card.resource],card.cost);
 return game;
}
