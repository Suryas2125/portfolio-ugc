import {cp,mkdir,rm} from "node:fs/promises";
import {build} from "esbuild";
await rm("dist",{recursive:true,force:true});
await mkdir("dist/admin",{recursive:true});
for(const path of ["index.html","styles.css","script.js","content-schema.mjs","auth-redirect.js","_headers","assets","content"])await cp(path,"dist/"+path,{recursive:true});
for(const path of ["index.html","admin.css"])await cp("admin/"+path,"dist/admin/"+path);
await build({entryPoints:["admin/admin.js"],outfile:"dist/admin/admin.bundle.js",bundle:true,platform:"browser",format:"esm",target:"es2022",minify:true});
