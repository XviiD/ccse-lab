const key = "ccse-r82-en-v2";
const app = document.querySelector("main");
const clock = document.querySelector("#clock");
const dialog = document.querySelector("dialog");
let exam = JSON.parse(localStorage.getItem(key));
let filter = "Alla";

function shuffle(items) {
  const arr = [...items];
  for (let i=arr.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]] = [arr[j],arr[i]];
  }
  return arr;
}

function start() {
  const n = Number(document.querySelector("input:checked").value);
  exam = {
    end: Date.now()+(n===100 ? 90*60000 : n*90000), index:0, page:"question",
    items: shuffle(bank.keys()).slice(0,n).map(id=>({
      id, order:shuffle(bank[id][2].keys()), answers:[], flag:false
    }))
  };
  filter="Alla";
  render();
}

function home() {
  return `<article><section class="hero"><div><small>Certifieringsträning</small>
    <h1>CCSE R82</h1><p>Check Point Certified Security Expert</p></div>
    <img src="/static/shield.svg" alt=""></section>
    <section><h2>Välj övningsprov · ${bank.length} frågor på engelska</h2>
    <div class="row modes">${[100,20,5].map((n,i)=>`<label><input type="radio" name="mode" value="${n}" ${i?"":"checked"}>
    <span><b>${["Provsimulering","Standardprov","Kortprov"][i]}</b><span class="muted">${n} frågor &nbsp;·&nbsp; ${["90 min","30 min","7 min 30 s"][i]}</span></span></label>`).join("")}</div>
    <p>Du kan flagga frågor och ändra svar fram till inlämning. När tiden är slut rättas provet automatiskt. Därefter får du facit och förklaringar.</p>
    <div class="row end"><span class="muted">Övningsmål <b>70 %</b> &nbsp;·&nbsp; Svaren sparas i webbläsaren</span>
    <button class="primary" onclick="start()">Starta provet &nbsp; →</button></div></section></article>
    <aside>Fristående övningsprov med egna frågor. Ingen koppling till Check Point eller Pearson VUE.</aside>`;
}

const complete = item => item.answers.length===bank[item.id][3];
const correct = item => complete(item) && item.answers.every(a=>a<bank[item.id][3]);
function go(i) {
  exam.page=i===undefined?"review":"question";
  if(i!==undefined) exam.index=i;
  render();
}
function choose(a) {
  const item=exam.items[exam.index];
  const count=bank[item.id][3];
  if(item.answers.includes(a)) item.answers=item.answers.filter(x=>x!==a);
  else if(count===1) item.answers=[a];
  else if(item.answers.length<count) item.answers.push(a);
  render(false);
  document.getElementById("a"+a)?.focus({preventScroll:true});
}
function question() {
  const {items,index:i}=exam;
  const item=items[i];
  const [,prompt,choices,n]=bank[item.id];
  const last=i===items.length-1;
  return `<article lang="sv"><div class="bar"><div style="width:${100*(i+1)/items.length}%"></div></div>
  <section><div class="row"><small>Fråga ${i+1} av ${items.length}</small>
  <button class="${item.flag?"active":""}" aria-pressed="${item.flag}" onclick="exam.items[exam.index].flag=!exam.items[exam.index].flag;render(false)">⚑ &nbsp;${item.flag?"Flaggad":"Flagga för granskning"}</button></div>
  <h2 lang="en" style="margin-top:32px">${prompt}</h2><p>Välj ${n===1?"ett":"två"} svar.</p>
  ${item.order.map((a,j)=>`<label lang="en"><input id="a${a}" name="answer" type="${n===1?"radio":"checkbox"}"
  ${item.answers.includes(a)?"checked":n>1&&complete(item)?"disabled":""} onchange="choose(${a})">
  <b>${"ABCD"[j]}.</b> ${choices[a]}</label>`).join("")}
  <button onclick="exam.items[exam.index].answers=[];render(false)">Rensa svar</button></section></article>
  <footer><button onclick="go()">Översikt</button><button ${i?"":"disabled"} onclick="go(${i-1})">← Föregående</button>
  <button class="primary" onclick="go(${last?"":i+1})">${last?"Granska":"Nästa"} →</button></footer>`;
}

