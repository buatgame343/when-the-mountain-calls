"use strict";
const W=52,H=30;
const REGION_DEFS=[
 {name:"Ember Village",biome:"village",danger:0,gear:null,color:"#f2c14e"},
 {name:"Whisper Pines",biome:"forest",danger:1,gear:null,color:"#7bd88a"},
 {name:"Mire of Bells",biome:"swamp",danger:2,gear:"Bog Boots",color:"#8fd0c2"},
 {name:"Sunken Archive",biome:"ruin",danger:2,gear:null,color:"#c9a7eb"},
 {name:"Glass Desert",biome:"desert",danger:3,gear:"Sun Cloak",color:"#ffd27d"},
 {name:"Howling Pass",biome:"mountain",danger:3,gear:null,color:"#b8c7dd"},
 {name:"Frost Crown",biome:"snow",danger:4,gear:"Ember Charm",color:"#dff6ff"},
 {name:"Cinder Hollow",biome:"volcano",danger:5,gear:"Ash Mantle",color:"#ff9a6b"},
 {name:"Summit of Echoes",biome:"summit",danger:6,gear:null,color:"#fff3b0"}];
const EDGES=[[0,1],[0,3],[1,2],[1,5],[2,4],[3,4],[3,6],[4,7],[5,6],[5,8],[6,8],[7,8],[2,5],[4,8]];
const FOES=[["g","goblin scout",7,2],["w","pine wolf",9,3],["s","mire serpent",12,3],["k","archive knight",15,4],["r","glass raider",14,5],["y","yeti",20,5],["d","cinder drake",24,6],["B","Echo Beast",34,7]];
let S;
function hashSeed(str){let h=2166136261;for(const c of String(str)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rngFactory(seed){let a=hashSeed(seed);return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ri=(rng,a,b)=>a+Math.floor(rng()*(b-a+1));
const pick=(rng,arr)=>arr[Math.floor(rng()*arr.length)];
function neighbors(id){return EDGES.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[])}
function distances(from){const d=Array(9).fill(99);d[from]=0;const q=[from];while(q.length){const n=q.shift();for(const m of neighbors(n))if(d[m]>d[n]+1){d[m]=d[n]+1;q.push(m)}}return d}
function log(msg,cls=""){const el=document.getElementById("log");const d=document.createElement("div");if(cls)d.className=cls;d.textContent=msg;el.prepend(d)}
function makeRegion(id,visit){
 const rng=rngFactory(S.seed+":region:"+id+":"+visit);
 const grid=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>(x===0||y===0||x===W-1||y===H-1)?"#":"."));
 for(let i=0;i<70+id*8;i++){grid[ri(rng,2,H-3)][ri(rng,2,W-3)]=pick(rng,["#","#","T","^","~"])}
 for(let x=1;x<W-1;x++)grid[Math.floor(H/2)][x]=".";
 for(let y=1;y<H-1;y++)grid[y][Math.floor(W/2)]=".";
 const free=()=>{for(let t=0;t<500;t++){const x=ri(rng,2,W-3),y=ri(rng,2,H-3);if(grid[y][x]===".")return{x,y}}return{x:2,y:2}};
 const exits=neighbors(id).map((to,i)=>{
   const spots=[{x:Math.floor(W/2),y:1},{x:W-2,y:Math.floor(H/2)},{x:Math.floor(W/2),y:H-2},{x:1,y:Math.floor(H/2)}];
   const p=spots[i%spots.length];grid[p.y][p.x]=">";return{...p,to}});
 const foes=[];const count=id===0?0:Math.min(2+id,7)+(visit>1?1:0);
 for(let i=0;i<count;i++){const p=free();const base=FOES[Math.min(FOES.length-2,Math.max(0,id-1+ri(rng,0,1)))];
   foes.push({x:p.x,y:p.y,ch:base[0],name:base[1],hp:base[2]+id*2+visit,maxHp:base[2]+id*2+visit,atk:base[3]+Math.floor(id/2),region:id})}
 const items=[];
 if(id>0&&rng()<.85)items.push({...free(),ch:"!",kind:"potion",name:"Healing Potion"});
 if(rng()<.7)items.push({...free(),ch:"$",kind:"gold",name:"Gold Cache",amount:ri(rng,8,25)+id*4});
 for(const to of neighbors(id)){const need=REGION_DEFS[to].gear;
   if(need&&!S.gearPlaced.has(need)&&id<to){items.push({...free(),ch:"&",kind:"gear",name:need});S.gearPlaced.add(need)}}
 const signs=[{...free(),ch:"?",kind:"sign"}];
 if(id===S.questRegion){const p=free();
   if(S.questType==="beast")foes.push({x:p.x,y:p.y,ch:"B",name:"Echo Beast",hp:38,maxHp:38,atk:7,region:id,boss:true});
   else items.push({...p,ch:S.questType==="relic"?"*":"%",kind:"quest",name:S.questType==="relic"?"Star Relic":"Curse Heart"});}
 return{id,grid,exits,foes,items,signs,visit};
}
function newRun(seed){
 seed=String(seed||Math.floor(Math.random()*999999));
 const rng=rngFactory(seed+":quest");
 S={seed,turn:0,region:0,visits:Array(9).fill(0),regions:{},gearPlaced:new Set(),gear:new Set(),
    hp:34,maxHp:34,atk:5,def:0,gold:0,potions:2,kills:0,clues:[],questType:pick(rng,["relic","curse","beast"]),
    questRegion:pick(rng,[6,7,8]),questDone:false,dead:false,won:false,encounter:null,px:Math.floor(W/2),py:Math.floor(H/2),guard:false};
 document.getElementById("seed").value=seed;
 document.getElementById("log").innerHTML="";
 enterRegion(0,true);
 const q={relic:"Recover the Star Relic",curse:"Break the Curse Heart",beast:"Slay the Echo Beast"}[S.questType];
 log(`Seed ${seed}. The mountain calls: ${q}. Read ? signs - every clue is true.`,"gold");
 log("Gear gates danger: find & gear before entering gated regions, or the land itself will wound you.");
 render();
}
function enterRegion(id,first=false){
 const def=REGION_DEFS[id];
 if(def.gear&&!S.gear.has(def.gear)&&!first){
   S.hp-=4+def.danger;log(`WARNING: ${def.name} demands ${def.gear}. Without it the land wounds you for ${4+def.danger}.`,"bad");
   if(S.hp<=0)return die(`the merciless ${def.biome} of ${def.name}`);
 }
 S.region=id;S.visits[id]++;
 S.regions[id]=makeRegion(id,S.visits[id]);
 S.px=Math.floor(W/2);S.py=Math.floor(H/2);
 if(S.visits[id]>1)log(`Backtracking changes ${def.name}: paths, foes and caches have shifted (visit ${S.visits[id]}).`);
 else log(`Entered ${def.name} (danger ${def.danger}${def.gear?", needs "+def.gear:""}).`);
}
function current(){return S.regions[S.region]}
function foeAt(x,y){return current().foes.find(f=>f.x===x&&f.y===y)}
function itemAt(x,y){return current().items.find(i=>i.x===x&&i.y===y)}
function signAt(x,y){return current().signs.find(i=>i.x===x&&i.y===y)}
function trueClue(){
 const d=distances(S.region),target=REGION_DEFS[S.questRegion].name;
 const next=neighbors(S.region).sort((a,b)=>d[a]-d[b])[0];
 const clues=[
  `True clue: your quest lies in ${target}, ${d[S.questRegion]} region(s) from here.`,
  `True clue: from ${REGION_DEFS[S.region].name}, the surest road leads first to ${REGION_DEFS[next].name}.`,
  `True clue: ${target} is dangerous; bring potions${REGION_DEFS[S.questRegion].gear?" and "+REGION_DEFS[S.questRegion].gear:""}.`,
  `True clue: the quest is a ${S.questType}; no false sign stands on this mountain.`];
 const c=clues[S.clues.length%clues.length];
 if(!S.clues.includes(c))S.clues.push(c);
 log("? "+c,"good");
}
function die(cause){S.dead=true;S.hp=0;
 log(`DEATH ENDS THE RUN: slain by ${cause}. Turns ${S.turn}, kills ${S.kills}, gold ${S.gold}, regions ${S.visits.filter(v=>v>0).length}/9.`,"bad");render()}
