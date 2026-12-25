const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),view=$('#view');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let st=null,posts=[],off=0,tab='cam',stream=null,facing='environment',run=0,tick=null,onPhoto=null,locating=false,ev=null,draft={type:'push',cap:''},signup=true,busy=false;
const now=()=>Date.now()+off,A=()=>st?.active,ts=s=>+new Date(s);
const invite=()=>/^#[a-z0-9]{12}$/.test(location.hash)?location.hash.slice(1):'';
const people=()=>st.group?.members||[],who=id=>id===st.me.id?{...st.me,name:'Mày'}:people().find(m=>m.id===id);
const path=(id,k,u=st.me.id)=>`${u}/${id}/${k}.jpg`;
const stat=m=>stats(posts,m,m.joined_at?ts(m.joined_at):ts(st.me.created_at),now());
const setsOf=()=>{const s=jget('spell-sets');return s&&s.id===A()?.id?s.sets:[]},putSets=s=>jset('spell-sets',{id:A().id,sets:s});
const av=m=>`<span class="av" style="background:${COLORS[m.color]||COLORS[0]}">${esc([...m.name][0].toUpperCase())}</span>`;
const hm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const day=t=>sameDay(t,now())?'Hôm nay':sameDay(t,addDays(now(),-1))?'Hôm qua':new Date(t).toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'});
let tt;function toast(s){const e=$('#toast');e.textContent=s;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),4200)}
function sheet(h){const d=$('#sheet');d.innerHTML=h;if(!d.open)d.showModal()}
const shut=()=>$('#sheet').open&&$('#sheet').close();
// Chạy một việc cần mạng: khóa nút, báo lỗi, không để bấm hai lần.
async function act(fn,b){if(busy)return;busy=true;if(b)b.disabled=true;try{return await fn()}catch(e){if(e.kind==='out'){st=null;shut();render()}toast(e.kind?e.message:'Có lỗi lạ. Thử lại nha.');if(!e.kind)console.error(e)}finally{busy=false;if(b?.isConnected)b.disabled=false}}

// ---- dữ liệu ----
const toPost=r=>({id:r.id,who:r.user_id,ts:ts(r.started_at),end:ts(r.ended_at),min:r.forgot?0:Math.floor((ts(r.ended_at)-ts(r.started_at))/6e4),forgot:r.forgot,type:r.type,place:r.place,sets:r.sets,cap:r.caption,ch:r.ch||'',ev:r.evidence,verified:r.verified,ask:r.asked,votes:r.vouch,flags:r.flag,chalk:r.chalk,mine:r.mine,p0:r.photo0,p1:r.photo1});
async function loadState(){const t=Date.now(),s=await rpc('my_state');off=ts(s.now)-(t+Date.now())/2;s.group?.members.forEach((m,i)=>{m.color=i%COLORS.length;if(m.id===s.me?.id)s.me.color=m.color});st=s;if(A()?.id!==jget('spell-sets')?.id)jset('spell-sets',null)}
async function loadFeed(){posts=(await rpc('my_feed')).map(toPost)}
async function reload(){await Promise.all([loadState(),loadFeed()]);render()}
async function poll(){if(document.hidden||busy||!st?.group||$('#sheet').open||!['feed','group'].includes(tab))return;
 try{const old=JSON.stringify([posts,st.group]),seen=new Set(posts.map(p=>p.id));await Promise.all([loadState(),loadFeed()]);if(busy||JSON.stringify([posts,st.group])===old||!['feed','group'].includes(tab))return;hold();
  const f=posts.find(p=>!seen.has(p.id)&&p.who!==st.me.id);if(f)toast(`${who(f.who)?.name||'Bạn mày'} vừa tập xong.`)}catch(e){if(e.kind==='out'){st=null;render()}}}
setInterval(poll,2e4);
function hold(){const y=scrollY,open=new Set([...$$('details[open]')].map(d=>d.dataset.id));render();$$('details').forEach(d=>d.open=open.has(d.dataset.id));scrollTo(0,y)}

// ---- khung ----
const evList=ev=>`<ul class="ev">${ev.map(e=>`<li class="${e.ok?'y':'n'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.ok?'M5 13l4 4L19 7':'M6 12h12'}"/></svg><span>${esc(e.label)}</span></li>`).join('')}</ul>`;
const ICON={cam:'M4 10v4M7 7v10M17 7v10M20 10v4M7 12h10',feed:'M5 4h14v11H5zM5 19h9',group:'M9 5a3.500 3.500 0 1 0 .1 0M2 20q1-6 7-6t7 6M16 5.500a3 3 0 0 1 0 6M18 14.500q4 1 4 5.500',me:'M12 4a4 4 0 1 0 .1 0M4 21q1-7 8-7t8 7'};
function nav(){$('#nav').innerHTML=[['cam','Tập'],['feed','Anh em'],['group','Nhóm'],['me','Tao']].map(([k,l])=>`<button data-tab="${k}" ${tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${l}</button>`).join('')}
function go(t){tab=t;render();scrollTo(0,0)}
function render(){run++;clearInterval(tick);stopCam();const inside=auth&&st?.me&&st.group&&!(invite()&&joinable());$('#nav').hidden=!inside;
 if(!SB.url)return void(view.innerHTML='<h1>Sắp mở</h1><p class="dim lead">Bản chơi cùng bạn bè chưa mở. Mày bấm thử bản mẫu trước nha.</p><a class="btn wide" href="thu/?demo=1">Mở bản mẫu</a>');
 if(!auth)return authPage();if(!st)return loading();if(!st.me)return namePage();if(!inside)return groupPage();
 nav();const a=A();({cam:!a?startPage:!a.ended_at?livePage:!a.forgot&&!a.shot_at&&!a.gaveup?challengePage:finishForm,feed,group,me:mePage})[tab]();hydrate()}