function review() {
  const tests={"Alla":()=>true,"Ofullständiga":x=>!complete(x),"Flaggade":x=>x.flag};
  const items=exam.items;
  return `<article><section><h2>Granska provet</h2><p>Välj en fråga för att gå tillbaka och ändra ditt svar.</p>
  <div class="row">${Object.keys(tests).map(f=>`<button class="${f===filter?"active":""}" onclick="filter='${f}';render()">${f} (${items.filter(tests[f]).length})</button>`).join("")}</div>
  <div class="list end">${items.map((x,i)=>tests[filter](x)?`<button class="row" onclick="go(${i})">Fråga ${i+1}
  ${x.flag?'<span class="flag">⚑ Flaggad</span>':""}<span>${complete(x)?"Besvarad":x.answers.length?"Delvis besvarad":"Obesvarad"} ›</span></button>`:"").join("")||"Inga frågor i urvalet."}</div></section></article>
  <footer><button onclick="go(exam.index)">← Tillbaka</button><button class="primary" onclick="confirmEnd()">Lämna in</button></footer>`;
}
function confirmEnd() {
  const n=exam.items.filter(x=>!complete(x)).length;
  document.querySelector("#warning").textContent=(n?n+" ofullständiga svar ger noll poäng. ":"Alla frågor är besvarade. ")+"Efter inlämning kan du inte ändra svaren.";
  dialog.showModal();
}
dialog.onclose=()=>{
  if(dialog.returnValue==="finish" && exam?.page==="review"){
    exam.page="result";
    render();
  }
  dialog.returnValue="";
};
function result() {
  const items=exam.items;
  const score=items.filter(correct).length;
  const pct=100*score/items.length;
  return `<article><section><small>${exam.expired?"Tiden är slut":"Provet är inlämnat"}</small>
  <h1>${pct} %</h1><p>${score} av ${items.length} rätt · ${pct>=70?"Du nådde övningsmålet på 70 %.":"Övningsmålet är 70 %."}</p>
  <button class="primary" onclick="exam=null;render()">Nytt prov</button>
  <h2 class="end">Facit och förklaringar</h2>
  ${items.map((x,i)=>{
    const [topic,prompt,choices,n,why]=bank[x.id];
    const ok=correct(x);
    return `<details><summary>${i+1}. ${topic} · ${ok?'<span class="good">Rätt</span>':'<span class="bad">Fel</span>'} ${x.flag?"⚑":""}</summary>
    <h3 lang="en">${prompt}</h3><p>Ditt svar — ${x.answers.map(a=>choices[a]).join(" / ")||"Obesvarad"}</p>
    <b>Rätt svar — ${choices.slice(0,n).join(" / ")}</b><p lang="en">${why}</p></details>`;
  }).join("")}</section></article>`;
}
function tick() {
  if(!exam||exam.page==="result"){clock.textContent="";return;}
  const t=Math.ceil((exam.end-Date.now())/1000);
  if(t<=0){
    exam.expired=true;
    exam.page="result";
    dialog.close();
    render();
    return;
  }
  clock.textContent="Tid kvar "+Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
}
function render(scroll=true) {
  localStorage.setItem(key,JSON.stringify(exam));
  app.innerHTML=exam?({question,review,result})[exam.page]():home();
  if(scroll) window.scrollTo(0,0);
  tick();
}
document.addEventListener("click",event=>{
  if(exam && exam.page!=="result" && Date.now()>=exam.end){
    event.preventDefault();
    event.stopPropagation();
    tick();
  }
},true);
document.querySelector("#full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
if(!document.fullscreenEnabled) document.querySelector("#full").hidden=true;
window.addEventListener("storage",e=>{if(e.key===key) location.reload();});
setInterval(tick,250);
render();
