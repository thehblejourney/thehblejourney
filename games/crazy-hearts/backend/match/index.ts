import {createClient} from "npm:@supabase/supabase-js@2.49.4";
import {newGame,deal,play,legal,startPullOff,predict,shuffle,deck} from "./engine.mjs";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const reply=(x:unknown,status=200)=>Response.json(x,{status,headers});
const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
function visible(g:any){return {phase:g.phase,turn:g.turn,dealer:g.dealer,chips:g.chips,scores:g.scores,handNumber:g.handNumber,book:g.book??[],lastBook:g.lastBook??null,winner:g.winner??null,pull:g.phase==="pull-off"?{reference:g.pull.reference,turn:g.pull.order[g.pull.index]}:null,counts:g.hands?.map((h:any[])=>h.length)??[],misses:g.misses,bots:g.bots};}
Deno.serve(async req=>{
if(req.method==="OPTIONS")return new Response(null,{headers});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];if(!token)return reply({error:"Sign in required"},401);
const {data:{user},error:ae}=await db.auth.getUser(token);if(ae||!user||!user.email_confirmed_at||user.is_anonymous)return reply({error:"Verified account required"},401);
const b=await req.json();const room=b.room;
const {data:r}=await db.from("game_rooms").select("host_id,mode,status").eq("id",room).maybeSingle();
const {data:seats}=await db.from("game_seats").select("seat,user_id,bot").eq("room_id",room);
const seat=seats?.find(s=>s.user_id===user.id&&!s.bot)?.seat;
if(!r||r.mode!=="private"||seat===undefined)return reply({error:"Access denied"},403);
let {data:row,error}=await db.from("game_engine_private").select("engine,version").eq("room_id",room).maybeSingle();if(error)throw error;
if(!row&&b.action==="start"){
if(r.host_id!==user.id||r.status!=="waiting"||seats?.length!==6||seats.some(s=>!s.bot&&!s.user_id))return reply({error:"Six occupied seats and host required"},409);
const g:any=newGame();g.misses=Array(6).fill(0);g.bots=Array.from({length:6},(_,i)=>!!seats.find(s=>s.seat===i)?.bot);g.seen=Array(6).fill(Date.now());g.deadline=Date.now()+7000;const opening=shuffle(deck(),rng).findIndex((c:any)=>c.r===11)%6;deal(g,rng,opening);
const {error:ie}=await db.from("game_engine_private").insert({room_id:room,engine:g,version:0});if(ie)return reply({error:"Game already starting; refresh"},409);
row={engine:g,version:0};
}
if(!row)return reply({error:"Game not started"},409);
const g=row.engine;g.bots??=Array(6).fill(false);g.seen??=Array(6).fill(Date.now());if(g.bots[seat])return reply({error:"Your seat is now controlled by a bot"},403);let changed=b.action==="start"&&row.version===0;
if(b.action!=="state"&&b.action!=="start"&&b.version!==row.version)return reply({error:"State changed; refresh"},409);
if(b.action==="start"&&!changed)return reply({error:"Already started"},409);
if(changed&&r.host_id!==user.id)return reply({error:"Host required"},403);
const now=Date.now();for(let i=0;i<6;i++){if(!g.bots[i]&&now-g.seen[i]>=30000){g.bots[i]=true;changed=true;}}if(g.bots[seat]&&b.action!=="leave")return reply({error:"Reconnection window expired"},403);if(b.action==="leave"){g.bots[seat]=true;changed=true;}else if(now-g.seen[seat]>=5000){g.seen[seat]=now;changed=true;}const expired=now>=g.deadline;let advanced=b.action==="start";
if(g.phase==="playing"&&(b.action==="play"||b.action==="tick")){
const p=g.turn;let i;
if(expired||g.bots[p]){const choices=legal(g.hands[p],g.book);const best=choices.reduce((a:any,c:any)=>c.r>a.r?c:a);i=g.hands[p].indexOf(best);g.misses[p]++;}
else if(b.action==="play"&&p===seat&&Number.isInteger(b.index)){i=b.index;g.misses[p]=0;}
else if(b.action==="play")return reply({error:"Not your turn"},409);
if(i!==undefined){play(g,p,i);if(g.phase==="pull-off")startPullOff(g,rng);changed=true;advanced=true;}
}else if(g.phase==="pull-off"&&(b.action==="predict"||b.action==="tick")){
const p=g.pull.order[g.pull.index];if(expired||g.bots[p]||b.action==="predict"&&p===seat&&typeof b.higher==="boolean"){predict(g,p,(expired||g.bots[p])?g.pull.reference.r<9:b.higher,rng);changed=true;advanced=true;}
}else if(g.phase==="ready"&&(b.action==="tick"&&expired||b.action==="deal"&&r.host_id===user.id)){deal(g,rng);changed=true;advanced=true;}
if(changed){if(advanced)g.deadline=Date.now()+7000;const {data:ok,error:ce}=await db.rpc("vip_engine_commit",{p_room:room,p_version:row.version,p_engine:g,p_public:visible(g),p_deadline:g.phase==="champion"?null:new Date(g.deadline).toISOString(),p_status:g.phase==="champion"?"finished":"playing"});if(ce||!ok)return reply({error:"State changed; refresh"},409);}
return reply({version:row.version+(changed?1:0),seat,state:visible(g),hand:g.bots[seat]?[]:g.hands?.[seat]??[],deadline:g.deadline,serverTime:Date.now()});
}catch{return reply({error:"Invalid action or request failed"},400);}
});