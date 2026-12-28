import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { Trophy, RotateCcw, Volume2, VolumeX } from 'lucide-react';

type Vec = {x:number; z:number};
type MatchState = {score:[number,number]; time:number; status:string; message:string};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const dist=(a:Vec,b:Vec)=>Math.hypot(a.x-b.x,a.z-b.z);

function Player({pos, color, selected=false}:{pos:Vec;color:string;selected?:boolean}) {
  return <group position={[pos.x,0,pos.z]}>
    <mesh position={[0,.62,0]} castShadow><capsuleGeometry args={[.23,.62,5,10]}/><meshStandardMaterial color={color} roughness={.62}/></mesh>
    <mesh position={[0,1.12,0]} castShadow><sphereGeometry args={[.19,16,16]}/><meshStandardMaterial color="#e7bd98"/></mesh>
    <mesh position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.32,.38,32]}/><meshBasicMaterial color={selected?"#f8d45c":"#ffffff"} transparent opacity={selected?.9:.18}/></mesh>
    {selected&&<mesh position={[0,1.55,0]}><coneGeometry args={[.11,.22,8]}/><meshBasicMaterial color="#f8d45c"/></mesh>}
  </group>;
}

function Pitch({children}:{children:React.ReactNode}) {
  const lines = [];
  for(let x=-5;x<=5;x+=1) lines.push(<mesh key={'v'+x} position={[x,.012,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.018,40]}/><meshBasicMaterial color="#c9e2d2" transparent opacity={.18}/></mesh>);
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[22,40]}/><meshStandardMaterial color="#17653f" roughness={1}/></mesh>
    {Array.from({length:10},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,.006,-18+i*4]}><planeGeometry args={[22,4]}/><meshStandardMaterial color={i%2?'#17653f':'#1b7047'}/></mesh>)}
    {lines}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.014,0]}><ringGeometry args={[5.98,6.02,64]}/><meshBasicMaterial color="#d7e9dc"/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.013,0]}><circleGeometry args={[.07,20]}/><meshBasicMaterial color="#e8f1e9"/></mesh>
    {[ -1,1 ].map(s=><group key={s} position={[0,0,s*18.4]}>
      <mesh position={[0,1.15,0]}><boxGeometry args={[7.3,2.3,.15]}/><meshStandardMaterial color="#f4f5ef" wireframe/></mesh>
      <mesh position={[0,1.1,s*.55]}><boxGeometry args={[7.3,2.2,1.1]}/><meshStandardMaterial color="#f5f7f4" transparent opacity={.12}/></mesh>
      {[-3.55,3.55].map(x=><mesh key={x} position={[x,1.1,0]}><boxGeometry args={[.12,2.3,.12]}/><meshStandardMaterial color="white"/></mesh>)}
      <mesh position={[0,2.25,0]}><boxGeometry args={[7.2,.12,.12]}/><meshStandardMaterial color="white"/></mesh>
    </group>)}
    {children}
  </group>;
}

function Ball({position}:{position:Vec}) {
  return <group position={[position.x,.28,position.z]}>
    <mesh castShadow><sphereGeometry args={[.27,24,24]}/><meshStandardMaterial color="#f7f7f2" roughness={.35}/></mesh>
    <mesh><icosahedronGeometry args={[.275,1]}/><meshBasicMaterial color="#18242b" wireframe/></mesh>
  </group>;
}

function StadiumScene({player,opponents,teammates,ball}:{player:Vec;opponents:Vec[];teammates:Vec[];ball:Vec}) {
  return <Canvas shadows dpr={[1,1.7]} gl={{antialias:true}} camera={{position:[0,20,27],fov:42}}>
    <color attach="background" args={['#07131b']}/><fog attach="fog" args={['#07131b',35,75]}/>
    <ambientLight intensity={1.25}/><directionalLight position={[-8,18,8]} intensity={2.4} castShadow shadow-mapSize={[2048,2048]}/>
    <Environment preset="night"/>
    <PerspectiveCamera makeDefault position={[0,21,27]} fov={42}/>
    <Pitch>
      {teammates.map((p,i)=><Player key={'t'+i} pos={p} color="#e8edf3"/>)}
      {opponents.map((p,i)=><Player key={'o'+i} pos={p} color="#d84b48"/>)}
      <Player pos={player} color="#f4f6fa" selected/>
      <Ball position={ball}/>
    </Pitch>
    <ContactShadows position={[0,.02,0]} opacity={.3} scale={30} blur={2}/>
  </Canvas>;
}