const joinable=()=>!st.group||st.group.code!==invite();
function loading(err){view.innerHTML=err?`<h1>Chưa tải được</h1><p class="dim lead">${esc(err)}</p><button class="btn wide" id="again">Thử lại</button>`:'<p class="dim lead" style="text-align:center;margin-top:40vh">Đang tải…</p>';if(err)$('#again').onclick=boot}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const i=e.target;photo(i.dataset.path).then(u=>{i.src=u}).catch(()=>{i.replaceWith(Object.assign(document.createElement('div'),{className:'noimg',textContent:'Chưa tải được ảnh'}))})}),{rootMargin:'600px'});
const hydrate=()=>$$('img[data-path]').forEach(i=>io.observe(i));
const img=(p,alt)=>`<img data-path="${esc(p)}" alt="${alt}">`,noimg='<div class="noimg">Không có ảnh</div>';

// ---- vào app ----
function authPage(){view.innerHTML=`<div class="gate"><h1>Spell Discipline</h1><p class="dim lead">${invite()?'Bạn mày rủ mày vào nhóm tập. Tạo tài khoản để vào.':'Hứa với anh em tập mấy buổi một tuần. Rồi giữ lời.'}</p>
 <form id="af"><label for="em">Email</label><input type="email" id="em" autocomplete="email" required><label for="pw">Mật khẩu</label><input type="password" id="pw" minlength="8" autocomplete="${signup?'new-password':'current-password'}" required>${signup?'<p class="dim sm" style="margin-top:6px">Ít nhất 8 ký tự. Chưa có nút quên mật khẩu, nên lưu lại nha.</p>':''}<button class="btn wide">${signup?'Tạo tài khoản':'Đăng nhập'}</button></form>
 <button class="link center" id="sw">${signup?'Tao có tài khoản rồi':'Tao chưa có tài khoản'}</button><a class="link center" href="thu/?demo=1">Xem bản mẫu</a></div>`;
 $('#sw').onclick=()=>{const v=$('#em').value;signup=!signup;render();$('#em').value=v};
 $('#af').onsubmit=e=>{e.preventDefault();act(async()=>{await sign(signup?'up':'in',$('#em').value.trim(),$('#pw').value);render();await reload()},$('#af button'))}}
function namePage(){view.innerHTML=`<div class="gate"><h1>Anh em gọi mày là gì?</h1><form id="nf"><label for="nm">Tên</label><input type="text" id="nm" maxlength="20" autocomplete="nickname" required><button class="btn wide">Tiếp</button></form><button class="link center" data-out>Đăng xuất</button></div>`;
 $('#nf').onsubmit=e=>{e.preventDefault();act(async()=>{await rpc('set_name',{p_name:$('#nm').value});await reload()},$('#nf button'))}}
function groupPage(){const c=invite();if(c)return joinPage(c);
 view.innerHTML=`<div class="gate"><h1>Lập nhóm tập</h1><p class="dim lead">Nhóm từ 3 người trở lên thì mới xác nhận giúp nhau được. Tối đa 12 người.</p><form id="gf"><label for="gn">Tên nhóm</label><input type="text" id="gn" maxlength="30" required><button class="btn wide">Tạo nhóm</button></form>
 <form id="cf"><label for="cd">Hoặc dán link mời của bạn mày</label><input type="text" id="cd" autocapitalize="off" autocomplete="off" required><button class="btn alt wide" style="margin-top:12px">Vào nhóm</button></form><button class="link center" data-out>Đăng xuất</button></div>`;
 $('#gf').onsubmit=e=>{e.preventDefault();act(async()=>{await rpc('create_group',{p_name:$('#gn').value});tab='group';await reload()},$('#gf button'))};
 $('#cf').onsubmit=e=>{e.preventDefault();const m=$('#cd').value.trim().match(/([a-z0-9]{12})$/);if(!m)return toast('Link này không đúng. Chép lại cả link nha.');location.hash=m[1]}}
async function joinPage(c){view.innerHTML='<p class="dim lead" style="text-align:center;margin-top:40vh">Đang xem link mời…</p>';const r=run;let g;try{g=await rpc('peek_group',{p_code:c})}catch(e){if(r===run)loading(e.message);return}if(r!==run)return;
 const skip=()=>{history.replaceState(null,'',location.pathname);render()};
 view.innerHTML=!g?'<div class="gate"><h1>Link hết hạn</h1><p class="dim lead">Link mời này không còn dùng được. Xin bạn mày link mới.</p><button class="btn wide" id="sk">Để sau</button></div>':`<div class="gate"><h1>${esc(g.name)}</h1><p class="dim lead">${st.group?`Mày đang ở nhóm ${esc(st.group.name)}. Vào nhóm này thì phải rời nhóm cũ.`:`${g.size} người trong nhóm. Vào rồi thì anh em thấy ảnh, giờ tập và tên chỗ tập của mày, tính từ lúc vào.`}</p><button class="btn wide" id="jn">${st.group?'Rời nhóm cũ và vào':'Vào nhóm'}</button><button class="link center" id="sk">Để sau</button></div>`;
 $('#sk').onclick=skip;if(g)$('#jn').onclick=e=>act(async()=>{if(st.group){await rpc('leave_group');await loadState()}await rpc('join_group',{p_code:c});history.replaceState(null,'',location.pathname);tab='group';await reload()},e.target)}

