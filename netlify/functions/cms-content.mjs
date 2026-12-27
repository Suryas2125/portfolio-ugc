import {getUser} from "@netlify/identity";
import {createHandler} from "../../lib/cms-content.mjs";
export default createHandler({getUser,secret:()=>process.env.CMS_GITHUB_TOKEN});
