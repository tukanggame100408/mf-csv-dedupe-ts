import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
// env-aware dirs: harness may relocate /input and /output
const d=process.env.MAKEFUN_INPUT_DIR??"/input",o=process.env.MAKEFUN_OUTPUT_DIR??"/output";mkdirSync(o,{recursive:true});
for(const f of readdirSync(d)){if(!f.endsWith(".in"))continue;
const L=readFileSync(d+"/"+f,"utf8").split("\n");
if(L[L.length-1]==="")L.pop();
const s=new Set(),r=[L[0]];
for(let i=1;i<L.length;i++)if(!s.has(L[i])){s.add(L[i]);r.push(L[i]);}
writeFileSync(o+"/"+f.slice(0,-3)+".out",r.join("\n")+"\n");}