// ---- camera và vị trí ----
function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null}
const camBox=label=>`<div class="frame"><video playsinline muted autoplay hidden></video><div class="nocam"><p>Đang mở camera…</p></div></div>
 <div class="shoot"><span></span><button class="shutter" aria-label="${label}"></button><button class="flip" aria-label="Đổi camera trước, sau"><svg viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5"/></svg></button></div>`;
async function openCam(cb){onPhoto=cb;$('.shutter').onclick=snap;$('.flip').onclick=()=>{facing=facing==='user'?'environment':'user';stopCam();run++;openCam(cb)};const r=run;
 try{if(!navigator.mediaDevices?.getUserMedia)throw 0;
  const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280}},audio:false});
  if(r!==run){s.getTracks().forEach(t=>t.stop());return}
  stream=s;const v=$('.frame video');v.srcObject=s;v.hidden=false;v.classList.toggle('mirror',facing==='user');$('.nocam')?.remove();
 }catch{const e=$('.nocam');if(r===run&&e)e.innerHTML='<p>Chưa mở được camera trong app. Cho phép camera trong cài đặt trình duyệt rồi mở lại.</p><p class="dim sm">Vẫn bấm nút tròn để chụp bằng camera của máy được, nhưng buổi này sẽ không được xác thực.</p>'}
}
function shrink(src,w,h,mirror){const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d'),m=Math.min(w,h);if(mirror){x.translate(640,0);x.scale(-1,1)}x.drawImage(src,(w-m)/2,(h-m)/2,m,m,0,0,640,640);return c.toDataURL('image/jpeg',.7)}
function snap(){const v=$('.frame video');if(stream&&v.videoWidth)onPhoto(shrink(v,v.videoWidth,v.videoHeight,facing==='user'),true);else $('#file').click()}
$('#file').onchange=e=>{const f=e.target.files[0],cb=onPhoto;e.target.value='';if(!f||!cb)return;const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const s=shrink(i,i.naturalWidth,i.naturalHeight);URL.revokeObjectURL(u);cb(s,false)};i.onerror=()=>{URL.revokeObjectURL(u);toast('Ảnh này không đọc được. Chụp lại tấm khác nha.')};i.src=u};
const where=()=>new Promise((y,n)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>y(p.coords),e=>n(new Oops(e.code===1?'Cho phép vị trí trong cài đặt trình duyệt rồi thử lại.':'Chưa bắt được vị trí. Ra gần cửa rồi thử lại.','loc')),{enableHighAccuracy:true,timeout:15e3,maximumAge:0}):n(new Oops('Máy này không cho lấy vị trí.','loc')));
async function locate(){const a=A();if(!a||locating)return;locating=true;paintPlace();paintEv();let name=null;
 try{const c=await where();name=await rpc('set_loc',{p_lat:c.latitude,p_lng:c.longitude,p_acc:c.accuracy});if(A()?.id!==a.id)return;const k=a.ended_at?'loc1':'loc0';A()[k]=c.accuracy;if(k==='loc0')A().place=name;ev=null}
 catch(e){toast(e.message)}finally{locating=false;paintPlace();paintEv()}
 if(name===''&&A()&&!A().ended_at&&A().loc0<=300&&st.places.length<3&&tab==='cam'&&!$('#sheet').open)askPlace()}
function askPlace(){sheet(`<h2 style="margin-top:0">Lưu chỗ tập này?</h2><p class="dim">Anh em chỉ thấy tên mày đặt, không thấy bản đồ. Lưu được tối đa 3 chỗ.</p><label for="pn">Tên chỗ tập</label><input type="text" id="pn" maxlength="24" value="${st.places.length?'':'Phòng quen'}"><button class="btn" id="ps">Lưu chỗ này</button><button class="btn alt" data-close>Để sau</button>`);
 $('#ps').onclick=e=>{const n=$('#pn').value.trim();if(!n)return $('#pn').focus();act(async()=>{await rpc('save_place',{p_name:n});await loadState();shut();paintPlace()},e.target)}}
function paintPlace(){const e=$('#place'),a=A();if(!e||!a)return;const early=now()-ts(a.started_at)<10*6e4;
 e.innerHTML=locating?'<span class="dim">Đang lấy vị trí…</span>':a.loc0!=null&&a.loc0<=300?`<span>${esc(a.place||'Chỗ mới, chưa lưu')}</span>${!a.place&&st.places.length<3?'<button class="link" id="sv">Lưu</button>':''}`:`<span>${a.loc0!=null?`Vị trí lệch tới ${Math.round(a.loc0)}m, chưa đủ chính xác`:'Chưa có vị trí'}</span>${early?'<button class="link" id="rl">Thử lại</button>':''}`;
 if($('#rl'))$('#rl').onclick=locate;if($('#sv'))$('#sv').onclick=askPlace}
const push=()=>flush().catch(()=>{});

