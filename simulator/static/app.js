const key = storagePrefix+"-en-v2";
const app = document.querySelector("main");
const clock = document.querySelector("#clock");
const dialog = document.querySelector("dialog");
let exam = JSON.parse(localStorage.getItem(key));
const help=document.querySelector("#help");
const notes=document.querySelector("#notes");
const pad=notes.querySelector("textarea");
let hiddenTime=false;
pad.oninput=()=>{
  exam.notes=pad.value;
  localStorage.setItem(key,JSON.stringify(exam));
};
clock.onclick=()=>{hiddenTime=!hiddenTime;tick();};

function shuffle(items) {
  const arr = [...items];
  for (let i=arr.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]] = [arr[j],arr[i]];
  }
  return arr;
}

function start() {
  const mode=document.querySelector("input:checked").value;
  const n=mode==="comparison" ? 50 : Number(mode);
  exam = {
    end: Date.now()+(n===100 || n===50 ? n*54000 : n*90000), index:0, page:"question",
    items: selectQuestions(mode==="comparison" ? mode : n).map(id=>({
      id, order:shuffle(bank[id][2].keys()), answers:[], flag:false
    }))
  };
  hiddenTime=false;
  render();
}

function home() {
  const sizes=cces ? [40,20,5] : [100,50,20,5];
  const titles=cces ? ["Full Exam","Practice Test","Quick Test"] : ["Full Exam","Hard Mode","Practice Test","Quick Test"];
  const durations=cces ? ["60 min","30 min","7 min 30 s"] : ["90 min","45 min","30 min","7 min 30 s"];
  return `<article><section class="hero"><div><small>Practice Exam · ${cces?"156-536":"156-315.82"}</small>
    <h1>${cces?"CCES R81.20":"CCSE R82"}</h1><p>Check Point Certified ${cces?"Harmony Endpoint Specialist":"Security Expert"}</p></div>
    <img src="/static/shield.svg" alt=""></section>
    <section><div class="row"><h2>Select an exam</h2><button onclick="practiceSetup()">Targeted Practice</button> <button onclick="showHistory()">Exam History</button></div>
    <div class="row modes">${sizes.map((n,i)=>`<label><input type="radio" name="mode" value="${n}" ${i?"":"checked"}>
    <span><b>${titles[i]}</b><span class="muted">${n} questions &nbsp;·&nbsp; ${durations[i]}</span></span></label>`).join("")}</div>
    ${cces?"":`<label class="specialist"><input type="radio" name="mode" value="comparison">
      <span><b>Maestro vs ElasticXL</b><br><span class="muted">50 questions · 45 min · Hard and Expert · Separate from Full Exam</span></span></label>`}
    <p>${bank.length} questions · ${cces?"Practice settings only. Timing, question counts and target score are unofficial.":"Hard Mode uses only Hard and Expert cases."} You can flag questions and change answers before submitting. When time runs out, your answers are submitted automatically.</p>
    <div class="row end"><span class="muted">${cces?"Practice target":"Passing score"} <b>70%</b> &nbsp;·&nbsp; Progress saved in SQLite</span>
    <button class="primary" onclick="start()">Begin Exam &nbsp; →</button></div></section></article>
    <aside><a href="${cces?"/":"/cces/"}">Switch to ${cces?"CCSE R82":"CCES R81.20"}</a> · Independent practice exam. Not affiliated with Check Point or Pearson VUE.</aside>`;
}