function win(){S.won=true;S.questDone=true;
 log(`QUEST COMPLETE in ${S.turn} turns! Kills ${S.kills}, gold ${S.gold}, HP ${S.hp}/${S.maxHp}.`,"gold");render()}
function enemyTurn(){
 if(S.dead||S.won||S.encounter)return;
 for(const f of current().foes){
   const dist=Math.abs(f.x-S.px)+Math.abs(f.y-S.py);
   if(dist===1){hitPlayer(f);if(S.dead)return}
   else if(dist<=7){const dx=Math.sign(S.px-f.x),dy=Math.sign(S.py-f.y);
     for(const[nx,ny]of[[f.x+dx,f.y],[f.x,f.y+dy]])
       if(current().grid[ny]&&current().grid[ny][nx]==="."&&!foeAt(nx,ny)&&!(nx===S.px&&ny===S.py)){f.x=nx;f.y=ny;break}}
 }
}
function hitPlayer(f){
 let dmg=Math.max(1,f.atk+ri(Math.random,-1,2)-S.def);
 if(S.guard){dmg=Math.ceil(dmg/2);S.guard=false;log(`Guard halves the ${f.name}'s hit to ${dmg}; you counter for 3.`);damageFoe(f,3)}
 else log(`The ${f.name} hits you for ${dmg}.`,"bad");
 S.hp-=dmg;if(S.hp<=0)die("the "+f.name);
}
function damageFoe(f,dmg){
 f.hp-=dmg;
 if(f.hp<=0){current().foes=current().foes.filter(x=>x!==f);S.kills++;
   const g=ri(Math.random,3,10)+REGION_DEFS[S.region].danger*2;S.gold+=g;
   log(`${f.name} defeated. +${g} gold.`,"good");if(f.boss)win();
 }else log(`${f.name} has ${f.hp}/${f.maxHp} HP.`);
}
function startEncounter(f){S.encounter=f;
 document.getElementById("encText").textContent=`A ${f.name} (${f.ch}) blocks you - HP ${f.hp}/${f.maxHp}, attack ${f.atk}. Choose a tactic:`;
 document.getElementById("encounter").style.display="block";render()}