// ---- 1. bắt đầu ----
function startPage(){const s=stat(st.me),done=posts.some(p=>p.who===st.me.id&&counts(p)&&sameDay(p.ts,now()));
 view.innerHTML=`<div class="row"><h1 class="grow">${done?'Hôm nay xong rồi':'Bắt đầu buổi tập'}</h1><span class="dim sm">Tuần này ${s.n}/${s.promise}</span></div>
 ${camBox('Chụp để bắt đầu buổi tập')}<p class="dim how">Chụp một tấm ở chỗ tập để bắt đầu. Tập xong quay lại bấm kết thúc, đủ 30 phút thì buổi này được xác thực.</p>`;
 openCam((data,live)=>act(async()=>{const id=await rpc('start_session',{p_live:live});queue(path(id,0),data);draft={type:'push',cap:''};ev=null;await loadState();render();push();locate()},$('.shutter')))}
// ---- 2. đang tập ----
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1e3)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return (h?h+':':'')+p(Math.floor(s/60)%60)+':'+p(s%60)};
const endNow=b=>act(async()=>{await rpc('end_session');ev=null;await loadState();shut();render();if(!A().forgot)locate()},b);
function livePage(){const a=A(),t0=ts(a.started_at),MIN=st.min_secs*1e3,sets=setsOf(),l=sets.at(-1)||posts.filter(p=>p.who===st.me.id).flatMap(p=>p.sets)[0]||{};
 if(now()-t0>144e5){view.innerHTML=`<h1>Buổi này còn mở</h1><p class="dim lead">Mày bắt đầu lúc ${hm(t0)}, ${day(t0).toLowerCase()} mà chưa bấm kết thúc. Đóng lại rồi nhờ hai người trong nhóm xác nhận thì vẫn được tính.</p><button class="btn wide" id="close">Đóng buổi này</button>`;$('#close').onclick=e=>endNow(e.target);return}
 view.innerHTML=`<div class="live"><div class="pic mini">${img(path(a.id,0),'Ảnh đầu buổi')}</div><div class="grow"><b id="clock" class="num" role="timer"></b><span id="left" class="dim sm"></span></div></div>
 <div class="bar"><i id="prog"></i></div><div class="placeline sm" id="place"></div>${PUSH.on?'<p class="dim sm">Tới giờ mày hay tập xong sẽ có thông báo nhắc bấm kết thúc.</p>':'<button class="btn alt wide" style="margin-top:8px" data-remind>Nhắc tao bấm kết thúc</button>'}
 <h2>Ghi set</h2><div class="sets">${sets.map((s,i)=>`<div class="mem row"><b class="grow">${esc(s.lift)}</b><span class="num" style="font-size:21px">${s.kg}kg × ${s.reps}</span><button class="link" data-del="${i}" aria-label="Xóa set ${i+1}">Xóa</button></div>`).join('')||'<p class="dim sm">Không bắt buộc. Ghi để lần sau biết đường mà tăng tạ.</p>'}</div>
 <label for="lift">Bài tập</label><input type="text" id="lift" maxlength="24" placeholder="Bench press" value="${esc(l.lift)}">
 <div class="three two"><div><label for="kg">Kg</label><input type="number" id="kg" inputmode="decimal" min="0" max="999" step="any" value="${l.kg??''}"></div><div><label for="reps">Reps</label><input type="number" id="reps" inputmode="numeric" min="1" max="999" value="${l.reps??''}"></div><button class="btn alt" id="add">Thêm set</button></div>
 <button class="btn wide" id="end">Kết thúc buổi tập</button><button class="link center" id="drop">Hủy buổi này</button>`;
 paintPlace();const paint=()=>{const ms=now()-t0,ok=ms>=MIN;$('#clock').textContent=clock(ms);$('#left').textContent=ok?'Đủ giờ rồi, muốn kết thúc lúc nào cũng được':`Còn ${clock(MIN-ms+999)} nữa là đủ giờ`;$('#prog').style.width=Math.min(100,ms/MIN*100)+'%';if(ms>144e5)render()};paint();tick=setInterval(paint,1e3);
 $('#add').onclick=()=>{const lift=$('#lift').value.trim(),kg=Math.min(999,Math.max(0,parseFloat($('#kg').value)||0)),reps=Math.min(999,Math.round(parseFloat($('#reps').value)||0));if(!lift)return $('#lift').focus();if(reps<1)return $('#reps').focus();if(sets.length>=100)return toast('Ghi tối đa 100 set một buổi.');putSets([...sets,{lift,kg,reps}]);hold()};
 $$('[data-del]').forEach(b=>b.onclick=()=>{putSets(sets.filter((_,i)=>i!==+b.dataset.del));hold()});
 $('#drop').onclick=()=>{sheet('<h2 style="margin-top:0">Hủy buổi này?</h2><p class="dim">Ảnh đầu buổi và các set đã ghi sẽ mất.</p><button class="btn" id="yes">Hủy buổi</button><button class="btn alt" data-close>Tập tiếp</button>');$('#yes').onclick=e=>act(async()=>{await flush();await removePhotos([path(a.id,0)]);await rpc('delete_session',{p_id:a.id});shut();await reload()},e.target)};
 $('#end').onclick=e=>{const ms=now()-t0;if(ms>=MIN)return endNow(e.target);sheet(`<h2 style="margin-top:0">Mới ${Math.floor(ms/6e4)} phút</h2><p class="dim">Kết thúc bây giờ thì vẫn đăng được, nhưng buổi này không được xác thực và không tính vào tuần.</p><button class="btn" data-close>Tập tiếp</button><button class="btn alt" id="yes">Vẫn kết thúc</button>`);$('#yes').onclick=x=>endNow(x.target)}}
