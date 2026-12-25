// Cách tính tuần, streak và % giữ lời. Xác thực buổi tập do server quyết.
const TYPES={push:'Đẩy',pull:'Kéo',legs:'Chân',cardio:'Cardio',full:'Toàn thân'};
const COLORS=['#4a86e0','#f0b92f','#dcdcd4','#3fa869','#e0483c','#e58bb0'];
const dayStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d};
const addDays=(t,n)=>{const d=dayStart(t);d.setDate(d.getDate()+n);return d};
const weekday=t=>(new Date(t).getDay()+6)%7;           // thứ hai = 0
const weekStart=t=>addDays(t,-weekday(t));
const sameDay=(a,b)=>+dayStart(a)===+dayStart(b);
const canAsk=p=>p.forgot||p.min>=30;
const counts=p=>p.verified?p.flags<2:p.ask&&p.votes>=2;
const daysIn=(posts,id,a,b)=>new Set(posts.filter(p=>p.who===id&&counts(p)&&p.ts>=+a&&p.ts<+b).map(p=>+dayStart(p.ts))).size;
const ymd=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const promiseOf=(m,ws)=>(m.promises||[]).filter(p=>p.from<=ymd(ws)).at(-1)?.n||3;
function stats(posts,m,joined,now){
 const ws=weekStart(now),wk=w=>addDays(ws,-7*w),hit=w=>daysIn(posts,m.id,wk(w),addDays(wk(w),7)),pr=w=>promiseOf(m,wk(w));
 const n=hit(0),promise=pr(0),first=weekStart(joined),partial=weekday(joined)>0;let streak=n>=promise?1:0,got=0,need=0;
 for(let w=1;w<520&&wk(w)>=first&&hit(w)>=pr(w);w++)streak++;
 for(let w=1;w<=4;w++){if(wk(w)<first||(partial&&+wk(w)===+first))continue;got+=Math.min(hit(w),pr(w));need+=pr(w)}
 return {n,promise,streak,kept:need?Math.round(got/need*100):null};
}
