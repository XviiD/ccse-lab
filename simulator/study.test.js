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