export default function App(){
  const [player,setPlayer]=useState<Vec>({x:0,z:7});
  const [ball,setBall]=useState<Vec>({x:0,z:6.2});
  const [opponents,setOpponents]=useState<Vec[]>([{x:-2,z:-5},{x:2,z:-8},{x:0,z:-13}]);
  const [teammates,setTeammates]=useState<Vec[]>([{x:-4,z:5},{x:4,z:1},{x:-3,z:-2}]);
  const [score,setScore]=useState<[number,number]>([0,0]);
  const [seconds,setSeconds]=useState(90);
  const [message,setMessage]=useState('KICK OFF');
  const [paused,setPaused]=useState(false);
  const [keys,setKeys]=useState<Record<string,boolean>>({});
  const [joy,setJoy]=useState<Vec>({x:0,z:0});
  const [muted,setMuted]=useState(true);
  const [hasBall,setHasBall]=useState(true);
  const [shotFlash,setShotFlash]=useState(false);
  const touchRef=useRef<{x:number;y:number}|null>(null);
  const actionRef=useRef({pass:false,shoot:false,tackle:false});
  const playerRef=useRef(player), ballRef=useRef(ball), velRef=useRef<Vec>({x:0,z:0}), oppRef=useRef(opponents), teamRef=useRef(teammates);
  useEffect(()=>{playerRef.current=player},[player]); useEffect(()=>{ballRef.current=ball},[ball]); useEffect(()=>{oppRef.current=opponents},[opponents]); useEffect(()=>{teamRef.current=teammates},[teammates]);
  useEffect(()=>{const down=(e:KeyboardEvent)=>{setKeys(k=>({...k,[e.key.toLowerCase()]:true})); if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();}; const up=(e:KeyboardEvent)=>setKeys(k=>({...k,[e.key.toLowerCase()]:false})); window.addEventListener('keydown',down);window.addEventListener('keyup',up);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}},[]);
  useEffect(()=>{if(paused||seconds<=0)return;const t=window.setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000);return()=>window.clearInterval(t)},[paused,seconds<=0]);
  const reset=()=>{setPlayer({x:0,z:7});setBall({x:0,z:6.2});setOpponents([{x:-2,z:-5},{x:2,z:-8},{x:0,z:-13}]);setTeammates([{x:-4,z:5},{x:4,z:1},{x:-3,z:-2}]);setSeconds(90);setScore([0,0]);setMessage('KICK OFF');setPaused(false);setHasBall(true);velRef.current={x:0,z:0};};
  const act=(type:'pass'|'shoot'|'tackle')=>{actionRef.current[type]=true;window.setTimeout(()=>actionRef.current[type]=false,160)};
  const update=(dt:number)=>{
    if(paused||seconds<=0)return;
    const kx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
    const kz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy.z;
    const len=Math.hypot(kx,kz)||1, sprint=keys.shift?1.45:1;
    const p={x:clamp(playerRef.current.x+kx/len*dt*5.2*sprint,-10,10),z:clamp(playerRef.current.z+kz/len*dt*5.2*sprint,-18,18)};
    let b={...ballRef.current}, v={...velRef.current};
    if(dist(p,b)<1.05 && hasBall){b={x:p.x,z:p.z-.8};v={x:0,z:0};}
    if(actionRef.current.pass&&dist(p,b)<1.5){const target=teamRef.current.reduce((best,t)=>dist(t,p)<dist(best,p)?t:best,teamRef.current[0]);v={x:(target.x-p.x)*1.7,z:(target.z-p.z)*1.7};setHasBall(false);setMessage('PASS');}
    if(actionRef.current.shoot&&dist(p,b)<1.6){v={x:p.x*.4,z:-20};setHasBall(false);setMessage('SHOT!');setShotFlash(true);window.setTimeout(()=>setShotFlash(false),250);}
    if(actionRef.current.tackle){setOpponents(old=>old.map(o=>dist(o,p)<1.8?{x:o.x+(o.x-p.x)*.6,z:o.z+(o.z-p.z)*.6}:o));}
    b={x:clamp(b.x+v.x*dt,-10.5,10.5),z:clamp(b.z+v.z*dt,-19.8,19.8)};
    v.x*=Math.pow(.12,dt);v.z*=Math.pow(.12,dt);
    const nextOpp=oppRef.current.map((o,i)=>{const d=dist(o,b);const target=d<7?b:{x:((i%2)*2-1)*2,z:-8-i*3};const l=Math.hypot(target.x-o.x,target.z-o.z)||1;return{x:clamp(o.x+(target.x-o.x)/l*dt*(d<7?2.4:1),-9,9),z:clamp(o.z+(target.z-o.z)/l*dt*(d<7?2.4:1),-18,18)}});
    const nextTeam=teamRef.current.map((t,i)=>{const target={x:clamp(p.x+(i-1)*3,-8,8),z:clamp(p.z+(i-1)*2,-15,15)};const l=Math.hypot(target.x-t.x,target.z-t.z)||1;return{x:t.x+(target.x-t.x)/l*dt*1.8,z:t.z+(target.z-t.z)/l*dt*1.8}});
    if(b.z<-18.8&&Math.abs(b.x)<3.5){setScore(s=>[s[0]+1,s[1]]);setMessage('GOAL! MKS SCORES');b={x:0,z:6.2};v={x:0,z:0};setHasBall(true);}
    if(b.z>18.8&&Math.abs(b.x)<3.5){setScore(s=>[s[0],s[1]+1]);setMessage('OPPONENT SCORES');b={x:0,z:6.2};v={x:0,z:0};setHasBall(true);}
    playerRef.current=p;ballRef.current=b;velRef.current=v;oppRef.current=nextOpp;teamRef.current=nextTeam;
    setPlayer(p);setBall(b);setOpponents(nextOpp);setTeammates(nextTeam);
    if(!hasBall&&dist(p,b)<.75){setHasBall(true);setMessage('BALL RECOVERED');}
  };
  const frameRef=useRef<number>(0);
  useEffect(()=>{let last=performance.now();let id=0;const loop=(now:number)=>{const dt=Math.min((now-last)/1000,.04);last=now;update(dt);id=requestAnimationFrame(loop)};id=requestAnimationFrame(loop);return()=>cancelAnimationFrame(id)});
  const joystick=(e:React.PointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();const x=clamp((e.clientX-(r.left+r.width/2))/(r.width/2),-1,1);const y=clamp((e.clientY-(r.top+r.height/2))/(r.height/2),-1,1);setJoy({x,z:y});};
  const format=(n:number)=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
  return <main className="app">
    <header><div className="brand"><span className="crest">M</span><div><b>MKS FC 27</b><small>PLAYABLE MATCH • BUILD 0.2</small></div></div><div className="top-actions"><span className="live">● LIVE MATCH</span><button onClick={()=>setMuted(m=>!m)} title="Sound"><VolumeX size={18}/></button><button onClick={()=>setPaused(p=>!p)}>{paused?'RESUME':'PAUSE'}</button></div></header>
    <section className="scorebar"><div className="team"><b>MKS UNITED</b><small>HOME</small></div><div className="score"><strong>{score[0]}</strong><span>:</span><strong>{score[1]}</strong></div><div className="team away"><b>RED CITY</b><small>AWAY</small></div><div className="timer">{format(seconds)}</div></section>
    <section className="stadium"><StadiumScene player={player} opponents={opponents} teammates={teammates} ball={ball}/><div className="match-message">{shotFlash?'⚡ ':''}{seconds===0?'FULL TIME':message}</div><div className="camera-label">BROADCAST CAM <span>•</span> ULTRA</div>{paused&&<div className="pause-screen"><h2>MATCH PAUSED</h2><button onClick={()=>setPaused(false)}>RESUME MATCH</button></div>}</section>
    <footer><div className="instructions"><b>CONTROLS</b><span>WASD / arrows move</span><span>Shift sprint</span><span>Pass: J · Shoot: K · Tackle: L</span></div><div className="mobile-controls"><div className="joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);joystick(e)}} onPointerMove={e=>{if(e.buttons)joystick(e)}} onPointerUp={()=>setJoy({x:0,z:0})}><span/></div><div className="action-buttons"><button onPointerDown={()=>act('tackle')}>TACKLE</button><button onPointerDown={()=>act('pass')}>PASS</button><button className="shoot" onPointerDown={()=>act('shoot')}>SHOOT</button></div></div><button className="reset" onClick={reset}><RotateCcw size={16}/> RESTART</button></footer>
    <div className="note"><Trophy size={14}/> Prototype gameplay: local single-player, simplified physics and AI. Full player animation, proper match rules and online play are future upgrades.</div>
  </main>;
}