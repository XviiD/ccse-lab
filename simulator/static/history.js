// Store counts at submission so future edits to the question bank cannot rescore history.
const cces = typeof location !== "undefined" && location.pathname === "/cces/";
const storagePrefix = cces ? "cces-r8120" : "ccse-r82";
const fullSize = cces ? 40 : 100;
const historyKey = storagePrefix+"-history-v1";
const comparison = "Maestro vs ElasticXL";
const topics = [...new Set(bank.map(row => row[0]))];

let progressData;
function attempts() {
  return progressData.history;
}

async function syncProgress(payload) {
  const options=payload ? {
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "X-CSRFToken":document.querySelector("[name=csrfmiddlewaretoken]").value
    },
    body:JSON.stringify(payload)
  } : {};
  const response=await fetch(cces ? "/cces/api/progress/" : "/api/progress/",options);
  if (!response.ok) throw new Error("Progress request failed: "+response.status);
  progressData=await response.json();
}

async function loadProgress() {
  if (cces) return syncProgress();
  const history=localStorage.getItem(historyKey);
  const missed=localStorage.getItem(missedKey);
  if (history || missed) {
    await syncProgress({action:"import",history:JSON.parse(history||"[]"),missed:JSON.parse(missed||"[]")});
    localStorage.removeItem(historyKey);
    localStorage.removeItem(missedKey);
    localStorage.removeItem(missedKey+"-last-exam");
  } else {
    await syncProgress();
  }
}

function showSyncError(error) {
  console.error(error);
  app.innerHTML=`<article><section><h2>Could not sync progress</h2>
    <p>Check that Django is running and that you have run python manage.py migrate. Your local draft has been kept.</p>
    <button onclick="location.reload()">Retry</button></section></article>`;
}

function aggregate(records) {
  return topics.map(topic => {
    let right=0, total=0, incomplete=0;
    for (const record of records) {
      const row=record.counts[topic];
      if (!row) continue;
      right+=row.right;
      total+=row.total;
      incomplete+=row.incomplete;
    }
    return {topic,right,total,incomplete,rate:total ? right/total : null};
  }).sort((a,b)=>(a.rate??2)-(b.rate??2) || b.total-a.total);
}

function breakdown(records) {
  const rows=aggregate(records).filter(row=>row.total || (row.topic!==comparison &&
    !records.every(r=>r.counts[comparison])));
  const focus=rows.find(row=>row.total>=5 && row.rate<0.7);
  const advice=focus ? `Practice next: <b>${focus.topic}</b> · ${focus.total-focus.right} of ${focus.total} missed.`
    : rows.some(row=>row.total<5) ? "Try more questions in topics with fewer than five results."
    : "You reached at least 70% in every topic.";
  return `<div class="breakdown"><p class="advice">${advice}</p>
    <p class="muted">Lowest scores first. Recommendations use at least five questions per topic. Incomplete answers count as incorrect.</p>
    ${rows.map(({topic,right,total,incomplete,rate})=>`
      <div class="topic">
        <b>${topic}</b>
        <span class="muted">${total ? right+" / "+total+" correct · "+incomplete+" incomplete" : "Not tested"}</span>
        <div class="track"><div style="width:${rate*100}%"></div></div>
        <b class="${total ? rate<0.7?"bad":"good":""}">${total ? (rate*100).toFixed(1).replace(/\.0$/,"")+"%" : "—"}</b>
      </div>`).join("")}</div>`;
}

function showHistory(index=-1) {
  const saved=attempts();
  const subset=index<0 ? saved : [saved[index]];
  const right=subset.reduce((sum,row)=>sum+row.right,0);
  const total=subset.reduce((sum,row)=>sum+row.total,0);
  app.innerHTML=`<article><section>
    <div class="row"><small>${cces?"CCES R81.20 · Practice":"CCSE R82"}</small><button onclick="render()">← Back to ${exam?"Results":"Home"}</button></div>
    <h1>Exam History</h1>
    ${readiness(saved)}
    ${!saved.length ? "<p>Complete an exam to see your scores and topic breakdown here.</p>" : `
    <h2>Topic Performance</h2>
    <label class="scope">Show
    <select onchange="showHistory(Number(this.value))">
      <option value="-1">All attempts (${saved.length})</option>
      ${saved.map((row,i)=>`<option value="${i}" ${index===i?"selected":""}>Attempt ${saved.length-i} · ${mode(row)}</option>`).join("")}
    </select></label>
    <p><strong>${(right*100/total).toFixed(1)}%</strong> · ${right} of ${total} correct</p>
    ${breakdown(subset)}
    <h2 class="end">Completed Exams</h2>
    ${saved.map((row,i)=>`<button class="attempt" onclick="showHistory(${i})">
      <span>#${saved.length-i} · ${mode(row)}<br><span class="muted">${row.finished ? new Date(row.finished).toLocaleString("en-GB"):"Previous result"}${row.expired?" · Time expired":""}</span></span>
      <span>${row.right}/${row.total} · ${row.right*100/row.total}% <b class="${row.right>=row.total*.7?"good":"bad"}">${row.right>=row.total*.7?"Pass":"Fail"}</b> ›</span>
    </button>`).join("")}`}
    <p class="muted">History is shared by browsers using this local Django database.</p>
  </section></article>`;
  window.scrollTo(0,0);
}

function mode({total,counts}) {
  if(counts[comparison]) return comparison;
  return ({[fullSize]:"Full Exam",50:"Hard Mode",20:"Practice Test",5:"Quick Test"})[total];
}
