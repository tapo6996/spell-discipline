const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),view=$('#view'),KEY=DEMO?'spell-demo':'spell-v2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let S={joined:Date.now(),promises:[{from:0,n:3}],posts:[],places:[],active:null,chalk:{},votes:{},flags:{}};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
let tab='cam',stream=null,facing='environment',run=0,tick=null,onPhoto=null;
function save(){for(;;){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{
 const old=S.posts.filter(p=>p.img||p.img0).sort((a,b)=>a.ts-b.ts)[0];if(!old)return false;old.img=old.img0=''}}}   // hết chỗ thì bỏ ảnh cũ nhất
const ME={id:'me',name:'Mày',color:'#e0483c'},who=id=>id==='me'?ME:FRIENDS.find(f=>f.id===id);
const myPromise=ws=>S.promises.filter(p=>p.from<=ws).at(-1).n;
const all=()=>[...S.posts,...friendPosts().map(p=>({...p,votes:p.votes+(S.votes[p.id]?1:0),flags:p.flags+(S.flags[p.id]?1:0)}))].sort((a,b)=>b.ts-a.ts);
const stat=id=>id==='me'?stats(S.posts,'me',myPromise,S.joined):stats(all(),id,()=>who(id).promise,0);
const av=m=>`<span class="av" style="background:${m.color}">${m.name[0]}</span>`;
const hm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const day=t=>sameDay(t,Date.now())?'Hôm nay':sameDay(t,addDays(Date.now(),-1))?'Hôm qua':new Date(t).toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'});
let tt;function toast(s){const e=$('#toast');e.textContent=s;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3800)}
function sheet(h){const d=$('#sheet');d.innerHTML=h;if(!d.open)d.showModal()}
const ART={push:'M40 100H160M52 72V128M66 62V138M134 62V138M148 72V128',pull:'M40 45H160M62 45V30M138 45V30M80 45L88 85M120 45L112 85M88 85Q100 95 112 85L116 130H84ZM90 130V168M110 130V168M100 62a10 10 0 1 0 .1 0',legs:'M35 62H165M48 42V82M152 42V82M100 48a10 10 0 1 0 .1 0M100 70L88 115L128 122L120 165M82 72L118 72',cardio:'M45 125Q70 122 82 92L112 112Q150 118 160 138V148H45ZM88 98L80 108M98 105L90 115M25 100H50M20 78H62',full:'M75 90Q70 52 100 52Q130 52 125 90M75 90Q48 158 100 158Q152 158 125 90Z'};
const art=(p,end)=>`<svg class="art" viewBox="0 0 200 200" role="img" aria-label="${TYPES[p.type]}"><rect width="200" height="200" fill="${end?who(p.who).color:'#3b433f'}"/><g fill="none" stroke="${end?'#1c211f':'#f2f0e7'}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" filter="url(#chalk)"><path d="${ART[p.type]}"/>${end?Array.from({length:p.n||0},(_,i)=>`<path d="M${182-i*13} 14v24"/>`).join(''):''}</g></svg>`;
const shot=(p,end)=>{const s=end?p.img:p.img0;return s?`<img src="${esc(s)}" alt="${end?'Ảnh cuối buổi':'Ảnh đầu buổi'}">`:p.who==='me'?'<div class="noimg">Không có ảnh</div>':art(p,end)};
const evList=ev=>`<ul class="ev">${ev.map(e=>`<li class="${e.ok?'y':'n'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.ok?'M5 13l4 4L19 7':'M6 12h12'}"/></svg><span>${esc(e.label)}</span></li>`).join('')}</ul>`;
const ICON={cam:'M4 10v4M7 7v10M17 7v10M20 10v4M7 12h10',feed:'M5 4h14v11H5zM5 19h9',group:'M9 5a3.500 3.500 0 1 0 .1 0M2 20q1-6 7-6t7 6M16 5.500a3 3 0 0 1 0 6M18 14.500q4 1 4 5.500',me:'M12 4a4 4 0 1 0 .1 0M4 21q1-7 8-7t8 7'};
function nav(){$('#nav').innerHTML=[['cam','Tập'],['feed','Anh em'],['group','Nhóm'],['me','Tao']].map(([k,l])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${l}</button>`).join('')}
function go(t){tab=t;render();scrollTo(0,0)}
function render(){run++;clearInterval(tick);stopCam();nav();const a=S.active;({cam:!a?startPage:a.done?finishForm:a.ch?challengePage:livePage,feed,group,me:mePage})[tab]();
 if(DEMO)view.insertAdjacentHTML('afterbegin','<p class="demo">Chế độ thử: 10 giây thay cho 30 phút, ảnh và vị trí là giả.</p>')}
function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null}

// ---- camera và vị trí ----
const camBox=label=>`<div class="frame"><video playsinline muted autoplay hidden></video><div class="nocam"><p>${DEMO?'Ảnh giả. Bấm nút tròn.':'Đang mở camera…'}</p></div></div>
 <div class="shoot"><span></span><button class="shutter" aria-label="${label}"></button><button class="flip" aria-label="Đổi camera trước, sau"><svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5"/></svg></button></div>`;
async function openCam(cb){onPhoto=cb;$('.shutter').onclick=snap;$('.flip').onclick=()=>{facing=facing==='user'?'environment':'user';stopCam();run++;openCam(cb)};
 if(DEMO)return;const r=run;
 try{if(!navigator.mediaDevices?.getUserMedia)throw 0;
  const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280}},audio:false});
  if(r!==run){st.getTracks().forEach(t=>t.stop());return}
  stream=st;const v=$('.frame video');v.srcObject=st;v.hidden=false;v.classList.toggle('mirror',facing==='user');$('.nocam')?.remove();
 }catch{const e=$('.nocam');if(r===run&&e)e.innerHTML='<p>Chưa mở được camera trong app. Cho phép camera trong cài đặt trình duyệt rồi mở lại.</p><p class="dim sm">Vẫn bấm nút tròn để chụp bằng camera của máy được, nhưng buổi này sẽ không được xác thực.</p>'}
}
function shrink(src,w,h,mirror){const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d'),m=Math.min(w,h);if(mirror){x.translate(640,0);x.scale(-1,1)}x.drawImage(src,(w-m)/2,(h-m)/2,m,m,0,0,640,640);return c.toDataURL('image/jpeg',.7)}
function fakePhoto(){const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d');x.fillStyle=S.active?'#4a86e0':'#a9b1ab';x.fillRect(0,0,640,640);x.fillStyle='#1c211f';x.fillRect(120,305,400,30);[150,200,410,460].forEach(X=>x.fillRect(X,220,30,200));return c.toDataURL('image/jpeg',.7)}
function snap(){if(DEMO)return onPhoto(fakePhoto(),true);const v=$('.frame video');if(stream&&v.videoWidth)onPhoto(shrink(v,v.videoWidth,v.videoHeight,facing==='user'),true);else $('#file').click()}
$('#file').onchange=e=>{const f=e.target.files[0],cb=onPhoto;e.target.value='';if(!f||!cb)return;const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const s=shrink(i,i.naturalWidth,i.naturalHeight);URL.revokeObjectURL(u);cb(s,false)};i.onerror=()=>{URL.revokeObjectURL(u);toast('Ảnh này không đọc được. Chụp lại tấm khác nha.')};i.src=u};
const getLoc=()=>new Promise(r=>{if(DEMO)return setTimeout(()=>r({lat:10.7769,lng:106.7009,acc:12}),500);if(!navigator.geolocation)return r(null);navigator.geolocation.getCurrentPosition(p=>r({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}),()=>r(null),{enableHighAccuracy:true,timeout:15e3,maximumAge:0})});
const placeOf=l=>okLoc(l)?S.places.find(p=>dist(p,l)<=NEAR):null;

// ---- 1. bắt đầu ----
function startPage(){const s=stat('me'),done=S.posts.some(p=>counts(p)&&sameDay(p.ts,Date.now()));
 view.innerHTML=`<div class="row"><h1 class="grow">${done?'Hôm nay xong rồi':'Bắt đầu buổi tập'}</h1><span class="dim sm">Tuần này ${s.n}/${s.promise}</span></div>
 ${camBox('Chụp để bắt đầu buổi tập')}<p class="dim how">Chụp một tấm ở chỗ tập để bắt đầu. Tập xong quay lại bấm kết thúc, đủ 30 phút thì buổi này được xác thực.</p>`;
 openCam((img,live)=>{S.active={start:Date.now(),img0:img,live,loc:null,sets:[],type:'push'};if(!save())toast('Máy hết chỗ lưu. Tắt app là mất buổi này.');render();startLoc()});
}
async function startLoc(){const a=S.active;if(!a)return;a.locating=true;paintPlace();const l=await getLoc();if(S.active!==a)return;delete a.locating;a.loc=l;const p=placeOf(l);a.place=p?.name||'';save();paintPlace();
 if(okLoc(l)&&!p&&S.places.length<3&&!a.done&&tab==='cam')askPlace()}
function askPlace(){sheet(`<h2 style="margin-top:0">Lưu chỗ tập này?</h2><p class="dim">Anh em chỉ thấy tên mày đặt, không thấy bản đồ. Lưu được tối đa 3 chỗ.</p><label for="pn">Tên chỗ tập</label><input type="text" id="pn" maxlength="24" value="${S.places.length?'':'Phòng quen'}"><button class="btn" id="ps">Lưu chỗ này</button><button class="btn alt" data-close>Để sau</button>`);
 $('#ps').onclick=()=>{const n=$('#pn').value.trim(),a=S.active;if(!n)return $('#pn').focus();if(!a?.loc)return $('#sheet').close();S.places.push({name:n,lat:a.loc.lat,lng:a.loc.lng});a.place=n;save();$('#sheet').close();paintPlace()}}
function paintPlace(){const e=$('#place'),a=S.active;if(!e||!a)return;const early=Date.now()-a.start<10*6e4;
 e.innerHTML=a.locating?'<span class="dim">Đang lấy vị trí…</span>':okLoc(a.loc)?`<span>${esc(a.place||'Chỗ mới, chưa lưu')}</span>${!a.place&&S.places.length<3?'<button class="link" id="sv">Lưu</button>':''}`:`<span>${a.loc?'Vị trí chưa đủ chính xác':'Chưa có vị trí'}</span>${early?'<button class="link" id="rl">Thử lại</button>':''}`;
 if($('#rl'))$('#rl').onclick=startLoc;if($('#sv'))$('#sv').onclick=askPlace}

// ---- 2. đang tập ----
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1e3)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return (h?h+':':'')+p(Math.floor(s/60)%60)+':'+p(s%60)};
function lastSet(){return S.active.sets.at(-1)||S.posts.flatMap(p=>p.sets||[]).at(-1)||{}}
function livePage(){const a=S.active,old=Date.now()-a.start>MAX_MS,l=lastSet();
 if(old){view.innerHTML=`<h1>Buổi này còn mở</h1><p class="dim" style="margin:10px 0 20px">Mày bắt đầu lúc ${hm(a.start)}, ${day(a.start).toLowerCase()} mà chưa bấm kết thúc. Đóng lại rồi nhờ hai người trong nhóm xác nhận thì vẫn được tính.</p><button class="btn" id="close">Đóng buổi này</button>`;
  $('#close').onclick=()=>{a.done={img:'',end:a.start,loc:null,forgot:true,inTime:false};save();render()};return}
 view.innerHTML=`<div class="live"><div class="pic mini"><img src="${a.img0}" alt="Ảnh đầu buổi"></div><div class="grow"><b id="clock" class="num" role="timer"></b><span id="left" class="dim sm"></span></div></div>
 <div class="bar"><i id="prog"></i></div><div class="placeline sm" id="place"></div>
 <h2>Ghi set</h2><div class="sets">${a.sets.map((s,i)=>`<div class="mem row"><b class="grow">${esc(s.lift)}</b><span class="num" style="font-size:21px">${s.kg}kg × ${s.reps}</span><button class="link" data-del="${i}" aria-label="Xóa set ${i+1}">Xóa</button></div>`).join('')||'<p class="dim sm">Không bắt buộc. Ghi để lần sau biết đường mà tăng tạ.</p>'}</div>
 <label for="lift">Bài tập</label><input type="text" id="lift" maxlength="24" placeholder="Bench press" value="${esc(l.lift)}">
 <div class="three two"><div><label for="kg">Kg</label><input type="number" id="kg" inputmode="decimal" min="0" max="999" step="any" value="${l.kg??''}"></div><div><label for="reps">Reps</label><input type="number" id="reps" inputmode="numeric" min="1" max="999" value="${l.reps??''}"></div><button class="btn alt" id="add">Thêm set</button></div>
 <button class="btn wide" id="end">Kết thúc buổi tập</button><button class="link center" id="drop">Hủy buổi này</button>`;
 paintPlace();const paint=()=>{const ms=Date.now()-a.start,ok=ms>=MIN_MS;$('#clock').textContent=clock(ms);$('#left').textContent=ok?'Đủ giờ rồi, muốn kết thúc lúc nào cũng được':`Còn ${clock(MIN_MS-ms+999)} nữa là đủ giờ`;$('#prog').style.width=Math.min(100,ms/MIN_MS*100)+'%';if(ms>MAX_MS)render()};paint();tick=setInterval(paint,1e3);
 $('#add').onclick=()=>{const lift=$('#lift').value.trim(),kg=Math.min(999,Math.max(0,parseFloat($('#kg').value)||0)),reps=Math.min(999,Math.round(parseFloat($('#reps').value)||0));if(!lift)return $('#lift').focus();if(reps<1)return $('#reps').focus();a.sets.push({lift,kg,reps});save();const y=scrollY;render();scrollTo(0,y)};
 $$('[data-del]').forEach(b=>b.onclick=()=>{a.sets.splice(+b.dataset.del,1);save();render()});
 $('#drop').onclick=()=>{sheet('<h2 style="margin-top:0">Hủy buổi này?</h2><p class="dim">Ảnh đầu buổi và các set đã ghi sẽ mất.</p><button class="btn" id="yes">Hủy buổi</button><button class="btn alt" data-close>Tập tiếp</button>');$('#yes').onclick=()=>{S.active=null;save();$('#sheet').close();render()}};
 $('#end').onclick=()=>{if(Date.now()-a.start>=MIN_MS)return beginEnd();sheet(`<h2 style="margin-top:0">Mới ${mins(Date.now()-a.start)} phút</h2><p class="dim">Kết thúc bây giờ thì vẫn đăng được, nhưng buổi này không được xác thực và không tính vào tuần.</p><button class="btn" data-close>Tập tiếp</button><button class="btn alt" id="yes">Vẫn kết thúc</button>`);$('#yes').onclick=()=>{$('#sheet').close();beginEnd()}};
}
// ---- 3. ảnh ngẫu nhiên ----
function beginEnd(){const a=S.active;a.end=Date.now();a.tries=1;a.ch={...challenge(),by:Date.now()+CH_MS};save();render();endLoc()}
async function endLoc(){const a=S.active;if(!a)return;a.ending=true;const l=await getLoc();if(S.active!==a)return;delete a.ending;a.loc2=l;if(a.done)a.done.loc=l;save();paintEv()}
function challengePage(){const a=S.active,c=a.ch,over=()=>Date.now()>c.by;
 if(over())return missed();
 view.innerHTML=`<div class="row"><h1 class="grow">${esc(c.text)}</h1><b class="num count" id="cd" role="timer"></b></div>${camBox('Chụp ảnh theo yêu cầu')}<p class="dim how">Anh em sẽ thấy cả yêu cầu lẫn ảnh, nên chụp cho đúng.</p>`;
 const paint=()=>{if(over())return render();$('#cd').textContent=Math.ceil((c.by-Date.now())/1e3)};paint();tick=setInterval(paint,250);
 openCam((img,live)=>{a.done={img,live,end:a.end,loc:a.loc2||null,inTime:Date.now()<=c.by};save();render()});
}
function missed(){const a=S.active;view.innerHTML=`<h1>Hết 60 giây</h1><p class="dim" style="margin:10px 0 20px">${a.tries<2?'Còn một lần nữa, với yêu cầu khác.':'Hết lượt chụp rồi. Buổi này vẫn đăng được nhưng chưa được xác thực.'}</p><button class="btn" id="nx">${a.tries<2?'Chụp lần cuối':'Xem lại buổi tập'}</button>`;
 $('#nx').onclick=()=>{if(a.tries<2){a.tries++;a.ch={...challenge(),by:Date.now()+CH_MS}}else a.done={img:'',end:a.end,loc:a.loc2||null,inTime:false};save();render()}}
