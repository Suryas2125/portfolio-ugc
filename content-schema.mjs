export const categories = ["ai","apps","education","web3","other","events"];
export const profileFields = [
 ["siteTitle","Browser title"],["headline","Hero heading, line 1"],["headline2","Hero heading, line 2"],["tagline","Hero description","textarea"],["handle","Social handle"],["portrait","Portrait image URL or assets/ path"],["portraitAlt","Portrait description"],["intro","About introduction"],["role","Role"],["bioNote","Short bio"],["about","About description","textarea"],["x","X profile URL"],["instagram","Instagram URL"],["email","Contact email"],["focus","Focus areas (comma separated)"]
];
export function assetURL(value) {
 if(typeof value!=="string" || !value.trim()) return "";
 const s=value.trim();
 if(/^assets\/[A-Za-z0-9_./-]+$/.test(s) && !s.split("/").includes("..")) return s;
 try { const u=new URL(s); if(u.protocol==="https:" && !u.username && !u.password) return u.href; } catch {}
 return "";
}
export function webURL(value) { const u=assetURL(value); return u.startsWith("https://")?u:""; }
export function videoSource(value) {
 const url=assetURL(value); if(!url) return null;
 if(url.startsWith("assets/")) return /\.mp4$/i.test(url)?{url,kind:"video",src:url}:null;
 const u=new URL(url);
 if(u.hostname==="drive.google.com"){
  const id=u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/|$)/)?.[1] || u.searchParams.get("id");
  if(id && /^[A-Za-z0-9_-]{10,}$/.test(id)) return {url:"https://drive.google.com/file/d/"+id+"/view",kind:"embed",src:"https://drive.google.com/file/d/"+id+"/preview"};
 }
 if(/\.mp4$/i.test(u.pathname))return {url,kind:"video",src:url};
 const id=u.hostname==="youtu.be"?u.pathname.slice(1):["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)?(u.searchParams.get("v")||u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1]):"";
 if(id && /^[A-Za-z0-9_-]{11}$/.test(id))return {url,kind:"embed",src:"https://www.youtube-nocookie.com/embed/"+id};
 return {url,kind:"external"};
}
export function validate(data) {
 const errors=[]; if(!data || typeof data!=="object") return ["Content must be an object."];
 const p=data.profile||{};
 for(const [key,label] of profileFields){
  if(key==="focus"){if(!Array.isArray(p.focus)||p.focus.length>12||p.focus.some(x=>typeof x!=="string"||!x.trim()||x.length>60))errors.push("Focus areas must be a list of up to 12 short labels.");}
  else if(typeof p[key]!=="string"||!p[key].trim()||p[key].length>4000)errors.push(label+" is required (max 4000 characters).");
 }
 if(!assetURL(p.portrait))errors.push("Portrait must use HTTPS or an assets/ path.");
 if(!webURL(p.x)||!webURL(p.instagram))errors.push("Social links must use HTTPS.");
 if(typeof p.email!=="string"||!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(p.email))errors.push("Invalid contact email.");
 for(const group of ["works","events"]){
  if(!Array.isArray(data[group])||data[group].length>100){errors.push(group+" must contain at most 100 entries.");continue;}
  data[group].forEach((c,i)=>{
   const name=group+" #"+(i+1);
   if(!c||typeof c!=="object"){errors.push(name+" is invalid.");return;}
   if(typeof c.title!=="string"||!c.title.trim()||c.title.length>150)errors.push(name+": title required (max 150).");
   if(typeof c.description!=="string"||c.description.length>1000)errors.push(name+": description max 1000.");
   if(group==="works"?!categories.slice(0,-1).includes(c.category):c.category!=="events")errors.push(name+": invalid category.");
   if(!videoSource(c.video))errors.push(name+": valid video URL required.");
   if(typeof c.poster!=="string"||(c.poster&&!assetURL(c.poster)))errors.push(name+": invalid thumbnail URL.");
   if(typeof c.published!=="boolean")errors.push(name+": visibility must be true or false.");
  });
 }
 return errors;
}
