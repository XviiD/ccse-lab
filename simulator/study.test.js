// Run from simulator/ with node study.test.js. No packages required.
const {readFileSync}=require("node:fs");
const read=name=>readFileSync("static/"+name+".js","utf8");
const vm=require("node:vm");
const code=["questions","history","study"].map(read).join("\n")+
  "\nfunction shuffle"+read("app").split("function start()")[0].split("function shuffle")[1];
const context={};
vm.runInNewContext(code+"\nObject.assign(this,{bank,topics,selectQuestions,reference,exhibit,readiness})",context);
const {bank,topics,selectQuestions,reference,exhibit,readiness}=context;

function check(condition,label) {
  if(!condition) throw Error(label);
}
check(bank.length===650 && topics.length===8,"Bank size");
check(new Set(bank.map(row=>row[1].trim().toLowerCase())).size===650,"Repeated prompt");
const totals={};
for(const [id,row] of bank.entries()){
  const info=row[5];
  totals[info.level]=(totals[info.level]||0)+1;
  check(row[2].length===4 && new Set(row[2]).size===4 && [1,2].includes(row[3]),"Invalid question "+id);
  check(reference(id).includes("sc1.checkpoint.com/documents/R82/") && info.section,"Missing reference "+id);
  check(Boolean(exhibit(id))===Boolean(info.group),"Missing exhibit "+id);
}
check(totals.Easy===100 && totals.Medium===250 && totals.Hard===230 && totals.Expert===70,"Levels");
for(let trial=0;trial<100;trial++){
  for(const size of [5,20,50,100]){
    const ids=selectQuestions(size);
    check(ids.every(id=>bank[id][0]!=="Maestro vs ElasticXL"),"Comparison leak");
    const cases=ids.map(id=>bank[id][5].group).filter(Boolean);
    check(ids.length===size && new Set(ids).size===size,"Exam length");
    check(new Set(cases).size===cases.length,"Repeated case");
    const levels=ids.map(id=>bank[id][5].level);
    if(size===50) check(levels.filter(x=>x==="Hard").length===30 && levels.filter(x=>x==="Expert").length===20,"Hard Mode");
    if(size===100) check(levels.filter(x=>x==="Expert").length===15 && levels.filter(x=>x==="Hard").length===35,"Full Exam");
  }
}
const specialist=selectQuestions("comparison");
check(specialist.length===50 && new Set(specialist).size===50,"Comparison mode size");
check(specialist.every(id=>bank[id][0]==="Maestro vs ElasticXL" && bank[id][5].links.length===2),"Comparison references");
const counts=Object.fromEntries(topics.filter(t=>t!=="Maestro vs ElasticXL").map((topic,i)=>[topic,i===0?{total:10,right:8,incomplete:0}:{total:15,right:13,incomplete:0}]));
const record={counts,total:100,right:86};
check(readiness([{total:50}]).includes("baseline"),"Exclude shorter sessions");
check(readiness([record]).includes("Provisional"),"Provisional");
const result=readiness(Array(5).fill(record));
check(result.includes("84/100") && result.includes("Study target met"),"Readiness");
console.log("Study checks passed");

const endpoint={location:{pathname:"/cces/"}};
vm.runInNewContext(code.replace(read("questions"),()=>read("cces"))+
  "\nObject.assign(this,{bank,topics,selectQuestions,reference,exhibit,readiness})",endpoint);
const prompts=new Set(bank.map(row=>row[1]));
check(endpoint.bank.length===200 && endpoint.topics.length===7,"CCES coverage");
for(const [id,[topic,prompt,choices,n,why,info]] of endpoint.bank.entries()){
  check(!prompts.has(prompt) && !topics.includes(topic),"Repeated or CCSE question "+id);
  prompts.add(prompt);
  check(["Easy","Medium","Hard","Expert"].includes(info.level),"CCES difficulty "+id);
  if(info.exhibit){
    const [kind,header,...rows]=info.exhibit;
    check(kind==="table" && rows.length && rows.every(row=>row.length===header.length),
      "CCES table shape "+id);
    check(endpoint.exhibit(id).includes("<table>"),"CCES exhibit "+id);
  }
  check(choices.length===4 && new Set(choices).size===4 && [1,2].includes(n),"CCES options "+id);
  check(why && info.section && info.page>0 && endpoint.reference(id).includes("/R81.20/"),"CCES reference "+id);
}
for(let trial=0;trial<100;trial++){
  for(const size of [5,20,40]){
    const ids=endpoint.selectQuestions(size);
    check(ids.length===size && new Set(ids).size===size,"CCES exam length");
    if(size>=20) check(new Set(ids.map(id=>endpoint.bank[id][0])).size===7,"CCES topic mix");
  }
}
const perfect={total:40,right:40,counts:{[endpoint.topics[0]]:{right:40,total:40,incomplete:0}}};
check(endpoint.readiness([perfect]).includes("100/100"),"CCES percentage");
console.log("CCES checks passed");