// ---- 3. ảnh ngẫu nhiên ----
function challengePage(){const a=A(),by=ts(a.ch_by),over=()=>now()>by;if(over())return missed();
 view.innerHTML=`<div class="row"><h1 class="grow">${esc(a.ch)}</h1><b class="num count" id="cd" role="timer"></b></div>${camBox('Chụp ảnh theo yêu cầu')}<p class="dim how">Anh em sẽ thấy cả yêu cầu lẫn ảnh, nên chụp cho đúng.</p>`;
 const paint=()=>{if(over()&&!busy)return render();$('#cd').textContent=Math.max(0,Math.ceil((by-now())/1e3))};paint();tick=setInterval(paint,250);
 openCam((data,live)=>act(async()=>{await rpc('take_shot',{p_live:live});queue(path(a.id,1),data);ev=null;await loadState();render()},$('.shutter')))}
function missed(){const a=A(),more=a.tries<2;view.innerHTML=`<h1>Hết 60 giây</h1><p class="dim lead">${more?'Còn một lần nữa, với yêu cầu khác.':'Hết lượt chụp rồi. Buổi này vẫn đăng được nhưng chưa được xác thực.'}</p><button class="btn wide" id="nx">${more?'Chụp lần cuối':'Xem lại buổi tập'}</button>`;
 $('#nx').onclick=e=>more?act(async()=>{await rpc('retry_shot');await loadState();render()},e.target):(a.gaveup=true,render())}
// ---- 4. đăng ----
function paintEv(){const a=A(),e=$('#ev');if(!a?.ended_at||!e)return;const wait=locating||!ev,ok=ev?.every(x=>x.ok);
 $('#evh').textContent=wait?(locating?'Đang kiểm tra vị trí…':'Đang gửi ảnh…'):ok?'Đã xác thực':'Chưa xác thực';
 e.innerHTML=wait?'':evList(ev)+(!a.forgot&&a.loc0!=null&&a.loc0<=300&&!(a.loc1<=300&&a.loc1!=null)&&now()-ts(a.ended_at)<6e5?'<button class="link" id="rl2">Lấy lại vị trí</button>':'');$('#post').disabled=wait;if($('#rl2'))$('#rl2').onclick=locate;if(!locating&&!ev)check()}
let checking=false;async function check(){if(checking)return;checking=true;let err;try{await flush();ev=await rpc('review')}catch(e){err=e}finally{checking=false}
 if(!err)return paintEv();if(err.kind==='out'){st=null;return render()}if($('#evh')){$('#evh').textContent='Chưa gửi được ảnh';$('#ev').innerHTML=`<p class="dim">${esc(err.message||'Thử lại nha.')} Ảnh vẫn nằm trong máy.</p><button class="link" id="rs">Gửi lại</button>`;$('#rs').onclick=()=>paintEv()}}
