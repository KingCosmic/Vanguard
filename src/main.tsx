import {render} from 'preact';
import {useEffect,useRef,useState} from 'preact/hooks';
import * as ex from 'excalibur';
import {modes,newGame,canPlay,play,sacrifice,move,endTurn} from './rules';
import type {Mode,Game} from './rules';
import './style.css';
const lanes=['LEFT','CENTER','RIGHT'];
function Arena({game,lane}:{game:Game;lane:number}){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),state=useRef({game,lane}),graphic=useRef<ex.Canvas|null>(null);
 const [failed,setFailed]=useState(false);
 state.current={game,lane};
 useEffect(()=>{if(!canvas.current||!host.current)return;let engine:ex.Engine|undefined;let cancelled=false;
 try{
 engine=new ex.Engine({canvasElement:canvas.current,width:720,height:300,displayMode:ex.DisplayMode.FitContainer,backgroundColor:ex.Color.fromHex('#151924'),suppressPlayButton:true,suppressConsoleBootMessage:true});
 const raster=new ex.Canvas({width:720,height:300,cache:true,draw:ctx=>{
 const {game:g,lane:selected}=state.current;const [a,b]=g.sides;
 const bg=ctx.createLinearGradient(0,0,0,300);bg.addColorStop(0,'#291c30');bg.addColorStop(.5,'#141b26');bg.addColorStop(1,'#142d32');ctx.fillStyle=bg;ctx.fillRect(0,0,720,300);
 const txt=(s:string,x:number,y:number,size:number,color='#e8e4dc')=>{ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.textAlign='center';ctx.fillText(s,x,y)};
 if(g.mode==='soul'){
 for(const [p,s] of [b,a].entries()){const x=p===0?190:530;ctx.fillStyle=p===0?'#47283d':'#24474a';ctx.beginPath();ctx.arc(x,139,72,0,Math.PI*2);ctx.fill();ctx.strokeStyle=p===0?'#e48b9d':'#7bd1b9';ctx.lineWidth=2;ctx.stroke();txt(p===0?'RIVAL':'YOU',x,83,14);txt(String(s.hp)+' HP',x,145,32);txt('Block '+s.shield,x,174,16);txt('Energy '+s.energy+'  •  Deck '+s.deck.length,x,246,16);txt('Banished '+s.banished,x,269,14,'#b1b6c0')}
 txt('SOUL DUEL',360,35,16,'#c0a6e0');txt('VS',360,147,22,'#a2a8b3');return;
 }
 for(let i=0;i<3;i++){
 const x=12+i*236;ctx.fillStyle=i===selected?'#34424b':'#ffffff09';ctx.fillRect(x,12,224,276);ctx.strokeStyle=i===selected?'#e6c07c':'#ffffff24';ctx.lineWidth=2;ctx.strokeRect(x,12,224,276);
 txt(lanes[i],x+112,31,13,'#bac0ce');
 for(const p of [1,0] as const){const s=g.sides[p],u=s.board[i],y=p===1?44:166;ctx.fillStyle=p===1?'#512c41':'#25494b';ctx.fillRect(x+12,y,200,100);ctx.strokeStyle=p===1?'#99546c':'#477f79';ctx.strokeRect(x+12,y,200,100);
 txt(u?u.name:'Empty',x+112,y+39,17,u?'#f5e9d8':'#99a3af');if(u)txt('ATK '+u.atk+'    HP '+u.hp,x+112,y+70,18);}
 txt(g.mode==='kingdom'?(a.board[i]&&b.board[i]?'CONTESTED':a.board[i]?'YOUR CONTROL':b.board[i]?'RIVAL CONTROL':'NEUTRAL'):'SUMMON SLOT',x+112,158,10,'#d3bd91');
 }
 }});graphic.current=raster;
 const actor=new ex.ScreenElement({pos:ex.vec(0,0),anchor:ex.vec(0,0)});actor.graphics.use(raster);engine.add(actor);
 engine.start().catch(()=>{if(!cancelled)setFailed(true)});
 }catch{setFailed(true)}
 return()=>{cancelled=true;graphic.current=null;engine?.stop()};
 },[]);
 useEffect(()=>{graphic.current?.flagDirty()},[game,lane]);
 return <div class="arena" ref={host}><canvas ref={canvas} aria-label="Battlefield"/>{failed&&<div class="fallback">{game.mode==='soul'?'Soul duel':lanes.map((n,i)=><div key={n}>{n}: {game.sides[0].board[i]?.name??'Empty'} vs {game.sides[1].board[i]?.name??'Empty'}</div>)}</div>}</div>
}
function App(){
 const [game,setGame]=useState<Game|null>(null),[lane,setLane]=useState(1),[selected,setSelected]=useState<number|null>(null),[moving,setMoving]=useState(false),[showRules,setShowRules]=useState(false);
 const start=(m:Mode)=>{setGame(newGame(m));setLane(1);setSelected(null);setMoving(false);setShowRules(false)};
 const update=(fn:(g:Game)=>void)=>{if(!game)return;const next=structuredClone(game);fn(next);setGame(next);setSelected(null)};
 if(!game)return <main class="lobby"><header><span class="eyebrow">VANGUARD / EXPERIMENT 01</span><h1>Card Lab</h1><p>Three worlds. Three ways to win. Choose a prototype.</p></header><section class="modes">{(Object.keys(modes) as Mode[]).map((m,i)=><button class={'mode '+m} key={m} onClick={()=>start(m)}><span class="eyebrow">0{i+1} / {modes[m].tag}</span><span class="symbol">{['◈','♜','✦'][i]}</span><h2>{modes[m].name}</h2><p>{modes[m].description}</p><span class="launch">Play vs computer →</span></button>)}</section><footer>Offline • No account • Experimental balance</footer></main>;
 const [a,b]=game.sides;const mode=modes[game.mode];const card=selected===null?undefined:a.hand[selected];
 const chooseLane=(i:number)=>{if(moving){update(g=>{move(g,0,lane,i)});setMoving(false)}setLane(i)};
 const stat=(s:typeof a)=>game.mode==='kingdom'?s.score+' / 7 VP':s.hp+' HP · '+s.shield+' block';
 return <main class={'match '+game.mode}><nav><button onClick={()=>setGame(null)}>‹ Modes</button><strong>{mode.name}</strong><span>R{game.round}</span><button onClick={()=>setShowRules(!showRules)}>Rules</button><button onClick={()=>start(game.mode)}>Restart</button></nav>
 {showRules&&<section class="rules"><b>{mode.goal}</b><p>{mode.rules}</p></section>}
 <div class="stats"><div><span>YOU</span><b>{stat(a)}</b><small>Energy {a.energy} · Deck {a.deck.length}{game.mode==='pact'?' · Corruption '+a.corruption+'/10':game.mode==='soul'?' · Burned '+a.banished:''}</small></div><div class="rival"><span>RIVAL</span><b>{stat(b)}</b><small>Energy {b.energy} · Deck {b.deck.length} · Hand {b.hand.length}{game.mode==='pact'?' · Corruption '+b.corruption+'/10':game.mode==='soul'?' · Burned '+b.banished:''}</small></div></div>
 <div class="workspace"><div class="field"><Arena game={game} lane={lane}/>{game.mode!=='soul'&&<div class="lanes">{lanes.map((n,i)=><button key={n} class={lane===i?'active':''} disabled={game.winner!==null||(moving&&(Math.abs(i-lane)!==1||!!a.board[i]))} onClick={()=>chooseLane(i)}>{moving?'Move to ':''}{n}</button>)}</div>}
 <div class="actions"><span>{moving?'Choose an adjacent empty lane':card?card.name+' · '+card.text:'Select a card from your hand.'}</span>{game.mode==='kingdom'&&<button disabled={game.winner!==null||!a.board[lane]||a.moved} onClick={()=>{setMoving(!moving);setSelected(null)}}>{moving?'Cancel move':'Move unit'}</button>}<button class="primary" disabled={game.winner!==null} onClick={()=>{setMoving(false);update(endTurn)}}>End turn →</button></div>
 <div class="log" aria-live="polite">{game.log.slice(0,4).map((l,i)=><div key={i}>{l}</div>)}</div></div>
 <section class="hand"><div class="handhead"><span>YOUR HAND · {a.hand.length}</span><span>{a.energy} ENERGY</span></div><div class="cards">{a.hand.map((c,i)=><button key={i} disabled={game.winner!==null} class={'card '+(i===selected?'selected ':'')+(c.cost>a.energy?'expensive':'')} onClick={()=>{setSelected(i);setMoving(false)}}><div class="cardtop"><span class="cost">{c.cost}</span><span>{c.kind.toUpperCase()}</span></div><div class="sigil">{{hit:'✦',guard:'⬡',heal:'✚',draw:'▤',unit:'♜',blast:'✧',cleanse:'◉',curse:'☾',rally:'⚑'}[c.kind]}</div><b>{c.name}</b><small>{c.text}</small>{game.mode==='soul'&&<em>Burn: +{c.soul} energy</em>}</button>)}</div>
 <div class="cardactions"><button class="primary" disabled={selected===null||!canPlay(game,0,selected,lane)} onClick={()=>update(g=>{if(selected!==null)play(g,0,selected,lane)})}>Play {card?'· '+card.cost+' energy':''}</button>{game.mode==='soul'&&<button class="burn" disabled={!card||game.winner!==null} onClick={()=>update(g=>{if(selected!==null)sacrifice(g,0,selected)})}>Sacrifice {card?'· +'+card.soul:''}</button>}</div></section></div>
 {game.winner!==null&&<div class="overlay"><section><span class="eyebrow">MATCH COMPLETE</span><h1>{game.winner==='draw'?'Draw':game.winner===0?'Victory':'Defeat'}</h1><p>{mode.name} · {game.round} rounds</p><p>{stat(a)} / {stat(b)}</p><button class="primary" onClick={()=>start(game.mode)}>Play again</button><button onClick={()=>setGame(null)}>Other modes</button></section></div>}
 </main>
}
render(<App/>,document.getElementById('app')!);
