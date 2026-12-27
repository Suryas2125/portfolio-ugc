import {assetURL,webURL,videoSource,validate} from "./content-schema.mjs";
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const set=(selector,value)=>{const n=$(selector);if(n)n.textContent=value;};
const lightbox=$("#video-lightbox"), player=lightbox.querySelector("video"), frame=lightbox.querySelector("iframe"), close=lightbox.querySelector("button"), external=$("#video-external");
let returnFocus;
function closeVideo(){
 lightbox.hidden=true;player.pause();player.removeAttribute("src");player.removeAttribute("poster");player.load();player.hidden=false;
 frame.removeAttribute("src");frame.hidden=true;document.body.classList.remove("video-open");returnFocus?.focus();
}
function openVideo(link){
 const src=videoSource(link.getAttribute("href"));
 if(!src||src.kind==="external")return false;
 returnFocus=link;external.href=src.url;lightbox.hidden=false;document.body.classList.add("video-open");
 if(src.kind==="embed"){player.hidden=true;frame.hidden=false;frame.src=src.src;}
 else{frame.hidden=true;player.hidden=false;player.src=src.src;player.play().catch(()=>{});}
 close.focus();return true;
}
document.addEventListener("click",e=>{
 const link=e.target.closest("[data-video-open]");
 if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&openVideo(link))e.preventDefault();
 const button=e.target.closest(".filters button");
 if(button){$$(".filters button").forEach(b=>b.classList.toggle("active",b===button));applyFilter(button.dataset.filter);}
});
function applyFilter(filter="all"){
 $$("#works-grid .work-card").forEach(c=>c.classList.toggle("hidden",filter!=="all"&&c.dataset.category!==filter));
}
close.addEventListener("click",closeVideo);
lightbox.addEventListener("click",e=>{if(e.target===lightbox)closeVideo();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!lightbox.hidden)closeVideo();});
function renderCards(id,items){
 const grid=$(id);const fragment=document.createDocumentFragment();
 for(const c of items.filter(item=>item.published)){
  const source=videoSource(c.video);if(!source)continue;
  const card=el("article","work-card");card.dataset.category=c.category;
  const link=el("a","thumb "+c.category+"-card thumb-video video-thumb-link");link.href=source.url;link.dataset.videoOpen="";
  link.setAttribute("aria-label","Watch "+c.title);link.target="_blank";link.rel="noopener noreferrer";
  const poster=assetURL(c.poster);
  if(poster){const img=el("img","video-thumb-media");img.src=poster;img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>img.remove(),{once:true});link.append(img);}
  for(const cls of ["video-thumb-shade","video-play-button","video-expand-icon"]){const span=el("span",cls);span.setAttribute("aria-hidden","true");link.append(span);}
  card.append(link,el("h3","",c.title),el("p","",c.description));fragment.append(card);
 }
 if(!fragment.childNodes.length)fragment.append(el("p","empty-content","More content coming soon."));
 grid.replaceChildren(fragment);
}
function apply(data){
 const p=data.profile;document.title=p.siteTitle;
 set(".hero-copy h1 span:first-child",p.headline);set(".hero-copy h1 span:nth-child(2)",p.headline2);set(".hero-line",p.tagline);
 set(".caption-bar",p.handle);set(".about-intro > p",p.intro);set(".mini-note strong",p.role);set(".mini-note span",p.bioNote);set(".about-copy > p",p.about);
 const image=$(".portrait-card img");image.alt=p.portraitAlt;const photo=assetURL(p.portrait);if(image.getAttribute("src")!==photo)image.src=photo;
 $(".tech-stack").replaceChildren(...p.focus.map(t=>el("span","",t)));
 const contacts=$$(".contact-row a");contacts[0].href=webURL(p.x);contacts[1].href="mailto:"+p.email;contacts[2].href=webURL(p.instagram);
 renderCards("#works-grid",data.works);renderCards("#events-grid",data.events);
 const filters=$(".filters");if(!filters.querySelector('[data-filter="other"]')){const b=el("button","","Other");b.type="button";b.dataset.filter="other";filters.append(b);}
 applyFilter($(".filters .active")?.dataset.filter);
}
fetch("./content/portfolio.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("Content unavailable");return r.json();}).then(data=>{const errors=validate(data);if(errors.length)throw Error(errors.join("; "));apply(data);}).catch(e=>console.warn("Using built-in portfolio content:",e.message));
const sections=$$(".page"),dots=$$(".section-dots a");
if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
 document.documentElement.classList.add("js");
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("in-view");observer.unobserve(entry.target);}}),{threshold:0.01});
 sections.forEach(s=>observer.observe(s));
}
let pending=false;
function scrollUI(){
 pending=false;const scrollable=document.documentElement.scrollHeight-innerHeight;
 $(".scroll-progress").style.width=(scrollable>0?scrollY/scrollable*100:0)+"%";
 const mid=innerHeight/2;const index=sections.findIndex(s=>{const r=s.getBoundingClientRect();return r.top<=mid&&r.bottom>mid;});
 dots.forEach((d,i)=>d.classList.toggle("active",i===Math.max(0,index)));
}
function requestScroll(){if(!pending){pending=true;requestAnimationFrame(scrollUI);}}
 addEventListener("scroll",requestScroll,{passive:true});addEventListener("resize",requestScroll);scrollUI();