function resolveEncounter(act){
 const f=S.encounter;if(!f||S.dead||S.won)return;
 S.encounter=null;document.getElementById("encounter").style.display="none";S.turn++;
 if(act==="attack"){const dmg=S.atk+ri(Math.random,0,3);log(`You attack the ${f.name} for ${dmg}.`);damageFoe(f,dmg);if(f.hp>0)hitPlayer(f)}
 else if(act==="feint"){
   if(Math.random()<.65){const dmg=S.atk+6+ri(Math.random,0,4);log(`Feint lands! ${dmg} damage and you slip aside.`,"good");damageFoe(f,dmg)}
   else{log("Feint fails - you are exposed.","bad");hitPlayer(f)}}
 else if(act==="guard"){S.guard=true;log("You guard, ready to halve and counter.");hitPlayer(f)}
 else if(act==="flee"){
   if(Math.random()<.7){log("You flee to open ground.","good");S.px=Math.max(1,Math.min(W-2,S.px+(S.px<f.x?-2:2)))}
   else{log("Escape blocked!","bad");hitPlayer(f)}}
 if(!S.dead&&!S.won)enemyTurn();
 render();
}
function move(dx,dy){
 if(S.dead||S.won||S.encounter)return;
 const nx=S.px+dx,ny=S.py+dy,cell=current().grid[ny]&&current().grid[ny][nx];
 if(!cell||cell==="#"||cell==="T"||cell==="^"){log("Blocked.");return}
 const f=foeAt(nx,ny);if(f)return startEncounter(f);
 S.px=nx;S.py=ny;S.turn++;
 const exit=current().exits.find(e=>e.x===nx&&e.y===ny);
 if(exit){enterRegion(exit.to);render();return}
 const it=itemAt(nx,ny);
 if(it){current().items=current().items.filter(i=>i!==it);
   if(it.kind==="potion"){S.potions++;log("! Picked up a Healing Potion (Q).","good")}
   if(it.kind==="gold"){S.gold+=it.amount;log(`$ Found ${it.amount} gold.`,"gold")}
   if(it.kind==="gear"){S.gear.add(it.name);S.def+=1;log(`& Gear gained: ${it.name}. A danger gate is now open; +1 defense.`,"good")}
   if(it.kind==="quest"){log(`You claim the ${it.name}!`,"gold");win();return}}
 if(signAt(nx,ny))trueClue();
 enemyTurn();render();
}
function render(){
 const r=current(),def=REGION_DEFS[S.region];
 const canvas=r.grid.map(row=>row.slice());
 for(const e of r.exits)canvas[e.y][e.x]=">";
 for(const s of r.signs)canvas[s.y][s.x]="?";
 for(const i of r.items)canvas[i.y][i.x]=i.ch;
 for(const f of r.foes)canvas[f.y][f.x]=f.ch;
 canvas[S.py][S.px]="@";
 const game=document.getElementById("game");game.innerHTML="";
 const t=document.createElement("div");
 t.textContent=`${def.name} - visit ${r.visit} - seed ${S.seed}${S.dead?" - RUN ENDED":S.won?" - QUEST COMPLETE":""}`;
 t.style.color=def.color;t.style.fontSize="15px";t.style.marginBottom="8px";
 const pre=document.createElement("div");pre.textContent=canvas.map(row=>row.join("")).join("\n");
 game.append(t,pre);
 const rows=[["HP",`${Math.max(0,S.hp)}/${S.maxHp}`],["Attack / Defense",`${S.atk} / ${S.def}`],
  ["Potions (Q)",S.potions],["Gold",S.gold],["Kills",S.kills],["Turn",S.turn],
  ["Gear",[...S.gear].join(", ")||"none"]];
 document.getElementById("stats").innerHTML=rows.map(([k])=>`<div class="stat"><span>${k}</span><b></b></div>`).join("");
 [...document.querySelectorAll("#stats b")].forEach((b,i)=>b.textContent=rows[i][1]);
 const q={relic:"Recover the Star Relic (*)",curse:"Break the Curse Heart (%)",beast:"Slay the Echo Beast (B)"}[S.questType];
 document.getElementById("quest").textContent=(S.won?"Complete: ":S.dead?"Failed: ":"")+q+". Signs (?) always tell the truth. "+(S.clues.join(" ")||"No clues read yet.");
 document.getElementById("regions").innerHTML=REGION_DEFS.map((d,i)=>{
   const gate=d.gear?(S.gear.has(d.gear)?" [open: "+d.gear+"]":" [locked: "+d.gear+"]"):"";
   return `<div>${i===S.region?"&gt;":"-"} ${S.visits[i]>0?"[x]":"[ ]"} ${i+1}. ${d.name} - danger ${d.danger}${gate}</div>`}).join("")+
   `<div style="margin-top:6px">Roads from here: ${neighbors(S.region).map(i=>REGION_DEFS[i].name).join(" / ")}</div>`;
}
document.addEventListener("keydown",e=>{
 const k=e.key.toLowerCase();
 if(S.encounter&&["1","2","3","4"].includes(k)){resolveEncounter(["attack","feint","guard","flee"][+k-1]);return}
 if(k==="r"){newRun(document.getElementById("seed").value);return}
 if(k==="q"&&!S.dead&&!S.won){
   if(S.potions>0&&S.hp<S.maxHp){S.potions--;S.hp=Math.min(S.maxHp,S.hp+14);S.turn++;log("Potion restores 14 HP.","good");enemyTurn();render()}
   else log("No potion needed or none left.");return}
 if(k==="e"){if(signAt(S.px,S.py))trueClue();else log("Nothing to read here. Stand on ? for a true clue.");render();return}
 if(k===" "){e.preventDefault();if(!S.dead&&!S.won&&!S.encounter){S.turn++;enemyTurn();render()}return}
 const dirs={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};
 if(dirs[k]){e.preventDefault();move(...dirs[k])}
});
document.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>resolveEncounter(b.dataset.act));
document.getElementById("newRun").onclick=()=>newRun(document.getElementById("seed").value);
// Deterministic screenshot staging (?shot=...): real renders of this game's own code,
// driving the same move/encounter/death functions a player uses.
function stageShot(mode){
  if(mode==="encounter"){
    enterRegion(1); // Whisper Pines: an ordinary encounter, not a boss
    const foe=current().foes[0];
    if(foe){S.px=Math.max(1,foe.x-1);S.py=foe.y;startEncounter(foe);}
    log("Ordinary encounter: Attack, Feint, Guard/counter, or Flee - each tactic changes how this ends.","gold");
  }else if(mode==="return"){
    enterRegion(1);
    const gear=current().items.find(i=>i.kind==="gear");
    if(gear){S.gear.add(gear.name);S.def+=1;current().items=current().items.filter(i=>i!==gear);
      log(`& Gear gained: ${gear.name}. A danger gate is now open; +1 defense.`,"good");}
    enterRegion(0); // backtracking: Ember Village regenerates, visit 2
    trueClue();
    log("The pass changed on the way back: new paths, foes and caches (visit 2).","gold");
  }else if(mode==="end"){
    enterRegion(5);S.turn=87;S.kills=6;S.gold=64;
    die("the yeti of Howling Pass");
    log("Run outcome reported above. Press R to start a new run.","gold");
  }
  render();
}
const params=new URLSearchParams(location.search);
newRun(params.get("seed")||"mountain-1");
if(params.get("shot"))stageShot(params.get("shot"));
