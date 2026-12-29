const guides = {
  s: ["SecurityManagement_AdminGuide","Security Management"],
  v: ["SitetoSiteVPN_AdminGuide","Site to Site VPN"],
  l: ["LoggingAndMonitoring_AdminGuide","Logging and Monitoring"],
  i: ["Installation_and_Upgrade_Guide","Installation and Upgrade"],
  x: ["ScalablePlatforms_AdminGuide","Scalable Platforms"],
  g: ["Gaia_AdminGuide","Gaia"]
};

function reference(id) {
  const {guide,section,level,links}=bank[id][5];
  if(cces) {
    const page=bank[id][5].page;
    const installation=guide==="installation";
    const path=installation
      ? "WebAdminGuides/EN/CP_R81.20_Installation_and_Upgrade_Guide/CP_R81.20_Installation_and_Upgrade_Guide.pdf"
      : "SmartEndpoint_OLH/EN/CP_R81.20_Check_Point_Endpoint_Security_Server_AdminGuide.pdf";
    const url="https://sc1.checkpoint.com/documents/R81.20/"+path+"#page="+page;
    return `<p class="source"><b>${level}</b> · <a href="${url}" target="_blank" rel="noopener noreferrer">R81.20 ${installation?"Installation and Upgrade":"Endpoint Security Administration"} Guide · p. ${page} ↗</a><br>${section}</p>`;
  }
  if(links) return `<p class="source"><b>${level} · R82 Scalable Platforms</b><br>
    ${links.map(link=>`<a href="${link}" target="_blank" rel="noopener noreferrer">${link.split("/").pop().replace(".htm","").replaceAll("-"," ")} ↗</a>`).join("<br>")}</p>`;
  const [path,title]=guides[guide];
  const url="https://sc1.checkpoint.com/documents/R82/WebAdminGuides/EN/CP_R82_"+path+"/Default.htm";
  return `<p class="source"><b>${level}</b> · <a href="${url}" target="_blank" rel="noopener noreferrer">R82 ${title} Guide ↗</a><br>Look up “${section}”</p>`;
}

function exhibit(id) {
  const data=bank[id][5].exhibit;
  if (!data) return "";
  const [kind,...rows]=data;
  let content;
  if(kind==="table"){
    content=`<table>${rows.map((row,i)=>{
      const tag=i?"td":"th";
      return "<tr>"+row.map(cell=>`<${tag}>${cell}</${tag}>`).join("")+"</tr>";
    }).join("")}</table>`;
  } else if(kind==="diagram"){
    content=`<div class="topology">${rows.slice(0,4).map((node,i)=>
      `<span class="${i===1||i===2?"gateway":""}">${node}</span>`).join("")}</div><p>${rows[4]}</p>`;
  } else {
    content=`<pre>${rows[0]}</pre>`;
  }
  return `<figure><figcaption>Simulated ${{table:"exhibit",diagram:"topology",cli:"CLI output"}[kind]}</figcaption>${content}</figure>`;
}

// Each group shares one exhibit. A timed exam draws at most one task per exhibit.
function selectQuestions(n) {
  const groups=new Set(), ids=[];
  const pool=shuffle(bank.keys()).filter(id=>(bank[id][0]===comparison)===(n==="comparison"));
  if(cces) {
    // Include each topic in longer exams, then fill without replacement.
    const first = n >= topics.length ? topics.map(topic=>pool.find(id=>bank[id][0]===topic)) : [];
    return shuffle([...first,...pool.filter(id=>!first.includes(id))].slice(0,n));
  }
  if(n==="comparison") return pool;
  function draw(levels,count) {
    for(const id of pool) {
      if(!count) break;
      const {level,group}=bank[id][5];
      if(!levels.includes(level) || (group && groups.has(group)) || ids.includes(id)) continue;
      ids.push(id);
      if(group) groups.add(group);
      count--;
    }
    if(count) throw Error("Insufficient independent questions for this exam");
  }
  // Sample expert cases first to avoid exhausting their shared exhibits.
  if(n===50) {
    draw(["Expert"],20);
    draw(["Hard"],30);
  } else {
    draw(["Expert"], Math.floor(n*0.15));
    draw(["Hard"], Math.round(n*0.35));
    draw(["Medium"], Math.round(n*0.40));
    draw(["Easy"], n-ids.length);
  }
  return shuffle(ids);
}

function readiness(records) {
  const recent=records.filter(r=>r.total===fullSize).slice(0,5);
  const title="<h2>Exam Readiness Score</h2>";
  if(!recent.length) return title+"<p>Complete a Full Exam to establish your baseline.</p>";
  const rows=aggregate(recent).filter(r=>r.total);
  if(!rows.length) return title+"<p>Complete a Full Exam with topic data.</p>";
  const average=recent.reduce((sum,r)=>sum+r.right*100/fullSize,0)/recent.length;
  const weakest=rows[0];
  const value=Math.round(0.7*average+30*weakest.rate);
  const meets=recent.length===5 && recent.every(r=>r.right*100/fullSize>=85) &&
    rows.length===topics.filter(topic=>topic!==comparison).length && weakest.rate>=0.8;
  return `<div class="readiness">${title}
    <strong>${value}/100 · ${meets?"Study target met":recent.length<5?"Provisional":"Keep practicing"}</strong>
    <p>Full exams: ${recent.length}/5 · Average: ${average.toFixed(1)}%<br>
    Lowest tested topic: ${weakest.topic} (${(100*weakest.rate).toFixed(1)}%)</p>
    <details><summary>How this score works</summary>
    <p>70% of the average of your last five Full Exams plus 30% of the lowest tested topic score across those exams. Other modes are excluded. Your study target is five consecutive scores of at least 85% and at least 80% in each of the ${cces?topics.length:"seven"} topics combined across those attempts. This is a study aid, not a pass probability.</p></details></div>`;
}
