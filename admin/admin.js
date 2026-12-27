import {categories,profileFields,assetURL,validate} from "../content-schema.mjs";
const repo="Suryas2125/portfolio-ugc", branch="main", endpoint="https://api.github.com/repos/"+repo+"/contents/content/portfolio.json";
const $=s=>document.querySelector(s);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let token="",sha="",data=null,tab="profile",dirty=false,busy=false,baseline="";
const status=$("#status"),editor=$("#editor"),publish=$("#publish");
function message(text,type=""){status.textContent=text;status.className=type;}
function setBusy(value){busy=value;$("#logout").disabled=value;publish.disabled=value||!dirty;$("#login-form button").disabled=value;editor.inert=value;document.querySelectorAll(".tabs button").forEach(b=>b.disabled=value);}
function mark(){dirty=JSON.stringify(data)!==baseline;publish.disabled=busy||!dirty;counts();}
function counts(){for(const g of ["works","events"]){$("#"+g+"-count").textContent=data[g].filter(c=>c.published).length+"/"+data[g].length;}}
function api(url,options={}){
 return fetch(url,{...options,headers:{"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28",...(options.headers||{})},cache:"no-store",redirect:"error"}).then(async r=>{
  let body;try{body=await r.json();}catch{body={};}
  if(!r.ok)throw Error(r.status===409||r.status===422?"The content changed on GitHub or could not be saved. Reconnect to load the latest version before retrying.":r.status===401?"Invalid or expired token.":r.status===403||r.status===404?"Access denied. Check token repository selection and Contents read/write permission.":("GitHub request failed ("+r.status+")."));
  return body;
 });
}
function decode(s){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,"")),c=>c.charCodeAt(0)));}
function encode(s){const bytes=new TextEncoder().encode(s);let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
$("#login-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;token=$("#token").value.trim();$("#token").value="";
 setBusy(true);message("Connecting to GitHub…");
 try{
  const [user,content]=await Promise.all([api("https://api.github.com/user"),api(endpoint+"?ref="+branch)]);
  const next=JSON.parse(decode(content.content));const errors=validate(next);if(errors.length)throw Error("Invalid repository content:\n"+errors.join("\n"));
  data=next;sha=content.sha;baseline=JSON.stringify(data);dirty=false;tab="profile";
  $("#account").textContent="Connected as "+user.login+" · "+repo;
  $("#login").hidden=true;$("#studio").hidden=false;showTab("profile");message("Connected. Changes are local until you publish.","success");
 }catch(err){token="";message(err.message,"error");}
 finally{setBusy(false);}
});
function field(label,value,onChange,{type="text",wide=false,options=null}={}){
 const wrapper=make("label",wide?"wide":"",label);let input;
 if(options){input=make("select");for(const option of options){const node=make("option","",option);node.value=option;input.append(node);}}
 else if(type==="textarea")input=make("textarea");else{input=make("input");input.type=type;}
 input.value=value??"";input.addEventListener("input",()=>{onChange(input.value);mark();});wrapper.append(input);return wrapper;
}
function btn(label,handler,cls=""){const b=make("button",cls,label);b.type="button";b.addEventListener("click",handler);return b;}
function showTab(next){
 tab=next;document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===tab)));render();
}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
function render(){
 editor.replaceChildren();counts();
 if(tab==="profile"){
  $("#hint").textContent="Edit your homepage, bio, portrait and social links.";
  const panel=make("section","panel grid");
  for(const [key,label,type] of profileFields){
   const current=key==="focus"?data.profile.focus.join(", "):data.profile[key];
   panel.append(field(label,current,v=>{data.profile[key]=key==="focus"?v.split(",").map(s=>s.trim()).filter(Boolean):v;},{type:type||"text",wide:type==="textarea"||key==="focus"}));
  }
  editor.append(panel);return;
 }
 const list=data[tab],group=tab;
 $("#hint").textContent="Add, edit, reorder or hide videos. Use a public Google Drive, YouTube, or direct MP4 URL. Hidden items are not displayed, but remain public in this GitHub repository.";
 if(!list.length)editor.append(make("p","panel empty","No items yet. Add your first video."));
 list.forEach((item,index)=>{
  const card=make("section","panel entry"),head=make("div","card-head"),titleLine=make("div","title-line");
  if(assetURL(item.poster)){const img=make("img","entry-preview");img.src=item.poster.startsWith("assets/")?"../"+item.poster:item.poster;img.alt="";img.loading="lazy";img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();titleLine.append(img);}
  const heading=make("h2","",item.title||"Untitled video");titleLine.append(heading);head.append(titleLine);
  const actions=make("div","actions");
  function move(delta){const other=index+delta;if(other<0||other>=list.length)return;[list[index],list[other]]=[list[other],list[index]];mark();render();}
  const up=btn("↑ Move up",()=>move(-1)),down=btn("↓ Move down",()=>move(1));up.disabled=index===0;down.disabled=index===list.length-1;
  actions.append(up,down,btn("Remove",()=>{if(confirm("Remove this video from the portfolio? This will take effect after publishing.")){list.splice(index,1);mark();render();}},"danger"));
  head.append(actions);card.append(head);
  const grid=make("div","grid");
  grid.append(field("Title",item.title,v=>{item.title=v;heading.textContent=v||"Untitled video";}),field("Category",item.category,v=>item.category=v,{options:group==="works"?categories.slice(0,-1):["events"]}),field("Description",item.description,v=>item.description=v,{type:"textarea",wide:true}),field("Video URL",item.video,v=>item.video=v,{wide:true}),field("Thumbnail URL or assets/ path (optional)",item.poster,v=>item.poster=v,{wide:true}));
  const visibility=make("label","visibility wide","Visible on portfolio");const check=make("input");check.type="checkbox";check.checked=item.published;check.addEventListener("change",()=>{item.published=check.checked;mark();});visibility.prepend(check);grid.append(visibility);card.append(grid);editor.append(card);
 });
 const add=btn("+ Add video",()=>{list.push({title:"",description:"",category:group==="works"?"other":"events",video:"",poster:"",published:false});mark();render();editor.lastElementChild?.previousElementSibling?.querySelector("input")?.focus();},"primary add");add.disabled=list.length>=100;editor.append(add);
}
publish.addEventListener("click",async()=>{
 if(busy||!dirty)return;
 const errors=validate(data);if(errors.length){message("Please fix these fields before publishing:\n"+errors.join("\n"),"error");return;}
 if(!confirm("Publish your portfolio changes to the main branch? This updates the public repository."))return;
 setBusy(true);message("Publishing changes…");
 try{
  const current=await api(endpoint+"?ref="+branch);
  if(current.sha!==sha)throw Error("Someone else edited this content. Reconnect to load the latest version; your current edits have not been overwritten.");
  const result=await api(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Update portfolio content via CMS",content:encode(JSON.stringify(data,null,2)+"\n"),sha,branch})});
  sha=result.content.sha;baseline=JSON.stringify(data);dirty=false;message("Published to GitHub ("+result.commit.sha.slice(0,7)+"). The public website updates after its hosting deployment completes.","success");
 }catch(err){message(err.message,"error");}
 finally{setBusy(false);mark();}
});
$("#logout").addEventListener("click",()=>{
 if(dirty&&!confirm("Disconnect and discard unpublished changes?"))return;
 token="";sha="";data=null;dirty=false;baseline="";editor.replaceChildren();$("#studio").hidden=true;$("#login").hidden=false;$("#token").focus();message("Disconnected.");
});
addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
