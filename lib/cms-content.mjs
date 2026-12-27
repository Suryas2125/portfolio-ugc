import {validate} from "../content-schema.mjs";
const endpoint="https://api.github.com/repos/Suryas2125/portfolio-ugc/contents/content/portfolio.json";
const response=(status,body)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
export function createHandler({getUser,secret,fetcher=fetch}){
 return async function(req){
  if(!["GET","PUT"].includes(req.method))return response(405,{error:"Method not allowed."});
  if(req.method==="PUT"&&(req.headers.get("origin")!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||"")))return response(403,{error:"Invalid request origin or content type."});
  let user;try{user=await getUser();}catch{return response(401,{error:"Sign in to continue."});}
  if(!user)return response(401,{error:"Sign in to continue."});
  if(!Array.isArray(user.roles)||!user.roles.includes("admin"))return response(403,{error:"This account does not have CMS admin access."});
  const token=secret();if(!token)return response(503,{error:"CMS publishing is not configured. Contact the site owner."});
  const headers={Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
  const github=async (url,options={})=>fetcher(url,{...options,headers:{...headers,...options.headers},redirect:"error",signal:AbortSignal.timeout(12000)});
  try{
   if(req.method==="GET"){
    const r=await github(endpoint+"?ref=main");if(!r.ok)return response(502,{error:"Could not load repository content."});
    const f=await r.json();if(f.encoding!=="base64"||typeof f.content!=="string")return response(502,{error:"Unexpected repository response."});
    const data=JSON.parse(Buffer.from(f.content,"base64").toString("utf8"));
    if(validate(data).length)return response(502,{error:"Repository content is invalid."});
    return response(200,{sha:f.sha,data});
   }
   if(Number(req.headers.get("content-length")||0)>400000)return response(413,{error:"Content too large."});
   const text=await req.text();if(Buffer.byteLength(text)>400000)return response(413,{error:"Content too large."});
   let input;try{input=JSON.parse(text);}catch{return response(400,{error:"Invalid JSON."});}
   if(!input||typeof input.sha!=="string"||!/^[a-f0-9]{40}$/.test(input.sha))return response(400,{error:"A valid content revision is required."});
   const errors=validate(input.data);if(errors.length)return response(400,{error:errors.slice(0,10).join("\n")});
   const {profile,works,events}=input.data;
   const clean={profile:Object.fromEntries(["siteTitle","headline","headline2","tagline","handle","portrait","portraitAlt","intro","role","bioNote","about","x","instagram","email","focus"].map(key=>[key,profile[key]])),works:works.map(pick),events:events.map(pick)};
   const r=await github(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Update portfolio content via CMS",content:Buffer.from(JSON.stringify(clean,null,2)+"\n").toString("base64"),sha:input.sha,branch:"main"})});
   if(r.status===409||r.status===422)return response(409,{error:"The portfolio changed or could not be saved. Reload the latest content before publishing again."});
   if(!r.ok)return response(502,{error:"GitHub publishing failed. Contact the site owner."});
   const result=await r.json();return response(200,{sha:result.content.sha,commit:result.commit.sha});
  }catch{return response(502,{error:"CMS service temporarily unavailable."});}
 };
}
function pick(c){return {title:c.title,description:c.description,category:c.category,video:c.video,poster:c.poster,published:c.published};}
