export const resources=['Gold','Mana','Nature','Light','Dark'] as const;
export type Resource=typeof resources[number];
export const colors:Record<Resource,string>={Gold:'#d9b46b',Mana:'#70a7ed',Nature:'#82bd87',Light:'#e9deac',Dark:'#bc9ae6'};
export type Trait='none'|'charge'|'armor'|'pierce'|'thief'|'income'|'regen'|'poison'|'adjacent'|'ward'|'rebirth'|'lifesteal'|'deathburst'|'scavenge'|'freeze'|'berserk'|'growth';
export const traitText:Record<Trait,string>={none:'',charge:'Attacks on the turn summoned.',armor:'Reduces incoming damage by 1 (minimum 1).',pierce:'Attacks the enemy hero directly.',thief:'When hitting the hero, steals 1 Gold if available.',income:'Generates 1 of its resource instead of attacking.',regen:'Restores 2 HP before attacking.',poison:'Damaged enemies take 2 damage at the start of their next turn.',adjacent:'Adjacent allies gain +1 attack while this survives.',ward:'Absorbs the first damaging hit.',rebirth:'Returns to hand once per card instance when killed, if space permits.',lifesteal:'Heals your hero by damage dealt, up to 3.',deathburst:'On death, deals 2 damage to opposing creature or hero.',scavenge:'On death, gain 2 of its resource.',freeze:'A creature damaged by this skips its next attack.',berserk:'Gains +2 attack while at or below half maximum HP.',growth:'Gains +1 attack and max/current HP after attacking.'};
export type Effect='damage'|'heroDamage'|'heal'|'mend'|'buff'|'sweep'|'freeze'|'destroy'|'move'|'draw'|'recover'|'drain'|'cleanse'|'resource'|'sacrifice'|'ward'|'weaken';
import definitions from './cards.json';

export const targets = {
 damage:'enemy', heroDamage:'none', heal:'none', mend:'ally', buff:'ally',
 sweep:'none', freeze:'enemy', destroy:'enemy', move:'move', draw:'none',
 recover:'grave', drain:'none', cleanse:'ally', resource:'none', sacrifice:'ally',
 ward:'ally', weaken:'enemy'
} as const satisfies Record<Effect,string>;
type Step = {op:Effect; power:number};
export type Card = {
 id:string; name:string; resource:Resource; cost:number; type:'creature'|'spell';
 attack:number; hp:number; trait:Trait; effects:Step[]; description:string;
 target:typeof targets[Effect]
};
export function parseCard(value:unknown):Card {
 const c=value as Omit<Card,'target'>;
 const number=(n:number,min=0)=>Number.isInteger(n)&&n>=min&&n<=99;
 if(!c||typeof c.id!=='string'||!/^[a-z0-9-]{1,64}$/.test(c.id)||Object.hasOwn(Object.prototype,c.id)
    ||typeof c.name!=='string'||!c.name.trim()||c.name.length>48
    ||typeof c.description!=='string'||c.description.length>240
    ||!resources.includes(c.resource)||!number(c.cost)||!number(c.attack)||!number(c.hp)
    ||typeof c.trait!=='string'||!Object.hasOwn(traitText,c.trait)||!Array.isArray(c.effects))
   throw Error('Check ID, name, description, resource, trait and integer stats (0–99).');
 const extra=Object.keys(c).find(k=>!['id','name','description','resource','cost','type','attack','hp','trait','effects'].includes(k));
 if(extra)throw Error('Unknown field '+extra);
 if(c.type==='creature'){
   if(!c.hp||c.effects.length)throw Error('Creatures need HP and use a trait. Leave effects empty.');
 }else if(c.type!=='spell'||c.attack||c.hp||c.trait!=='none'||!c.effects.length||c.effects.length>8)
   throw Error('Spells need 1–8 effects, zero attack and HP, and trait none.');
 let target:Card['target']='none';
 for(const [i,step] of c.effects.entries()){
   if(!step||typeof step.op!=='string'||!Object.hasOwn(targets,step.op)||!number(step.power)||Object.keys(step).length!==2)
     throw Error('Effect '+(i+1)+' needs a known op and integer power (0–99).');
   const t=targets[step.op];
   if(t==='none')continue;
   if(target!=='none'&&target!==t)throw Error('Use only one target type per spell.');
   if(['move','recover','sacrifice','destroy'].includes(step.op)&&i!==c.effects.length-1)
     throw Error(step.op+' must come last.');
   target=t;
 }
 return {...c,target};
}
export const cards=definitions.map(parseCard);
if(new Set(cards.map(c=>c.id)).size!==cards.length)throw Error('Duplicate card ID');
export const catalog=Object.fromEntries(cards.map(c=>[c.id,c])) as Record<string,Card>;
export const maxHand=6,deckSize=24;
export function validDeck(ids:string[]):boolean{const count:Record<string,number>={};return ids.length===deckSize&&ids.every(id=>!!catalog[id]&&(count[id]=(count[id]??0)+1)<=2)&&new Set(ids.map(id=>catalog[id].resource)).size<=3}
export const starters:Record<string,string[]>={Crown:[...cards.filter(c=>c.resource==='Gold').slice(0,9),...cards.filter(c=>c.resource==='Light').slice(0,5),...cards.filter(c=>c.resource==='Gold').slice(10),...cards.filter(c=>c.resource==='Light').slice(10)].map(c=>c.id),Wildfire:[...cards.filter(c=>c.resource==='Nature').slice(0,9),...cards.filter(c=>c.resource==='Mana').slice(0,5),...cards.filter(c=>c.resource==='Nature').slice(10),...cards.filter(c=>c.resource==='Mana').slice(10)].map(c=>c.id),Nightfall:[...cards.filter(c=>c.resource==='Dark').slice(0,9),...cards.filter(c=>c.resource==='Mana').slice(0,5),...cards.filter(c=>c.resource==='Dark').slice(10),...cards.filter(c=>c.resource==='Mana').slice(10)].map(c=>c.id)};

