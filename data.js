// Luật xác thực, tính tuần và bạn mẫu. Khi có server, thay friendPosts() và tính giờ ở server.
const DEMO=new URLSearchParams(location.search).has('demo');
const DAY=864e5,MIN_MS=DEMO?1e4:30*6e4,MAX_MS=4*36e5,CH_MS=6e4,NEAR=200;
const TYPES={push:'Đẩy',pull:'Kéo',legs:'Chân',cardio:'Cardio',full:'Toàn thân'};
const LIFTS={push:'Bench press',pull:'Barbell row',legs:'Squat',full:'Deadlift'},SCALE={push:.7,pull:.7,legs:1,full:1.2};
const OBJ=['cái tạ hoặc máy vừa dùng','đôi giày đang mang','bình nước của mày','sàn chỗ mày đang đứng','khăn hoặc áo khoác của mày'];
const challenge=()=>{const n=1+Math.floor(Math.random()*4);return {text:`Chụp ${OBJ[Math.floor(Math.random()*OBJ.length)]}, kèm ${n} ngón tay`,n}};
const FRIENDS=[
 {id:'khoa',name:'Khoa',color:'#4a86e0',promise:4,days:[0,1,3,5],hour:18,types:['push','pull','legs','push'],kg:70,reps:8,place:'Phòng quen',caps:['Ngực hôm nay cháy','Máy đông vẫn tập','','Thứ bảy không nghỉ']},
 {id:'linh',name:'Linh',color:'#f0b92f',promise:3,days:[0,2,4],hour:6,types:['legs','full','cardio'],kg:50,reps:10,place:'Phòng quen',caps:['Sáng sớm vắng, sướng','','5km trước khi trời nóng']},
 {id:'duc',name:'Đức',color:'#dcdcd4',promise:3,days:[1,3],hour:19,types:['push','pull'],kg:40,reps:10,place:'Nhà',caps:['','Điện thoại hết pin giữa buổi']},
 {id:'vy',name:'Vy',color:'#3fa869',promise:5,days:[0,1,2,4,5],hour:7,types:['pull','cardio','legs','push','full'],kg:80,reps:5,place:'Phòng quen',caps:['','Mưa vẫn chạy','','','Đủ năm buổi']}
];
const dayStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d};
const addDays=(t,n)=>{const d=dayStart(t);d.setDate(d.getDate()+n);return d};
const weekday=t=>(new Date(t).getDay()+6)%7;           // thứ hai = 0
const weekStart=t=>addDays(t,-weekday(t));
const weekNo=t=>Math.round((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/DAY-4)/7);
const sameDay=(a,b)=>+dayStart(a)===+dayStart(b);
function dist(a,b){const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742e3*Math.asin(Math.sqrt(x))}
const mins=ms=>Math.floor(ms/MIN_MS*30);   // chế độ thử: 10 giây = 30 phút
const okLoc=l=>!!l&&l.acc<=300;
const samePlace=(a,b)=>okLoc(a)&&okLoc(b)&&dist(a,b)<=NEAR;
// Bốn điều kiện. Đủ cả bốn thì buổi được xác thực.
function evidence(a){const d=a.done,ms=d.end-a.start,m=mins(ms);return [
 d.forgot?{ok:false,label:'Quên bấm kết thúc'}:{ok:ms>=MIN_MS,label:ms>=MIN_MS?`Tập ${m} phút`:`Mới ${m} phút, cần đủ 30`},
 {ok:samePlace(a.loc,d.loc),label:samePlace(a.loc,d.loc)?'Đầu và cuối buổi cùng một chỗ':!okLoc(a.loc)?'Thiếu vị trí lúc bắt đầu':!okLoc(d.loc)?'Thiếu vị trí lúc kết thúc':'Đầu và cuối buổi khác chỗ'},
 {ok:!!d.img&&d.inTime,label:d.img&&d.inTime?'Chụp ảnh ngẫu nhiên trong 60 giây':'Không kịp chụp ảnh ngẫu nhiên'},
 {ok:a.live&&(!d.img||d.live),label:a.live&&(!d.img||d.live)?'Chụp thẳng trong app':'Ảnh không chụp thẳng trong app'}]}
function friendPosts(now=Date.now()){
 const out=[];
 for(let w=-4;w<=0;w++){const ws=addDays(weekStart(now),w*7);
  for(const f of FRIENDS)f.days.forEach((d,i)=>{
   if(f.id==='khoa'&&d===5&&w%2)return;
   if(f.id==='duc'&&d===3&&w<0)return;
   const t=addDays(ws,d);t.setHours(f.hour,(i*17+weekNo(ws)*7)%50);
   const min=40+(i*13+weekNo(ws)*5)%35;if(+t+min*6e4>now)return;
   const k=f.types[i],dead=f.id==='duc'&&d===3,n=1+(i+weekNo(ws))%4;
   out.push({id:f.id+ +t,who:f.id,ts:+t,end:+t+min*6e4,min:dead?0:min,forgot:dead,type:k,n,cap:f.caps[i],place:f.place,
    sets:k==='cardio'?[]:[{lift:LIFTS[k],kg:Math.round(f.kg*SCALE[k]/2.5)*2.5+w*2.5+5,reps:f.reps}],
    ch:dead?'':`Chụp ${OBJ[(i+weekNo(ws))%OBJ.length]}, kèm ${n} ngón tay`,
    ev:dead?[{ok:false,label:'Quên bấm kết thúc'}]:[{ok:true,label:`Tập ${min} phút`},{ok:true,label:'Đầu và cuối buổi cùng một chỗ'},{ok:true,label:'Chụp ảnh ngẫu nhiên trong 60 giây'},{ok:true,label:'Chụp thẳng trong app'}],
    verified:!dead,ask:dead,votes:dead?1:0,flags:0});
  })}
 return out;
}
// Tính = đã xác thực và chưa bị 2 người báo, hoặc được 2 người xác nhận.
// Buổi tự kết thúc trước 30 phút thì không ai cứu được.
const canAsk=p=>p.forgot||p.min>=30;
const counts=p=>p.verified?p.flags<2:canAsk(p)&&p.ask&&p.votes>=2;
const daysIn=(posts,id,a,b)=>new Set(posts.filter(p=>p.who===id&&counts(p)&&p.ts>=+a&&p.ts<+b).map(p=>+dayStart(p.ts))).size;
function stats(posts,id,promiseAt,joined,now=Date.now()){
 const ws=weekStart(now),wk=w=>[addDays(ws,-7*w),addDays(ws,-7*w+7)],hit=w=>{const [a,b]=wk(w);return daysIn(posts,id,a,b)};
 const n=hit(0),promise=promiseAt(+ws);let streak=n>=promise?1:0;
 for(let w=1;w<520&&hit(w)>=promiseAt(+wk(w)[0]);w++)streak++;
 const first=joined?+weekStart(joined)+0:0,partial=joined&&weekday(joined)>0;let got=0,need=0;
 for(let w=1;w<=4;w++){const a=+wk(w)[0],pr=promiseAt(a);if(joined&&(a<first||(partial&&a===first)))continue;got+=Math.min(hit(w),pr);need+=pr}
 return {n,promise,streak,kept:need?Math.round(got/need*100):null};
}