const complete = item => item.answers.length===bank[item.id][3];
const correct = item => complete(item) && item.answers.every(a=>a<bank[item.id][3]);
function go(i) {
  if(i===undefined) delete exam.queue;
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
const groups = {
  All: () => true,
  Incomplete: item => !complete(item),
  Flagged: item => item.flag
};

function reviewGroup(name) {
  exam.queue = exam.items.flatMap((item,i)=>groups[name](item)?[i]:[]);
  go(exam.queue[0]);
}

function question() {
  const {items,index:i,queue}=exam;
  const item=items[i];
  const [,prompt,choices,n]=bank[item.id];
  const pos=queue ? queue.indexOf(i) : i;
  const last=pos===(queue || items).length-1;
  const prev=queue ? queue[pos-1] : i-1;
  const next=queue ? queue[pos+1] : i+1;
  return `<nav><button onclick="help.showModal()">ⓘ Help</button>
    <button onclick="notes.showModal()">✎ Notepad</button>
    <button id="flag" aria-pressed="${item.flag}" onclick="toggleFlag()">⚑ <u>F</u>lag for Review</button></nav>
    <section class="paper">
    ${bank[item.id][0]===comparison?"<small>Maestro vs ElasticXL</small>":""}
    ${exhibit(item.id)}<h2 tabindex="-1">${prompt}</h2><p>Select ${n===1?"one answer":"two answers"}.</p>
    ${item.order.map((a,j)=>`<label><input id="a${a}" name="answer" type="${n===1?"radio":"checkbox"}"
    ${item.answers.includes(a)?"checked":n>1&&complete(item)?"disabled":""} onchange="choose(${a})">
    <b>${"ABCD"[j]}.</b> <span>${choices[a]}</span></label>`).join("")}
    <button class="clear" onclick="exam.items[exam.index].answers=[];render(false)">Clear Selection</button>
    </section>
    <footer><button onclick="go()">☷ <u>R</u>eview</button>
    <button id="prev" ${pos?"":"disabled"} onclick="go(${prev})">◀ <u>P</u>revious</button>
    <button id="next" class="primary" onclick="go(${last?"":next})">${last?"Review Screen":"<u>N</u>ext"} ▶</button></footer>`;
}

function toggleFlag() {
  const item=exam.items[exam.index];
  item.flag=!item.flag;
  render(false);
  document.querySelector("#flag").focus({preventScroll:true});
}

function review() {
  const items=exam.items;
  return `<nav><button onclick="help.showModal()">ⓘ Help</button>
    <button onclick="notes.showModal()">✎ Notepad</button></nav>
    <section class="review">
    <h2 tabindex="-1">Review Screen</h2>
    <p>Select a question to change your answer, or choose a group below to review in sequence.</p>
    <div class="group">${Object.keys(groups).map(name=>{
      const count=items.filter(groups[name]).length;
      return `<button ${count?"":"disabled"} onclick="reviewGroup('${name}')">Review ${name} (${count})</button>`;
    }).join("")}</div>
    <div class="list"><div class="columns"><b>Question</b><b>Status</b><b>Flag</b></div>
    ${items.map((x,i)=>`<button class="columns" onclick="go(${i})"><span>Question ${i+1}</span>
    <span>${complete(x)?"Complete":x.answers.length?"Incomplete":"Unanswered"}</span>
    <span class="flag">${x.flag?"⚑ Flagged":""}</span></button>`).join("")}</div></section>
    <footer><button onclick="go(exam.index)">◀ Back to Exam</button>
    <button class="primary" onclick="confirmEnd()">End Exam ▶</button></footer>`;
}
function confirmEnd() {
  const n=exam.items.filter(x=>!complete(x)).length;
  document.querySelector("#warning").textContent=(n ? `Incomplete questions: ${n}. These receive no credit. ` : "All questions are complete. ")+"Once you end the exam, you cannot change your answers.";
  dialog.showModal();
}
dialog.onclose=()=>{
  if(dialog.returnValue==="finish" && exam?.page==="review"){
    exam.finished=exam.expired ? exam.end : Date.now();
    exam.page="result";
    render();
  }
  dialog.returnValue="";
};
function result() {
  const items=exam.items;
  const score=items.filter(correct).length;
  const pct=100*score/items.length;
  return `<article><section><small>${exam.expired?"Time expired":"Exam submitted"}</small>
  <h1>${pct}%</h1><p>${score} of ${items.length} correct · ${pct>=70?"Pass":"Fail"} · ${cces?"Practice target":"Passing score"} 70%</p>
  <button class="primary" onclick="exam=null;render()">New Exam</button>
  <button onclick="practiceSetup()">Targeted Practice</button> <button onclick="showHistory()">Exam History</button>
  ${items.length===fullSize?readiness(attempts()):""}
  <h2 class="end">Topic Performance · This Exam</h2>
  ${breakdown(attempts().filter(row=>row.end===exam.end))}
  <h2 class="end">Answer Review</h2>
  ${items.map((x,i)=>{
    const [topic,prompt,choices,n,why]=bank[x.id];
    const ok=correct(x);
    return `<details><summary>${i+1}. ${topic} · ${ok?'<span class="good">Correct</span>':'<span class="bad">Incorrect</span>'} ${x.flag?"⚑":""}</summary>
    ${exhibit(x.id)}<h3 lang="en">${prompt}</h3><p>Your answer — ${x.answers.map(a=>choices[a]).join(" / ")||"Unanswered"}</p>
    <b>Correct answer — ${choices.slice(0,n).join(" / ")}</b><p lang="en">${why}</p>${reference(x.id)}</details>`;
  }).join("")}</section></article>`;
}
function tick() {
  if(!exam||exam.page==="result"){clock.textContent="";return;}
  const t=Math.ceil((exam.end-Date.now())/1000);
  if(t<=0){
    exam.expired=true;
    exam.finished=exam.expired ? exam.end : Date.now();
    exam.page="result";
    document.querySelectorAll("dialog[open]").forEach(d=>d.close());
    render();
    return;
  }
  const time=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,"0")).join(":");
  clock.textContent=hiddenTime?"Show Time":"◷ Time Remaining "+time;
}
async function render(scroll=true) {
  const active=exam && exam.page!=="result";
  document.body.classList.toggle("testing",Boolean(active));
  if(exam?.page==="result") {
    delete exam.notes;
    if (!attempts().some(row=>row.end===exam.end)) {
      // Keep a recoverable draft until the transaction has committed.
      localStorage.setItem(key,JSON.stringify(exam));
      app.innerHTML="<section>Saving results…</section>";
      try {
        await syncProgress({action:"exam",end:exam.end,finished:exam.finished||exam.end,
          expired:exam.expired,items:exam.items.map(({id,answers})=>({id,answers}))});
      } catch (error) {
        showSyncError(error);
        return;
      }
    }
    localStorage.removeItem(key);
  }
  pad.value=exam?.notes || "";
  document.querySelector("#counter").textContent=!active?"":exam.page==="review"?"Review Screen":`Question ${exam.index+1} of ${exam.items.length}`;
  if (active) localStorage.setItem(key,JSON.stringify(exam));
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
document.addEventListener("keydown",event=>{
  if(exam?.page!=="question" || document.querySelector("dialog[open]") || event.repeat || event.ctrlKey || event.metaKey) return;
  const k=event.key.toLowerCase();
  const target=event.altKey ? {n:"#next",p:"#prev",f:"#flag",r:"footer button"}[k] : null;
  if(target) {
    event.preventDefault();
    document.querySelector(target).click();
  } else if(!event.altKey && /^[a-d]$/.test(k)) {
    document.querySelectorAll(".paper input")[k.charCodeAt(0)-97].click();
  }
});
loadProgress().then(async ()=>{
  if (exam?.page==="result") await render();
  if (drill && (!exam || exam.page==="result")) practiceView();
  else if (exam?.page!=="result") await render();
  setInterval(tick,250);
}).catch(showSyncError);
