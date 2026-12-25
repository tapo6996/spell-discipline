// Trạng thái của app và luật tính tuần. Xác thực buổi tập do server quyết.
// Trong app, id của chính mình luôn là 'me'. Id thật chỉ dùng lúc gọi server.
const OPEN_MAX=4*36e5;                                     // quá 4 tiếng là quên bấm
const TYPES={push:'Đẩy',pull:'Kéo',legs:'Chân',cardio:'Cardio',full:'Toàn thân'};
const DAYS=['T2','T3','T4','T5','T6','T7','CN'];
const S={ready:false,failed:'',me:null,group:null,places:[],posts:[],active:null,need:30*6e4,more:5,net:true,rest:null,hidden:jget('spell-hidden')||[]};
let off=0;const now=()=>Date.now()+off,ts=s=>+new Date(s);

const dayStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d};
const addDays=(t,n)=>{const d=dayStart(t);d.setDate(d.getDate()+n);return d};
const weekday=t=>(new Date(t).getDay()+6)%7;               // thứ hai = 0
const weekStart=t=>addDays(t,-weekday(t));
const sameDay=(a,b)=>+dayStart(a)===+dayStart(b);
const sameWeek=(a,b)=>+weekStart(a)===+weekStart(b);
const counts=p=>p.verified?p.flags<2:p.ask&&p.votes>=2;    // được tính vào tuần
const longOk=p=>p.forgot||p.end-p.ts>=S.need;              // đủ điều kiện nhờ xác nhận

const people=()=>S.group?.members||[],who=id=>people().find(m=>m.id===id),mine=()=>S.posts.filter(p=>p.who==='me');
const seen=()=>S.posts.filter(p=>who(p.who)&&!S.hidden.includes(p.id));
const promiseAt=(m,ws)=>m.promises.filter(p=>p.from<=+ws).at(-1)?.n||m.promises[0]?.n||3;
const daysIn=(id,a,b)=>new Set(S.posts.filter(p=>p.who===id&&counts(p)&&p.ts>=+a&&p.ts<+b).map(p=>+dayStart(p.ts))).size;
const FAR=5;                                               // server chỉ gửi 42 ngày của bạn bè, nên chắc chắn được 5 tuần đã xong
function stat(m){
 const ws=weekStart(now()),wk=w=>addDays(ws,-7*w),first=weekStart(m.joined),partial=weekday(m.joined)>0,full=Math.max(0,Math.round((ws-first)/6048e5)),deep=m.id==='me'?full:Math.min(full,FAR);
 const hit=w=>daysIn(m.id,wk(w),addDays(wk(w),7)),pr=w=>promiseAt(m,wk(w)),n=hit(0),promise=pr(0);
 let streak=n>=promise?1:0,best=0,run=0,got=0,need=0,w=1;
 for(;w<=deep&&hit(w)>=pr(w);w++)streak++;
 const more=m.id!=='me'&&w>deep&&full>deep;
 for(let i=deep;i>=0;i--){run=hit(i)>=pr(i)?run+1:i===0?run:0;best=Math.max(best,run)}
 for(let i=1;i<=Math.min(4,full);i++){if(partial&&i===full)continue;got+=Math.min(hit(i),pr(i));need+=pr(i)}
 return {n,promise,streak,more,best:Math.max(best,streak),broke:full>0&&!(partial&&full===1)&&hit(1)<pr(1),left:7-weekday(now()),kept:need?Math.round(got/need*100):null};
}

// ---- đổi dữ liệu server thành trạng thái của app ----
const my=id=>id===auth?.uid?'me':id,photoPath=(id,k,u=auth.uid)=>`${u}/${id}/${k}.jpg`;
const proms=l=>(l||[]).map(p=>({from:+new Date(p.from+'T00:00'),n:p.n}));
const toPost=r=>({id:r.id,who:my(r.user_id),ts:ts(r.started_at),end:ts(r.ended_at),min:r.forgot?0:Math.floor((ts(r.ended_at)-ts(r.started_at))/6e4),forgot:r.forgot,type:r.type,place:r.place,sets:r.sets,cap:r.caption,ch:r.ch||'',ev:r.evidence||[],verified:r.verified,ask:r.asked,votes:r.vouch,flags:r.flag,chalk:r.chalk,mine:r.mine,p0:r.photo0?photoPath(r.id,0,r.user_id):null,p1:r.photo1?photoPath(r.id,1,r.user_id):null});
// Phần nháp của buổi đang mở: set, loại, lời nhắn. Nằm trên máy tới lúc đăng.
const DRAFT='spell-sets',KEEP=['sets','type','cap','step','ask','gaveup'];
const saveDraft=()=>{const a=S.active;if(a)jset(DRAFT,{id:a.id,...Object.fromEntries(KEEP.map(k=>[k,a[k]]))})};
function toActive(r){if(!r){jset(DRAFT,null);S.rest=null;return null}
 const d=jget(DRAFT),keep=d?.id===r.id?d:{},old=S.active?.id===r.id?S.active:{sets:[],type:null,cap:'',step:'result',ask:null,gaveup:false,...keep};if(d&&d.id!==r.id)jset(DRAFT,null);
 const start=ts(r.started_at),ended=r.ended_at?ts(r.ended_at):null;
 return Object.assign(old,{id:r.id,start,ended,forgot:r.forgot,ch:r.ch||'',by:ts(r.ch_by),tries:r.tries,shot:!!r.shot_at,acc0:r.loc0,acc1:r.loc1,place:r.place,min:ended?Math.floor((ended-start)/6e4):0,p0:photoPath(r.id,0),p1:r.shot_at?photoPath(r.id,1):null})}
async function loadState(){const t=Date.now(),s=await rpc('my_state');off=ts(s.now)-(t+Date.now())/2;S.need=s.min_secs*1e3;S.places=s.places;
 S.me=s.me&&{id:'me',name:s.me.name,joined:ts(s.me.created_at),promises:proms(s.me.promises)};
 S.group=s.group&&{name:s.group.name,code:s.group.code,owner:my(s.group.owner),members:s.group.members.map(m=>({id:my(m.id),name:m.name,joined:ts(m.joined_at),promises:proms(m.promises)})).sort((a,b)=>(b.id==='me')-(a.id==='me'))};
 S.active=toActive(s.active);S.ready=true;S.failed=''}
async function loadFeed(){S.posts=(await rpc('my_feed')).map(toPost)}
const reload=async()=>{await Promise.all([loadState(),loadFeed()])};
// Những thứ chỉ hỏi một lần trên mỗi máy.
const asked=k=>!!(jget('spell-asked')||{})[k],markAsked=k=>jset('spell-asked',{...jget('spell-asked'),[k]:1});
