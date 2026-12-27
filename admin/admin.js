import {categories,profileFields,assetURL,validate} from "../content-schema.mjs";
import {login,logout,getUser,requestPasswordRecovery,recoverPassword,acceptInvite,handleAuthCallback} from "@netlify/identity";
const endpoint="/.netlify/functions/cms-content";
const $=s=>document.querySelector(s);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let sha="",data=null,tab="profile",dirty=false,busy=false,baseline="";
const status=$("#status"),editor=$("#editor"),publish=$("#publish");
function message(text,type=""){status.textContent=text;status.className=type;}
function setBusy(value){busy=value;$("#logout").disabled=value;publish.disabled=value||!dirty;$("#login-form button").disabled=value;editor.inert=value;document.querySelectorAll(".tabs button").forEach(b=>b.disabled=value);}
function mark(){dirty=JSON.stringify(data)!==baseline;publish.disabled=busy||!dirty;counts();}
function counts(){for(const g of ["works","events"]){$("#"+g+"-count").textContent=data[g].filter(c=>c.published).length+"/"+data[g].length;}}
function authMessage(text,type=""){const n=$("#auth-status");n.textContent=text;n.className=type;}
function mode(which){
 for(const name of ["login","forgot","reset"])$("#"+name+"-form").hidden=name!==which;
 authMessage("");
}
function authError(err,fallback){
 if(err?.name==="MissingIdentityError")return "Account login has not been enabled on Netlify yet. Contact the site owner.";
 if(err?.status===429)return "Too many attempts. Please check your inbox and try again later.";
 return fallback;
}
async function api(options={}){
 const response=await fetch(endpoint,{...options,headers:{"Accept":"application/json",...(options.headers||{})},credentials:"same-origin",cache:"no-store",redirect:"error"});
 let body;try{body=await response.json();}catch{body={};}
 if(!response.ok){const error=Error(body.error||"CMS service unavailable ("+response.status+").");error.status=response.status;throw error;}
 return body;
}
async function enterStudio(user){
 if(!user?.roles?.includes("admin")){await logout().catch(()=>{});throw Object.assign(Error("This account is not authorized to manage the portfolio."),{status:403});}
 const content=await api();const errors=validate(content.data);
 if(errors.length)throw Error("Repository content is invalid.");
 data=content.data;sha=content.sha;baseline=JSON.stringify(data);dirty=false;tab="profile";
 $("#account").textContent="Signed in as "+user.email;
 $("#login").hidden=true;$("#studio").hidden=false;showTab("profile");message("Signed in. Changes are local until you publish.","success");
}
function authBusy(value){setBusy(value);document.querySelectorAll("#login button,#login input").forEach(e=>e.disabled=value);}
$("#show-password").addEventListener("click",()=>{
 const input=$("#password"),button=$("#show-password"),show=input.type==="password";
 input.type=show?"text":"password";button.textContent=show?"Hide":"Show";button.setAttribute("aria-label",show?"Hide password":"Show password");button.setAttribute("aria-pressed",String(show));
});
$("#login-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;const email=$("#email").value.trim(),password=$("#password").value;
 authBusy(true);authMessage("Signing in…");
 try{const user=await login(email,password);await enterStudio(user);}
 catch(err){authMessage(authError(err,err.status===503||err.status===403?err.message:"Sign-in failed. Check your email and password, or contact the site owner."),"error");}
 finally{$("#password").value="";authBusy(false);}
});
$("#forgot").addEventListener("click",()=>{mode("forgot");$("#recovery-email").value=$("#email").value;$("#recovery-email").focus();});
$("#back-login").addEventListener("click",()=>mode("login"));
$("#forgot-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;authBusy(true);
 const generic="If an eligible account exists, a password reset email will be sent. Check your inbox and spam folder.";
 try{await requestPasswordRecovery($("#recovery-email").value.trim());authMessage(generic,"success");}
 catch(err){if(err.name==="MissingIdentityError"||err.status===429)authMessage(authError(err,generic),"error");else authMessage(generic,"success");}
 finally{authBusy(false);}
});
let callbackToken="",callbackType="";
function clearCallback(){callbackToken="";callbackType="";$("#reset-form").reset();}
$("#cancel-reset").addEventListener("click",()=>{clearCallback();mode("login");});
$("#reset-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy||!callbackToken)return;
 const password=$("#new-password").value;
 if(password.length<12||password!==$("#confirm-password").value){authMessage("Passwords must match and contain at least 12 characters.","error");return;}
 authBusy(true);authMessage("Saving password…");
 try{
  if(callbackType==="invite")await acceptInvite(callbackToken,password);else await recoverPassword(callbackToken,password);
  clearCallback();await logout();mode("login");authMessage("Password saved. Sign in with your email and new password.","success");
 }catch(err){authMessage(authError(err,"Unable to complete this request. The link may be expired or invalid. Request a fresh link."),"error");}
 finally{authBusy(false);}
});
async function initialize(){
 authBusy(true);
 try{
  const params=new URLSearchParams(location.hash.slice(1));
  const recovery=params.get("recovery_token"),invite=params.get("invite_token");
  if(recovery||invite){
   callbackType=recovery?"recovery":"invite";callbackToken=recovery||invite;
   history.replaceState(null,"",location.pathname+location.search);
   $("#reset-title").textContent=callbackType==="invite"?"Create your password":"Set a new password";mode("reset");return;
  }
  await handleAuthCallback();
  const user=await getUser();if(user)await enterStudio(user);
 }catch(err){authMessage(authError(err,err.status===503||err.status===403?err.message:"Unable to restore your session. Please sign in."),"error");}
 finally{authBusy(false);}
}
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
  const result=await api({method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data,sha})});
  sha=result.sha;baseline=JSON.stringify(data);dirty=false;message("Published to GitHub ("+result.commit.slice(0,7)+"). The public website updates after its hosting deployment completes.","success");
 }catch(err){message(err.message,"error");}
 finally{setBusy(false);mark();}
});
$("#logout").addEventListener("click",async()=>{
 if(busy||(dirty&&!confirm("Sign out and discard unpublished changes?")))return;
 setBusy(true);
 try{await logout();sha="";data=null;dirty=false;baseline="";editor.replaceChildren();$("#studio").hidden=true;$("#login").hidden=false;mode("login");$("#email").focus();authMessage("Signed out.","success");message("");}
 catch{message("Could not sign out. Please try again.","error");}
 finally{setBusy(false);}
});
addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});

initialize();
