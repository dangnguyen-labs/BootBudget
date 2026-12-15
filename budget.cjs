#!/usr/bin/env node
// BootBudget: inspect QNX 8.0 mkifs startup waits without executing the buildfile.
const fs = require("node:fs");
function analyze(text) {
  let script=false, block=false, blocks=0, total=0;
  const waits=[], notes=[];
  for (const [i,raw] of text.split(/\r?\n/).entries()) {
    const line=i+1, s=raw.trim();
    if (!s || s.startsWith("#")) continue;
    if (!block) {
      if (/=\s*\{$/.test(s)) {
        block=true; script=/^\[[^\]]*\+script(?=\s|\])/.test(s);
        if(script) blocks++;
      } else if (/\+script\b|^\[?\+?include\b/.test(s)) notes.push({line,reason:"Review indirect script or include manually"});
      continue;
    }
    if (s==="}") { block=false; script=false; continue; }
    if(!script) continue;
    if (/^\[[^\]]*\+external/.test(s)) {notes.push({line,reason:"External command excluded"}); continue;}
    const cmd=s.replace(/^(?:\[[^\]]*\]\s*)+/,"").split(/\s+/);
    const [op,path,delay]=cmd;
    if(!["waitfor","reopen"].includes(op)) continue;
    if(cmd.length>3 || (!path && op==="waitfor") || (path && !/^\/[\w./:+-]+$/.test(path)) ||
       (delay!==undefined && !/^\d+(?:\.\d)?$/.test(delay))) {
      notes.push({line,reason:"Unresolved arguments: "+s}); continue;
    }
    const ticks=Math.round(Number(delay??5)*10);
    if(!Number.isSafeInteger(total+ticks)){notes.push({line,reason:"Wait out of range"});continue;}
    total+=ticks;
    waits.push({line,op,path:path||"/dev/console",seconds:ticks/10,implicit:delay===undefined,cumulative:total/10});
  }
  if (block) notes.push({reason:"Unclosed inline block"});
  if (!blocks) notes.push({reason:"No inline [+script] block found"});
  return {blocks,seconds:total/10,waits,notes};
}
module.exports={analyze};
if(require.main===module){
 const [file,...flags]=process.argv.slice(2);
 const value=flags.find(x=>x.startsWith("--max="))?.slice(6);
 if(!file || (value!==undefined && (!value || !Number.isFinite(+value)||+value<0)) ||
    flags.some(x=>x!=="--json"&&!x.startsWith("--max="))){
   console.error("Usage: node budget.cjs FILE [--max=SECONDS] [--json]");process.exit(2);
 }
 let report;
 try {report=analyze(fs.readFileSync(file,"utf8"))}catch(e){console.error(e.message);process.exit(2)}
 if(flags.includes("--json")) console.log(JSON.stringify(report,null,2));
 else {
  console.log("QNX 8.0   |   mkifs startup wait budget   |   "+file);
  for(const w of report.waits) console.log("L"+String(w.line).padEnd(5)+w.op.padEnd(10)+w.path.padEnd(30)+w.seconds.toFixed(1)+" s"+(w.implicit?" (default)":""));
  console.log("Sum of recognized timeouts: "+report.seconds.toFixed(1)+" s");
  for(const n of report.notes) console.error("Review "+(n.line||"")+": "+n.reason);
 }
 process.exitCode=report.notes.length?2:report.seconds>Number(value)?1:0;
}
