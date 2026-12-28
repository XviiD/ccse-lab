// Use prompt text rather than array indexes so reordering the bank is safe.
const missedKey = storagePrefix+"-missed-v1";
const practiceKey = storagePrefix+"-practice-v1";
let drill = JSON.parse(localStorage.getItem(practiceKey));

function missedQuestions() {
  return new Set(progressData.missed);
}

function practiceSetup() {
  const missed = missedQuestions();
  const count = bank.filter(row=>missed.has(row[1])).length;
  app.innerHTML = `<article><section>
    <div class="row"><small>Untimed practice</small><button onclick="render()">← Back</button></div>
    <h1>Targeted Practice</h1>
    <p>Get feedback after each answer. Practice does not affect your exam scores.</p>
    <form id="practiceForm">
      <label><input type="checkbox" name="missed">Previously incorrect only (${count})</label>
      <p class="muted">Correct answers remove questions from this list. Skipped questions are ignored. Older exam summaries cannot identify individual mistakes.</p>
      <h2>Topics</h2><p>Choose one or more topics. Leave all unchecked to include every topic.</p>
      <div class="topicChoices">${topics.map((topic,i)=>`<label><input type="checkbox" name="area" value="${i}">${topic}</label>`).join("")}</div>
      <label class="scope">Difficulty
        <select name="level"><option value="">All levels</option>
          ${["Easy","Medium","Hard","Expert"].map(level=>`<option>${level}</option>`).join("")}</select>
      </label>
      <label class="scope">Session length
        <select name="limit">${[5,10,20,0].map(n=>`<option value="${n}" ${n===10?"selected":""}>${n?"Up to "+n:"All matching questions"}</option>`).join("")}</select>
      </label>
      <div class="row end"><output aria-live="polite"></output><button class="primary">Start Practice →</button></div>
    </form></section></article>`;
  const form=document.querySelector("#practiceForm");
  function selection() {
    const data=new FormData(form);
    const areas=data.getAll("area").map(i=>topics[i]);
    return [...bank.keys()].filter(id=>
      (!data.get("level") || bank[id][5].level===data.get("level")) &&
      (!areas.length || areas.includes(bank[id][0])) &&
      (!data.has("missed") || missed.has(bank[id][1])));
  }
  form.onchange=()=>{
    const size=selection().length;
    form.querySelector("output").textContent=size ? `Matching questions: ${size}` : "No matching questions. Try another filter.";
    form.querySelector("button").disabled=!size;
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const pool=selection();
    if (!pool.length) return;
    const limit=Number(form.elements.limit.value) || pool.length;
    drill={ids:shuffle(pool).slice(0,limit), index:0, right:0};
    nextPractice();
  };
  form.onchange();
  window.scrollTo(0,0);
}

function nextPractice() {
  const id=drill.ids[drill.index];
  drill.item={id,answers:[],order:shuffle(bank[id][2].keys())};
  drill.checked=false;
  practiceView();
}

function savePractice() {
  localStorage.setItem(practiceKey,JSON.stringify(drill));
}

function practiceView() {
  savePractice();
  const item=drill.item;
  const [topic,prompt,choices,n,why]=bank[item.id];
  const last=drill.index===drill.ids.length-1;
  app.innerHTML=`<article><section>
    <div class="row"><small>Practice · ${drill.index+1} of ${drill.ids.length}</small>
    <button onclick="endPractice()">End Practice</button></div>
    <p>${topic} · ${bank[item.id][5].level}</p>${exhibit(item.id)}<h2>${prompt}</h2><p>Select ${n===1?"one answer":"two answers"}.</p>
    ${item.order.map((a,j)=>`<label><input type="${n===1?"radio":"checkbox"}" name="response" value="${a}"
      ${item.answers.includes(a)?"checked":""} ${drill.checked?"disabled":""}>
      <b>${"ABCD"[j]}.</b> ${choices[a]}</label>`).join("")}
    ${drill.checked ? `<div class="advice" role="status"><b class="${correct(item)?"good":"bad"}">${correct(item)?"Correct":"Incorrect"}</b>
      <p>Correct answer: ${choices.slice(0,n).join(" / ")}</p>${why}${reference(item.id)}</div>
      <button class="primary" onclick="${last?"endPractice()":"drill.index++;nextPractice()"}">${last?"Finish Practice":"Next Question →"}</button>`
      : '<button id="checkAnswer" class="primary">Check Answer</button>'}
  </section></article>`;
  if (!drill.checked) {
    const inputs=[...app.querySelectorAll("input")];
    const check=app.querySelector("#checkAnswer");
    function update() {
      item.answers=inputs.filter(input=>input.checked).map(input=>Number(input.value));
      for (const input of inputs) input.disabled=n>1 && complete(item) && !input.checked;
      check.disabled=!complete(item);
      savePractice();
    }
    inputs.forEach(input=>input.onchange=update);
    update();
    check.onclick=async ()=>{
      app.inert=true;
      try {
        await syncProgress({action:"practice",items:[item]});
      } catch (error) {
        showSyncError(error);
        return;
      } finally {
        app.inert=false;
      }
      drill.checked=true;
      if (correct(item)) drill.right++;
      practiceView();
      app.querySelector(".advice").scrollIntoView({block:"nearest"});
    };
    window.scrollTo(0,0);
  }
}

function endPractice() {
  const missedQuestionsForSummary=missedQuestions();
  const checked=drill.index+Number(drill.checked);
  app.innerHTML=`<article><section><small>Targeted Practice</small><h1>Practice Summary</h1>
    <p>${drill.right} of ${checked} checked answers correct. Questions left to retry: ${bank.filter(row=>missedQuestionsForSummary.has(row[1])).length}.</p>
    <div class="row"><button onclick="render()">Back</button><button class="primary" onclick="practiceSetup()">Practice Again</button></div>
    </section></article>`;
  drill=null;
  localStorage.removeItem(practiceKey);
  window.scrollTo(0,0);
}