function finishForm(){const a=A();
 view.innerHTML=`<div class="duo">${img(path(a.id,0),'Ảnh đầu buổi')}${a.shot_at?img(path(a.id,1),'Ảnh cuối buổi'):noimg}</div><h2 id="evh"></h2><div id="ev"></div>
 <label>Hôm nay tập gì</label><div class="chips">${Object.entries(TYPES).map(([k,l])=>`<button data-type="${k}" aria-pressed="${draft.type===k}">${l}</button>`).join('')}</div>
 <label for="cap">Nói gì với anh em</label><input type="text" id="cap" maxlength="60" placeholder="Bỏ trống cũng được" value="${esc(draft.cap)}"><button class="btn wide" id="post">Đăng cho anh em</button>`;
 $('#cap').oninput=e=>{draft.cap=e.target.value};paintEv();
 $$('[data-type]').forEach(b=>b.onclick=()=>{draft.type=b.dataset.type;$$('[data-type]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('#post').onclick=e=>act(async()=>{const was=stat(st.me),ok=await rpc('publish',{p_type:draft.type,p_caption:draft.cap,p_sets:setsOf()});jset('spell-sets',null);tab='feed';st.active=null;await reload();scrollTo(0,0);const s=stat(st.me);
  toast(!ok?'Đã đăng. Buổi này chưa được xác thực.':s.streak>was.streak?`Đủ ${s.promise} buổi. Streak ${s.streak} tuần.`:s.n>was.n?`Đã xác thực. Tuần này ${s.n}/${s.promise} buổi.`:'Đã xác thực. Mỗi ngày chỉ tính một buổi.')},e.target)}
// ---- feed ----
const best=p=>[...p.sets].sort((a,b)=>b.kg-a.kg)[0];
const askedThisWeek=p=>posts.some(q=>q.who===st.me.id&&q.ask&&+weekStart(q.ts)===+weekStart(p.ts));
const status=p=>p.verified?(p.flags>=2?'Bị báo ảnh không khớp':'Đã xác thực'):counts(p)?'Anh em đã xác nhận':p.ask?`Chờ xác nhận, ${p.votes}/2 người`:'Chưa xác thực';
function feed(){const list=posts.filter(p=>who(p.who)).slice(0,30);
 view.innerHTML=`<h1 style="margin-bottom:18px">${esc(st.group.name)}</h1>`+(people().length<2?`<div class="empty"><p>Nhóm mới có mình mày. Rủ thêm người thì ở đây mới vui.</p><button class="btn" data-invite>Gửi link mời</button></div>`:'')+(list.map(p=>{const m=who(p.who),b=best(p),mine=p.who===st.me.id,I=k=>p['p'+k]?img(path(p.id,k,p.who),k?'Ảnh cuối buổi':'Ảnh đầu buổi'):noimg,has=k=>p.mine.includes(k);
 return `<article class="post"><div class="row">${av(m)}<div class="grow"><b>${esc(m.name)}</b><div class="dim sm">${day(p.ts)}, ${hm(p.ts)}${!p.forgot?' – '+hm(p.end):''}${p.place?', '+esc(p.place):''}</div></div>${mine?`<button class="link" data-rm="${p.id}">Xóa</button>`:''}</div>
 <div class="pic">${I(p.p1?1:0)}${p.p1&&p.p0?`<button class="inset" data-swap aria-label="Đổi ảnh đầu và cuối buổi">${I(0)}</button>`:''}${p.cap?`<div class="cap">${esc(p.cap)}</div>`:''}</div>
 <div class="stats"><div><b class="num">${TYPES[p.type]}</b><span>Buổi tập</span></div>${!p.forgot?`<div><b class="num">${p.min}</b><span>Phút</span></div>`:''}${b?`<div><b class="num">${b.kg}kg × ${b.reps}</b><span>${esc(b.lift)}</span></div>`:''}</div>
 <details data-id="${p.id}"><summary class="${counts(p)?'ok':'no'}">${status(p)}</summary>${evList(p.ev)}${p.ch?`<p class="dim sm">Yêu cầu cuối buổi: ${esc(p.ch)}</p>`:''}${p.flags?`<p class="dim sm">${p.flags} người báo ảnh không khớp. Đủ 2 người thì buổi này không tính.</p>`:''}${!mine&&p.verified?`<button class="link" data-v="flag" data-id="${p.id}">${has('flag')?'Bỏ báo ảnh không khớp':'Ảnh không khớp yêu cầu'}</button>`:''}</details>
 <div class="acts">${mine?`<button data-share="${p.id}">Lưu ảnh đăng story</button>${!p.verified&&!p.ask&&canAsk(p)&&!askedThisWeek(p)?`<button data-ask="${p.id}">Nhờ anh em xác nhận</button>`:''}${p.chalk?`<span class="dim sm tally">${p.chalk} người ném phấn</span>`:''}`:`${p.ask?`<button data-v="vouch" data-id="${p.id}" class="${has('vouch')?'on':''}">${has('vouch')?'Đã xác nhận':'Tao thấy nó tập thật'}</button>`:''}<button data-v="chalk" data-id="${p.id}" class="${has('chalk')?'on':''}">${has('chalk')?'Đã ném phấn':'Ném phấn'}${p.chalk?' · '+p.chalk:''}</button>`}</div></article>`}).join('')||(people().length>1?'<p class="dim">Chưa ai tập cả. Mày mở hàng đi.</p>':''))}
// ---- nhóm ----
const pips=s=>`<div class="pips" role="img" aria-label="${s.n} trên ${s.promise} buổi">${Array.from({length:Math.max(s.n,s.promise)},(_,i)=>`<i class="${i<s.n?(i>=s.promise?'o':'x'):''}"></i>`).join('')}</div>`;
function group(){const left=7-weekday(now()),boss=st.group.owner===st.me.id,rows=people().map(p=>{const m={...p,name:p.id===st.me.id?'Mày':p.name};return {m,s:stat(m)}}).sort((a,b)=>(b.s.kept??-1)-(a.s.kept??-1)||b.s.streak-a.s.streak||b.s.n/b.s.promise-a.s.n/a.s.promise);
 view.innerHTML=`<h1>Ai giữ lời</h1><p class="dim" style="margin-top:4px">${left===1?'Hôm nay là ngày cuối tuần này':`Tuần này còn ${left} ngày, tính cả hôm nay`}</p><div style="margin-top:18px">${rows.map(({m,s})=>`<div class="mem row">${av(m)}<div class="grow"><b>${esc(m.name)}</b>${pips(s)}<span class="dim sm">${s.n}/${s.promise} buổi${s.streak?`, streak ${s.streak} tuần`:''}</span>${boss&&m.id!==st.me.id?`<br><button class="link" data-kick="${m.id}">Mời ra khỏi nhóm</button>`:''}</div><div class="pct"><b class="num">${s.kept==null?'Mới':s.kept+'%'}</b>${s.kept==null?'':'<span class="dim sm">giữ lời</span>'}</div></div>`).join('')}</div>
 ${people().length<12?'<button class="btn wide" data-invite>Gửi link mời</button>':''}<button class="link center" id="leave">Rời nhóm</button>
 <h2>Cách tính</h2><p class="dim">Mỗi người tự hứa số buổi một tuần. % giữ lời lấy từ 4 tuần đã xong, tính từ lúc vào nhóm. Chỉ buổi đã xác thực, hoặc được hai người xác nhận, mới tính. Mỗi ngày tính một buổi.</p>`;
 $('#leave').onclick=()=>{sheet('<h2 style="margin-top:0">Rời nhóm này?</h2><p class="dim">Anh em sẽ không thấy buổi tập của mày nữa. Buổi tập vẫn còn trong tài khoản của mày.</p><button class="btn" id="yes">Rời nhóm</button><button class="btn alt" data-close>Ở lại</button>');$('#yes').onclick=e=>act(async()=>{await rpc('leave_group');shut();tab='cam';await reload()},e.target)}}
// ---- hồ sơ ----
function mePage(){const s=stat({...st.me}),mine=posts.filter(p=>p.who===st.me.id),t=now(),start=addDays(weekStart(t),-21),next=st.me.promises.find(p=>p.from>ymd(weekStart(t))),want=next?.n||s.promise,top={};
 mine.forEach(p=>p.sets.forEach(q=>{const k=q.lift.toLowerCase();if(!top[k]||q.kg>top[k].kg)top[k]=q}));
 view.innerHTML=`<h1 style="margin-bottom:12px">${esc(st.me.name)}</h1><div class="stats hero"><div><b class="num">${s.streak}</b><span>Tuần giữ lời liên tiếp</span></div><div><b class="num">${s.n}/${s.promise}</b><span>Buổi tuần này</span></div><div><b class="num">${s.kept==null?'Mới':s.kept+'%'}</b><span>Giữ lời 4 tuần</span></div></div>
 <h2>Bốn tuần gần đây</h2><div class="cal">${Array.from({length:28},(_,i)=>{const d=addDays(start,i),ps=mine.filter(p=>sameDay(p.ts,d));return `<i class="${ps.some(counts)?'x':ps.length?'u':''} ${sameDay(d,t)?'t':''} ${+d>t?'f':''}">${d.getDate()}</i>`}).join('')}</div><p class="dim sm" style="margin-top:8px">Ô trắng là buổi được tính, ô viền là buổi chưa xác thực.</p>
 <h2>Tạ nặng nhất</h2>${Object.values(top).map(q=>`<div class="mem row"><b class="grow">${esc(q.lift)}</b><span class="num" style="font-size:22px">${q.kg}kg × ${q.reps}</span></div>`).join('')||'<p class="dim">Ghi set lúc tập, kỷ lục sẽ hiện ở đây.</p>'}
 <h2>Cam kết mỗi tuần</h2><div class="chips">${[2,3,4,5,6].map(n=>`<button data-promise="${n}" aria-pressed="${n===want}">${n} buổi</button>`).join('')}</div><p class="dim sm" style="margin-top:8px">${next?`Tuần này vẫn là ${s.promise} buổi. Từ tuần sau là ${next.n} buổi.`:mine.length?'Đổi thì tuần sau mới áp dụng.':'Chọn trước buổi đầu tiên. Sau đó đổi thì tuần sau mới áp dụng.'}</p>
 <h2>Nhắc bấm kết thúc</h2><p class="dim sm" style="margin-bottom:10px">Lần đầu sau 60 phút, quen rồi thì theo thời lượng mày hay tập. Chưa bấm thì 45 phút sau nhắc thêm một lần.</p><button class="btn alt wide" style="margin-top:0" data-remind>${PUSH.on?'Tắt nhắc trên máy này':'Bật nhắc trên máy này'}</button>
 <h2>Chỗ tập</h2>${st.places.map(p=>`<div class="mem row"><b class="grow">${esc(p.name)}</b><button class="link" data-place="${p.id}">Xóa</button></div>`).join('')||'<p class="dim">Chỗ tập được lưu lúc mày bắt đầu buổi đầu tiên.</p>'}
 <h2>Tài khoản</h2><button class="btn alt wide" style="margin-top:4px" data-out>Đăng xuất</button><button class="link center" id="wipe">Xóa tài khoản</button>`;
 $('#wipe').onclick=()=>{sheet('<h2 style="margin-top:0">Xóa tài khoản?</h2><p class="dim">Mọi ảnh, buổi tập và streak của mày sẽ bị xóa khỏi server, không lấy lại được.</p><button class="btn" id="yes">Xóa hết</button><button class="btn alt" data-close>Giữ lại</button>');$('#yes').onclick=e=>act(async()=>{const a=A();await flush();await removePhotos([...mine.flatMap(p=>[0,1].filter(k=>p['p'+k]).map(k=>path(p.id,k))),...(a?[path(a.id,0),path(a.id,1)]:[])]);await rpc('delete_me');signOut();st=null;shut();render();toast('Đã xóa tài khoản.')},e.target)}}

async function share(id){const p=posts.find(x=>x.id===id);if(!p)return;await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.fillStyle='#1c211f';x.fillRect(0,0,1080,1920);
 const put=async(k,X,Y,z,r)=>{const i=new Image;i.src=await photo(path(p.id,k,p.who));await i.decode();x.save();x.beginPath();x.roundRect(X,Y,z,z,r);x.clip();x.drawImage(i,X,Y,z,z);x.restore()};
 if(p.p1||p.p0)await put(p.p1?1:0,60,250,960,90);if(p.p1&&p.p0){x.fillStyle='#1c211f';x.beginPath();x.roundRect(90,280,296,296,56);x.fill();await put(0,98,288,280,48)}
 const T=(s,X,Y,z,col='#f2f0e7')=>{x.fillStyle=col;x.font=`700 ${z}px "Barlow Condensed",sans-serif`;x.fillText(s,X,Y,960)},b=best(p),s=stat(st.me);
 T('Spell Discipline',60,185,64,'#f0b92f');T(p.cap||'Xong buổi '+TYPES[p.type],60,1340,84);T(`${TYPES[p.type]}${!p.forgot?`, ${p.min} phút`:''}`,60,1450,68,'#a9b1ab');if(b)T(`${b.lift} ${b.kg}kg × ${b.reps}`,60,1545,68,'#a9b1ab');T(`Tuần này ${s.n}/${s.promise} buổi`+(s.streak?`, streak ${s.streak} tuần`:''),60,1690,68);
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),f=new File([blob],'spell-discipline.png',{type:'image/png'});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Đã lưu ảnh story.')}
async function sendInvite(){const url=location.origin+location.pathname+'#'+st.group.code;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:'Spell Discipline',text:`Vào nhóm ${st.group.name} tập với tao`,url});return}catch(e){if(e.name==='AbortError')return}}
 sheet(`<h2 style="margin-top:0">Link mời vào ${esc(st.group.name)}</h2><p class="dim">Ai có link này đều vào được nhóm, nên chỉ gửi cho người quen.</p><input type="text" id="lk" readonly aria-label="Link mời" value="${esc(url)}" style="margin-top:12px"><button class="btn" id="cp">Chép link</button><button class="btn alt" data-close>Đóng</button>`);$('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(url);shut();toast('Đã chép link mời.')}catch{$('#lk').select()}}}
function remind(b){if(PUSH.on)return act(async()=>{await PUSH.disable();hold();toast('Đã tắt nhắc trên máy này.')},b);
 if(PUSH.ios&&!PUSH.app)return sheet(`<h2 style="margin-top:0">Thêm app vào Màn hình chính</h2><p class="dim">iPhone chỉ cho app gửi thông báo khi mở từ Màn hình chính. Cần iOS 16.4 trở lên.</p><ol class="steps"><li>Mở trang này bằng Safari, bấm nút Chia sẻ.</li><li>Chọn "Thêm vào MH chính".</li><li>Mở app từ biểu tượng mới, đăng nhập lại.</li><li>Vào tab Tao, bấm "Bật nhắc trên máy này".</li></ol>${A()?'<p class="dim">Buổi đang tập vẫn còn, nhưng set đã ghi chỉ nằm ở đây.</p>':''}<button class="btn" data-close>Hiểu rồi</button>`);
 if(!PUSH.can)return toast('Trình duyệt này không nhận thông báo được. Mở bằng Chrome hoặc Safari nha.');
 act(async()=>{await PUSH.enable();hold();toast('Đã bật. Tới giờ tao nhắc mày bấm kết thúc.')},b)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab)go(d.tab);
 else if(d.v){const p=posts.find(x=>x.id===d.id),on=!p.mine.includes(d.v);act(async()=>{await rpc('vote',{p_id:d.id,p_kind:d.v,p_on:on});await loadFeed();hold()},b)}
 else if(d.share)act(()=>share(d.share).catch(()=>{throw new Oops('Chưa tạo được ảnh. Bấm lại lần nữa.','x')}),b);
 else if(d.promise)act(async()=>{await rpc('set_promise',{p_n:+d.promise});await loadState();hold()},b);
 else if(d.place)act(async()=>{await rpc('delete_place',{p_id:d.place});await loadState();hold()},b);
 else if(d.ask)act(async()=>{await rpc('ask_vouch',{p_id:d.ask});await loadFeed();hold();toast('Đã nhờ. Đủ hai người xác nhận thì buổi này được tính.')},b);
 else if('invite' in d)sendInvite();
 else if('remind' in d)remind(b);
 else if('out' in d){if(A()||Object.keys(pending()).length){sheet('<h2 style="margin-top:0">Đăng xuất khi đang tập?</h2><p class="dim">Set đã ghi và ảnh chưa gửi trên máy này sẽ mất.</p><button class="btn" id="yes">Đăng xuất</button><button class="btn alt" data-close>Ở lại</button>');$('#yes').onclick=()=>{shut();signOut();st=null;signup=false;render()}}else{signOut();st=null;signup=false;render()}}
 else if(d.kick){const m=who(d.kick);sheet(`<h2 style="margin-top:0">Mời ${esc(m.name)} ra khỏi nhóm?</h2><p class="dim">Link mời cũ cũng hết hạn, muốn rủ người mới thì gửi link mới.</p><button class="btn" id="yes">Mời ra</button><button class="btn alt" data-close>Thôi</button>`);$('#yes').onclick=x=>act(async()=>{await rpc('kick',{p_user:d.kick});shut();await reload()},x.target)}
 else if(d.rm){sheet('<h2 style="margin-top:0">Xóa buổi này?</h2><p class="dim">Ảnh và số liệu mất luôn, tuần này cũng trừ đi buổi này.</p><button class="btn" id="yes">Xóa buổi</button><button class="btn alt" data-close>Giữ lại</button>');$('#yes').onclick=x=>act(async()=>{const p=posts.find(q=>q.id===d.rm);await removePhotos([0,1].filter(k=>p['p'+k]).map(k=>path(p.id,k)));await rpc('delete_session',{p_id:d.rm});shut();await reload()},x.target)}
 else if('swap' in d){const pic=b.parentElement,big=pic.firstElementChild,small=b.firstElementChild;pic.prepend(small);b.append(big)}
 else if('close' in d)shut()});
document.addEventListener('visibilitychange',()=>{if(!st?.me||!st.group)return;const a=A(),cam=tab==='cam'&&(!a||(a.ended_at&&!a.shot_at&&!a.forgot&&!a.gaveup));if(cam&&!busy&&!$('#sheet').open){if(document.hidden){run++;stopCam()}else render()}else if(!document.hidden){push();poll()}});
addEventListener('online',push);addEventListener('hashchange',()=>{shut();render()});
async function boot(){render();if(!auth||!SB.url)return;loading();try{await reload();push();PUSH.init().then(()=>{if(PUSH.on&&(tab==='me'||(tab==='cam'&&A()&&!A().ended_at))&&!$('#sheet').open)hold()}).catch(()=>{})}catch(e){e.kind==='out'?render():loading(e.message)}}
boot();