// ---- 4. đăng ----
function paintEv(){const a=S.active,e=$('#ev');if(!a?.done||!e)return;const ev=evidence(a),ok=ev.every(x=>x.ok),wait=a.ending;
 $('#evh').textContent=wait?'Đang kiểm tra vị trí…':ok?'Đã xác thực':'Chưa xác thực';e.innerHTML=wait?'':evList(ev)+(!a.done.forgot&&okLoc(a.loc)&&!okLoc(a.done.loc)?'<button class="link" id="rl2">Lấy lại vị trí</button>':'');$('#post').disabled=!!wait;if($('#rl2'))$('#rl2').onclick=()=>{endLoc();paintEv()}}
function finishForm(){const a=S.active,d=a.done;
 view.innerHTML=`<div class="duo">${shot({who:'me',img0:a.img0},false)}${shot({who:'me',img:d.img},true)}</div><h2 id="evh"></h2><div id="ev"></div>
 <label>Hôm nay tập gì</label><div class="chips">${Object.entries(TYPES).map(([k,l])=>`<button data-type="${k}" aria-pressed="${a.type===k}">${l}</button>`).join('')}</div>
 <label for="cap">Nói gì với anh em</label><input type="text" id="cap" maxlength="60" placeholder="Bỏ trống cũng được" value="${esc(a.cap)}"><button class="btn wide" id="post">Đăng cho anh em</button>`;
 paintEv();$('#cap').oninput=e=>{a.cap=e.target.value};
 $$('[data-type]').forEach(b=>b.onclick=()=>{a.type=b.dataset.type;save();$$('[data-type]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('#post').onclick=()=>{const ev=evidence(a),before=stat('me'),p={id:'me'+a.start,who:'me',ts:a.start,end:d.end,min:d.forgot?0:mins(d.end-a.start),forgot:!!d.forgot,type:a.type,cap:(a.cap||'').trim(),place:a.place||'',sets:a.sets,img0:a.img0,img:d.img,ch:a.ch?.text||'',ev,verified:ev.every(x=>x.ok),ask:false,votes:0,flags:0};
  S.posts.push(p);S.active=null;const ok=save(),now=stat('me');go('feed');toast(!ok?'Máy hết chỗ lưu. Tắt app là mất buổi này.':!p.verified?'Đã đăng. Buổi này chưa được xác thực.':now.streak>before.streak?`Đủ ${now.promise} buổi. Streak ${now.streak} tuần.`:now.n>before.n?`Đã xác thực. Tuần này ${now.n}/${now.promise} buổi.`:'Đã xác thực. Mỗi ngày chỉ tính một buổi.')};
}
// ---- feed ----
const best=p=>[...(p.sets||[])].sort((a,b)=>b.kg-a.kg)[0];
const askedThisWeek=p=>S.posts.some(q=>q.ask&&+weekStart(q.ts)===+weekStart(p.ts));
function status(p){return p.verified?(p.flags>=2?'Bị báo ảnh không khớp':'Đã xác thực'):counts(p)?'Anh em đã xác nhận':p.ask?`Chờ xác nhận, ${p.votes}/2 người`:'Chưa xác thực'}
function feed(){view.innerHTML=`<h1>Anh em</h1><p class="dim sm" style="margin:4px 0 18px">Khoa, Linh, Đức, Vy là bạn mẫu.</p>`+all().slice(0,20).map(p=>{const m=who(p.who),b=best(p),mine=p.who==='me',ok=counts(p);
 return `<article class="post"><div class="row">${av(m)}<div class="grow"><b>${m.name}</b><div class="dim sm">${day(p.ts)}, ${hm(p.ts)}${!p.forgot?' – '+hm(p.end):''}${p.place?', '+esc(p.place):''}</div></div></div>
 <div class="pic">${shot(p,!p.forgot&&(!mine||!!p.img))}${!p.forgot&&(!mine||p.img)?`<button class="inset" data-swap aria-label="Đổi ảnh đầu và cuối buổi">${shot(p,false)}</button>`:''}${p.cap?`<div class="cap">${esc(p.cap)}</div>`:''}</div>
 <div class="stats"><div><b class="num">${TYPES[p.type]}</b><span>Buổi tập</span></div>${!p.forgot?`<div><b class="num">${p.min}</b><span>Phút</span></div>`:''}${b?`<div><b class="num">${b.kg}kg × ${b.reps}</b><span>${esc(b.lift)}</span></div>`:''}</div>
 <details><summary class="${ok?'ok':'no'}">${status(p)}</summary>${evList(p.ev)}${p.ch?`<p class="dim sm">Yêu cầu cuối buổi: ${esc(p.ch)}</p>`:''}${!mine&&p.verified?`<button class="link" data-flag="${p.id}">${S.flags[p.id]?'Bỏ báo ảnh không khớp':'Ảnh không khớp yêu cầu'}</button>${S.flags[p.id]?'<p class="dim sm">1/2 người báo. Đủ 2 người thì buổi này không tính.</p>':''}`:''}</details>
 <div class="acts">${mine?`<button data-share="${p.id}">Lưu ảnh đăng story</button>${!p.verified&&!p.ask&&canAsk(p)&&!askedThisWeek(p)?`<button data-ask="${p.id}">Nhờ anh em xác nhận</button>`:''}`:`${p.ask?`<button data-vote="${p.id}" class="${S.votes[p.id]?'on':''}">${S.votes[p.id]?'Đã xác nhận':'Tao thấy nó tập thật'}</button>`:''}<button data-chalk="${p.id}" class="${S.chalk[p.id]?'on':''}">${S.chalk[p.id]?'Đã ném phấn':'Ném phấn'}</button>`}</div></article>`}).join('')}
// ---- nhóm ----
const pips=s=>`<div class="pips" role="img" aria-label="${s.n} trên ${s.promise} buổi">${Array.from({length:Math.max(s.n,s.promise)},(_,i)=>`<i class="${i<s.n?(i>=s.promise?'o':'x'):''}"></i>`).join('')}</div>`;
function group(){const left=7-weekday(Date.now()),rows=[ME,...FRIENDS].map(m=>({m,s:stat(m.id)})).sort((a,b)=>(b.s.kept??-1)-(a.s.kept??-1)||b.s.streak-a.s.streak);
 view.innerHTML=`<h1>Ai giữ lời</h1><p class="dim" style="margin-top:4px">${left===1?'Hôm nay là ngày cuối tuần này':`Tuần này còn ${left} ngày, tính cả hôm nay`}</p><div style="margin-top:18px">${rows.map(({m,s})=>`<div class="mem row">${av(m)}<div class="grow"><b>${m.name}</b>${pips(s)}<span class="dim sm">${s.n}/${s.promise} buổi${s.streak?`, streak ${s.streak}${s.streak>=5&&m.id!=='me'?'+':''} tuần`:''}</span></div><div class="pct"><b class="num">${s.kept==null?'Mới':s.kept+'%'}</b>${s.kept==null?'':'<span class="dim sm">giữ lời</span>'}</div></div>`).join('')}</div>
 <h2>Cách tính</h2><p class="dim">Mỗi người tự hứa số buổi một tuần. % giữ lời lấy từ 4 tuần đã xong. Chỉ buổi đã xác thực, hoặc được hai người xác nhận, mới tính. Mỗi ngày tính một buổi.</p>`}
// ---- hồ sơ ----
function mePage(){const s=stat('me'),now=Date.now(),start=addDays(weekStart(now),-21),ws=+weekStart(now),next=S.promises.find(p=>p.from>ws),want=(next||{n:s.promise}).n,top={};
 S.posts.forEach(p=>(p.sets||[]).forEach(q=>{const k=q.lift.toLowerCase();if(!top[k]||q.kg>top[k].kg)top[k]=q}));
 view.innerHTML=`<div class="stats hero"><div><b class="num">${s.streak}</b><span>Tuần giữ lời liên tiếp</span></div><div><b class="num">${s.n}/${s.promise}</b><span>Buổi tuần này</span></div><div><b class="num">${s.kept==null?'Mới':s.kept+'%'}</b><span>Giữ lời 4 tuần</span></div></div>
 <h2>Bốn tuần gần đây</h2><div class="cal">${Array.from({length:28},(_,i)=>{const d=addDays(start,i),ps=S.posts.filter(p=>sameDay(p.ts,d));return `<i class="${ps.some(counts)?'x':ps.length?'u':''} ${sameDay(d,now)?'t':''} ${+d>now?'f':''}">${d.getDate()}</i>`}).join('')}</div><p class="dim sm" style="margin-top:8px">Ô trắng là buổi được tính, ô viền là buổi chưa xác thực.</p>
 <h2>Tạ nặng nhất</h2>${Object.values(top).map(q=>`<div class="mem row"><b class="grow">${esc(q.lift)}</b><span class="num" style="font-size:22px">${q.kg}kg × ${q.reps}</span></div>`).join('')||'<p class="dim">Ghi set lúc tập, kỷ lục sẽ hiện ở đây.</p>'}
 <h2>Cam kết mỗi tuần</h2><div class="chips">${[2,3,4,5,6].map(n=>`<button data-promise="${n}" aria-pressed="${n===want}">${n} buổi</button>`).join('')}</div><p class="dim sm" style="margin-top:8px">${next?`Tuần này vẫn là ${s.promise} buổi. Từ tuần sau là ${next.n} buổi.`:'Đổi thì tuần sau mới áp dụng.'}</p>
 <h2>Chỗ tập</h2>${S.places.map((p,i)=>`<div class="mem row"><b class="grow">${esc(p.name)}</b><button class="link" data-place="${i}">Xóa</button></div>`).join('')||'<p class="dim">Chỗ tập được lưu lúc mày bắt đầu buổi đầu tiên.</p>'}
 <button class="btn alt" id="reset" style="margin-top:32px">Xóa hết dữ liệu</button>`;
 $('#reset').onclick=()=>{sheet('<h2 style="margin-top:0">Xóa hết buổi tập của mày?</h2><p class="dim">Ảnh, streak và chỗ tập trên máy này sẽ mất, không lấy lại được.</p><button class="btn" id="yes">Xóa hết</button><button class="btn alt" data-close>Giữ lại</button>');$('#yes').onclick=()=>{localStorage.removeItem(KEY);location.reload()}}}
function setPromise(n){const now=Date.now(),ws=+weekStart(now),nx=+addDays(ws,7),fresh=+weekStart(S.joined)===ws&&!S.posts.length&&!S.active;
 if(fresh)S.promises=[{from:0,n}];else{S.promises=S.promises.filter(p=>p.from<nx);if(myPromise(ws)!==n)S.promises.push({from:nx,n})}save();const y=scrollY;render();scrollTo(0,y)}

async function share(id){const p=S.posts.find(x=>x.id===id);if(!p)return;await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.fillStyle='#1c211f';x.fillRect(0,0,1080,1920);
 const put=async(src,X,Y,z,r)=>{if(!src)return;const i=new Image;i.src=src;await i.decode();x.save();x.beginPath();x.roundRect(X,Y,z,z,r);x.clip();x.drawImage(i,X,Y,z,z);x.restore()};
 await put(p.img||p.img0,60,250,960,90);if(p.img&&p.img0){x.fillStyle='#1c211f';x.beginPath();x.roundRect(90,280,296,296,56);x.fill();await put(p.img0,98,288,280,48)}
 const T=(s,X,Y,z,col='#f2f0e7')=>{x.fillStyle=col;x.font=`700 ${z}px "Barlow Condensed",sans-serif`;x.fillText(s,X,Y,960)},b=best(p),s=stat('me');
 T('Spell Discipline',60,185,64,'#f0b92f');T(p.cap||'Xong buổi '+TYPES[p.type],60,1340,84);T(`${TYPES[p.type]}${!p.forgot?`, ${p.min} phút`:''}`,60,1450,68,'#a9b1ab');if(b)T(`${b.lift} ${b.kg}kg × ${b.reps}`,60,1545,68,'#a9b1ab');T(`Tuần này ${s.n}/${s.promise} buổi`+(s.streak?`, streak ${s.streak} tuần`:''),60,1690,68);
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),f=new File([blob],'spell-discipline.png',{type:'image/png'});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Đã lưu ảnh story.')}
const flip=(o,id)=>{o[id]?delete o[id]:o[id]=1;save();const y=scrollY,open=[...$$('details')].map(d=>d.open);render();$$('details').forEach((d,i)=>d.open=open[i]);scrollTo(0,y)};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab)go(d.tab);else if(d.chalk)flip(S.chalk,d.chalk);else if(d.vote)flip(S.votes,d.vote);else if(d.flag)flip(S.flags,d.flag);
 else if(d.share)share(d.share).catch(()=>toast('Chưa tạo được ảnh. Bấm lại lần nữa.'));else if(d.promise)setPromise(+d.promise);
 else if(d.place){S.places.splice(+d.place,1);save();render()}
 else if(d.ask){const p=S.posts.find(x=>x.id===d.ask);p.ask=true;save();render();toast(DEMO?'Đã nhờ. Chờ hai người xác nhận.':'Đã ghi nhận. Bản này chưa có bạn thật để xác nhận.');if(DEMO)setTimeout(()=>{p.votes=2;save();if(tab==='feed')render();toast('Khoa và Vy đã xác nhận buổi này.')},2500)}
 else if('swap' in d){const pic=b.parentElement,big=pic.firstElementChild,small=b.firstElementChild;pic.prepend(small);b.append(big)}
 else if('close' in d)$('#sheet').close()});
document.addEventListener('visibilitychange',()=>{const a=S.active;if(tab==='cam'&&(!a||(a.ch&&!a.done))){if(document.hidden){run++;stopCam()}else render()}});
if(S.active){delete S.active.locating;delete S.active.ending}
render();
