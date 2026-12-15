import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return reply({error:"Sign in required"},401);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await db.auth.getUser(token);
 if(authError||!user||!user.email_confirmed_at||user.is_anonymous)return reply({error:"Verified account required"},401);
 const b=await req.json(); const uid=user.id;
 if(b.action==="profile"){
 const name=typeof b.username==="string"?b.username.trim():"";
 const normalized=name.toLowerCase().replace(/[013457@$]/g,c=>({"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","@":"a","$":"s"}[c]||c)).replace(/_/g,"");
 if(!/^[A-Za-z0-9_]{3,24}$/.test(name)||/fuck|shit|bitch|cunt|nigg|fagg|whore|retard|kike|chink|spic|pussy|dick|asshole/.test(normalized))return reply({error:"Choose an appropriate username"},400);
 const {error}=await db.from("game_profiles").insert({user_id:uid,username:name});
 if(error)return reply({error:"Username unavailable or profile already exists"},409);
 return reply({username:name});
 }
 if(b.action==="me"){const {data,error}=await db.from("game_profiles").select("username").eq("user_id",uid).maybeSingle();if(error)throw error;return reply({username:data?.username??null});}
 if(b.action==="create"){const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");const {data,error}=await db.rpc("vip_create",{p_user:uid,p_code_hash:await hash(code)});if(error)throw error;return reply({room:data,code});}
 if(b.action==="join"){if(typeof b.code!=="string"||! /^[a-f0-9]{32}$/.test(b.code.trim().toLowerCase()))return reply({error:"Invalid invitation"},400);const {data,error}=await db.rpc("vip_join",{p_user:uid,p_code_hash:await hash(b.code.trim().toLowerCase()),p_watch:b.watch===true});if(error)return reply({error:"Room unavailable, full or access denied"},409);return reply({room:data});}
 if(b.action==="fill"){const {error}=await db.rpc("vip_fill_bots",{p_user:uid,p_room:b.room});if(error)return reply({error:"Only the host can fill a waiting room"},403);return reply({ok:true});}
 if(b.action==="lobby"){if(typeof b.room!=="string"||! /^[a-f0-9-]{36}$/i.test(b.room))return reply({error:"Invalid room"},400);const {data,error}=await db.rpc("vip_lobby",{p_user:uid,p_room:b.room});if(error)return reply({error:"Room unavailable"},403);return reply(data);}
 return reply({error:"Unknown action"},400);
 }catch{return reply({error:"Request could not be completed"},400);}
});