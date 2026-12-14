import {useState} from 'preact/hooks';
import {cards,parseCard,targets,traitText,type Card} from './cards';

const key='vanguard-lab-v1';
function template({target,...card}:Card){
 return JSON.stringify(card,null,2)
}
const example=template({...cards.find(c=>c.effects[0]?.op==='heroDamage')!,
 id:'starfall', name:'Starfall', description:'Deal 3 hero damage and draw one card.',
 effects:[{op:'heroDamage',power:3},{op:'draw',power:1}]});
function load(){
 try{return localStorage.getItem(key)??example}catch{return example}
}
export function Lab({play,exit}:{play:(card:Card)=>void;exit:()=>void}){
 const [raw,setRaw]=useState(load);
 const [saved,setSaved]=useState(true);
 function change(text:string){
   setRaw(text);
   try{localStorage.setItem(key,text);setSaved(true)}catch{setSaved(false)}
 }
 let draft:Card|undefined,error='';
 try{draft=parseCard(JSON.parse(raw))}catch(e){error=String(e)}
 return <main class="lab">
   <nav><button onClick={exit}>‹ Home</button><strong>Card Lab</strong>
   <button class="primary" disabled={!draft} onClick={()=>draft&&play(draft)}>Test duel</button></nav>
   <p>Start with your draft and enough resources to play it in a Crown deck. Your saved deck stays unchanged.</p>
   <select aria-label="Replace draft from template" onChange={e=>{
     const id=e.currentTarget.value;
     e.currentTarget.value='';
     if(id&&confirm('Replace the current draft?'))change(id==='@example'?example:template(cards.find(c=>c.id===id)!))
   }}><option value="">Load a template…</option><option value="@example">Starfall · combo spell</option>
     {cards.map(c=><option value={c.id}>{c.resource} · {c.name}</option>)}</select>
   <p role="status">{draft?<><b>{draft.name}</b> · {draft.cost} {draft.resource} · {draft.type==='creature'?
    draft.attack+' ATK / '+draft.hp+' HP · '+draft.trait:
    draft.effects.map(s=>s.op+' '+s.power).join(' → ')+' · Target '+draft.target}</>:error}</p>
   <textarea aria-label="Card JSON" spellcheck={false} autocapitalize="off" value={raw} onInput={e=>change(e.currentTarget.value)}/>
   <small>{saved?'Edits autosave on this device.':'Storage unavailable. Copy your draft before leaving.'} Update description manually.</small>
   <details><summary>Spell effects and creature traits</summary>
   <p>Use up to eight steps with one shared target. Untargeted steps work with any target. Use power 0 for freeze, destroy, move, recover and ward.</p>
   {Object.entries(targets).map(([op,target])=><div>{op} · {target}</div>)}
   {Object.entries(traitText).map(([name,text])=><p><b>{name}</b> {text}</p>)}</details>
 </main>
}
