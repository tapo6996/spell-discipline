// Buổi tập: chụp mở đầu > đang tập > ảnh ngẫu nhiên > kết quả > đăng. Camera và vị trí là thật.
const elapsed=()=>(S.active.ended||now())-S.active.start;
const waitingShot=a=>a.ended&&!a.forgot&&!a.shot&&!a.gaveup;
function trainScreen(){const a=S.active;return !a?captureScreen():!a.ended?(elapsed()>OPEN_MAX?staleScreen():liveScreen()):waitingShot(a)?(now()>a.by?missedScreen():challengeScreen()):a.step==='post'?postScreen():resultScreen()}
const usesCam=()=>tab==='train'&&!stage()&&(!S.active||(waitingShot(S.active)&&now()<=S.active.by));

// ---- camera ----
let stream=null,facing='environment',run=0,onPhoto=null;
function stopCam(){run++;stream?.getTracks().forEach(t=>t.stop());stream=null}
const finder=`<div class="finder" id="finder"><video playsinline muted autoplay hidden></video><div class="msg" id="cmsg"></div><span class="corner"></span></div>`;
const shutter=label=>`<div class="shoot"><span></span><button class="shutter" id="shutter" aria-label="${label}"></button><button class="icon-btn" data-flip aria-label="Đổi camera trước, sau">${ico('flip')}</button></div>`;
// Lần đầu thì giải thích trước rồi mới xin quyền. Lúc chụp ảnh 60 giây thì mở luôn cho kịp.
function bindCam(cb,now60){onPhoto=cb;$('#shutter').onclick=snap;if(asked('cam')||now60)return openCam();
 $('#shutter').disabled=true;$('#cmsg').innerHTML=`${ico('cam')}<h2 class="t-heading">Cho tao mở camera</h2><p class="smoke">Để chụp một tấm đầu buổi và một tấm cuối buổi. Chỉ người trong nhóm thấy ảnh.</p><button class="btn solid" data-camok>Mở camera</button>`}
async function openCam(){stopCam();const r=run,msg=$('#cmsg'),v=$('#finder video');if(!v)return;$('#shutter').disabled=false;v.hidden=true;msg.hidden=false;msg.innerHTML='<p class="smoke" role="status">Đang mở camera…</p>';
 try{if(!navigator.mediaDevices?.getUserMedia)throw 0;const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280}},audio:false});
  if(r!==run)return s.getTracks().forEach(t=>t.stop());
  stream=s;markAsked('cam');v.srcObject=s;v.hidden=false;v.classList.toggle('mirror',facing==='user');msg.hidden=true;
 }catch{if(r===run&&msg.isConnected)msg.innerHTML=`${ico('cam')}<h2 class="t-heading">Chưa mở được camera</h2><p class="smoke">Cho phép camera trong cài đặt trình duyệt rồi thử lại.</p><button class="btn solid" data-camok>Thử lại</button><p class="t-small smoke">Nút tròn vẫn chụp được bằng camera của máy, nhưng buổi này sẽ không được xác thực.</p>`}}
function shrink(src,w,h,mirror){const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d'),m=Math.min(w,h);if(mirror){x.translate(640,0);x.scale(-1,1)}x.drawImage(src,(w-m)/2,(h-m)/2,m,m,0,0,640,640);return c.toDataURL('image/jpeg',.7)}
function snap(){const v=$('#finder video');if(stream&&v.videoWidth){$('#finder').classList.remove('shot');void $('#finder').offsetWidth;$('#finder').classList.add('shot');onPhoto(shrink(v,v.videoWidth,v.videoHeight,facing==='user'),true)}else $('#file').click()}
$('#file').onchange=e=>{const f=e.target.files[0],cb=onPhoto;e.target.value='';if(!f||!cb)return;const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const s=shrink(i,i.naturalWidth,i.naturalHeight);URL.revokeObjectURL(u);cb(s,false)};i.onerror=()=>{URL.revokeObjectURL(u);toast('Ảnh này không đọc được. Chụp lại tấm khác nha.')};i.src=u};

// ---- 1. chụp mở đầu ----
function captureScreen(){return {full:1,heat:.04,html:`<div class="bar1"><h1 class="t-heading grow">Chụp chỗ tập để bắt đầu</h1><button class="icon-btn" data-tab="home" aria-label="Đóng">${ico('x')}</button></div>${finder}<p class="t-small smoke gap1" style="text-align:center">Đồng hồ chạy ngay khi chụp. Đủ 30 phút thì buổi này được xác thực.</p>${shutter('Chụp để bắt đầu buổi tập')}`,
 bind(){bindCam((data,live)=>act(async()=>{const id=await rpc('start_session',{p_live:live});queue(photoPath(id,0),data);cur=null;S.rest=null;await loadState();go('train');sendPhotos();if(asked('loc'))locate();else askLoc()},$('#shutter')))}}}

// ---- vị trí ----
let locating=null;
const where=()=>new Promise((y,n)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>y(p.coords),e=>n(new Oops(e.code===1?'Cho phép vị trí trong cài đặt trình duyệt rồi thử lại.':'Chưa bắt được vị trí. Ra gần cửa rồi thử lại.','loc')),{enableHighAccuracy:true,timeout:15e3,maximumAge:0}):n(new Oops('Máy này không cho lấy vị trí.','loc')));
const atLive=()=>tab==='train'&&S.active&&!S.active.ended&&!stage();
function locate(){const a=S.active;if(!a||locating)return locating;markAsked('loc');
 locating=(async()=>{try{const c=await where(),name=await rpc('set_loc',{p_lat:c.latitude,p_lng:c.longitude,p_acc:c.accuracy});if(S.active!==a)return;if(a.ended)a.acc1=c.accuracy;else{a.acc0=c.accuracy;a.place=name}}
  catch(e){if(e.kind==='out')dropOut();else toast(e.message)}
 })().finally(()=>{locating=null;if(atLive()){hold();if(S.active===a&&a.acc0!=null&&a.acc0<=300&&!a.place&&S.places.length<3&&!$('#sheet').open)askPlace()}});
 if(atLive())hold();return locating}
function askLoc(){sheet(`<h2 class="t-heading">Cho tao biết mày đang ở đâu?</h2><p class="smoke gap1">Tao so chỗ lúc bắt đầu với lúc kết thúc để biết mày tập thật. Anh em chỉ thấy tên chỗ tập, không thấy bản đồ. Đăng xong là tao xóa tọa độ của buổi này.</p><div class="stack tight gap2"><button class="btn solid wide" id="yes">Cho phép vị trí</button><button class="btn quiet wide" data-close>Để sau, buổi này chưa xác thực</button></div>`);$('#yes').onclick=()=>{shut();locate()}}
function askPlace(){sheet(`<h2 class="t-heading">Lưu chỗ tập này?</h2><p class="smoke gap1">Lần sau tới đây tao tự nhận ra. Anh em chỉ thấy tên mày đặt. Lưu được tối đa 3 chỗ.</p><form class="stack gap2" id="pf">${field('pn','Tên chỗ tập',`maxlength="24" value="${S.places.length?'':'Phòng quen'}" autocomplete="off" required`)}<button class="btn solid wide">Lưu chỗ này</button><button type="button" class="btn quiet wide" data-close>Để sau</button></form>`);
 $('#pf').onsubmit=e=>{e.preventDefault();const n=$('#pn').value.trim();if(n)act(async()=>{await rpc('save_place',{p_name:n});await loadState();shut();hold();toast('Đã lưu chỗ tập.')},$('#pf button'))}}
function placeLine(a){const can=elapsed()<10*6e4;return locating?`<span class="saved smoke">${ico('pin')}Đang lấy vị trí…</span>`:a.acc0==null||a.acc0>300?`<span class="saved">${ico('warn')}${a.acc0==null?'Chưa có vị trí':`Vị trí lệch tới ${Math.round(a.acc0)}m`}</span>${can?`<button class="textlink" data-loc>${a.acc0==null?'Bật vị trí':'Thử lại'}</button>`:''}`:`<span class="saved smoke">${ico('pin')}${esc(a.place||'Chỗ mới, chưa lưu')}</span>${a.place||S.places.length>=3?'':'<button class="textlink" data-saveplace>Lưu</button>'}`}
const photoLine=a=>pending()[a.p0]?`<span class="saved">${ico('upload')}Ảnh đang chờ gửi</span><button class="textlink" data-net>Gửi lại</button>`:`<span class="saved">${ico('ok')}Ảnh đã lưu</span>`;
const sendPhotos=()=>Object.keys(pending()).length?flush().then(()=>{if(atLive())hold()}).catch(()=>{}):Promise.resolve();

// ---- 2. đang tập ----
const lastOf=l=>{const p=mine().find(p=>p.sets.some(s=>s.lift===l));return p&&{...[...p.sets].filter(s=>s.lift===l).sort((a,b)=>b.kg-a.kg||b.reps-a.reps)[0],ts:p.ts}};
const recentLifts=()=>[...new Set([...(cur?.lift?[cur.lift]:[]),...S.active.sets.map(s=>s.lift).reverse(),...mine().flatMap(p=>p.sets.map(s=>s.lift)),'Bench press','Squat','Deadlift','Barbell row'])].slice(0,7);
let cur=null,lifts=[];                                      // bài, kg, reps đang chọn trong ô ghi set
function pickLift(l){const s=S.active.sets.filter(x=>x.lift===l).at(-1)||lastOf(l);cur={lift:l,kg:s?.kg??20,reps:s?.reps??8}}
function liveScreen(){const a=S.active,n=a.sets.length;if(!cur){lifts=recentLifts();pickLift(lifts[0])}else if(!lifts.includes(cur.lift))lifts=recentLifts();const last=lastOf(cur.lift),ok=elapsed()>=S.need;
 return {heat:Math.min(1,elapsed()/S.need),html:`<div class="bar1 t-small"><div class="grow lines"><span class="bar1">${placeLine(a)}</span><span class="bar1">${photoLine(a)}</span></div><button class="textlink" data-drop>Hủy buổi này</button></div>
 <div class="live-top"><div class="grow"><b class="t-clock" id="clock" role="timer">${clock(elapsed())}</b><p class="t-label" id="left"></p></div><div class="photo">${pic(a.p0,'Ảnh đầu buổi')}</div></div>
 <section class="card logger" aria-label="Ghi set"><div class="chips row">${lifts.map(l=>`<button class="chip" data-lift="${esc(l)}" aria-pressed="${l===cur.lift}">${esc(l)}</button>`).join('')}<button class="chip" data-newlift>Bài khác</button></div>
  <p class="t-small">${last?`Lần trước <b>${kgs(last.kg)}kg × ${last.reps}</b><span class="smoke">, ${dayName(last.ts).toLowerCase()}</span>`:'<span class="smoke">Lần đầu ghi bài này.</span>'}</p>
  <div class="two"><div class="stepper"><button class="step" data-step="kg,-2.5" aria-label="Bớt 2,5 kg">${ico('minus')}</button><label><input id="kg" type="number" inputmode="decimal" min="0" max="999" step="any" value="${esc(cur.kg)}"><span>kg</span></label><button class="step" data-step="kg,2.5" aria-label="Thêm 2,5 kg">${ico('plus')}</button></div>
  <div class="stepper"><button class="step" data-step="reps,-1" aria-label="Bớt 1 rep">${ico('minus')}</button><label><input id="reps" type="number" inputmode="numeric" min="1" max="999" value="${esc(cur.reps)}"><span>reps</span></label><button class="step" data-step="reps,1" aria-label="Thêm 1 rep">${ico('plus')}</button></div></div>
  ${n?`<div class="two"><button class="btn" data-again>${ico('repeat')}Lặp lại set</button><button class="btn solid" data-add>Thêm set</button></div>`:'<button class="btn solid wide" data-add>Thêm set</button>'}
  ${S.rest?`<div class="rest"><span class="t-small smoke">Nghỉ</span><b id="rest"></b><span class="grow"></span><button class="btn quiet" style="padding:8px 10px" data-rest="30">Thêm 30 giây</button><button class="icon-btn bare" data-rest="0" aria-label="Tắt đồng hồ nghỉ">${ico('x')}</button></div>`:''}
  ${n?`<div class="setpills" aria-label="Set đã ghi">${a.sets.map((s,i)=>`<button class="setpill" data-delset="${i}" aria-label="Set ${i+1}, ${esc(s.lift)} ${kgs(s.kg)}kg ${s.reps} reps. Bấm để xóa"><small>${esc(s.lift)}</small>${kgs(s.kg)} × ${s.reps}</button>`).reverse().join('')}</div>`:''}
  ${S.rest?'':`<p class="t-small smoke">${n?`${n} set, nằm trên máy này tới lúc mày đăng. Bấm vào set để xóa.`:'Không bắt buộc. Set nằm trên máy này tới lúc mày đăng.'}</p>`}</section>
 ${slide('end',ok?'Kéo để kết thúc':'Kết thúc sớm',{unlit:!ok,again:'Bấm lần nữa'})}
 ${PUSH.on?'':'<button class="btn quiet wide gap1" data-remind>Nhắc tao bấm kết thúc</button>'}`,
 bind(){bindSlide($('#end'),tryEnd);const paint=()=>{if(!S.active||!$('#clock'))return;const e=elapsed(),r=S.need-e;$('#clock').textContent=clock(e);$('#left').textContent=r<=0?'Đủ giờ rồi, kết thúc được rồi':`Còn ${clock(r+999)} nữa là đủ giờ`;setHeat(Math.min(1,e/S.need));if((r<=0!==ok||e>OPEN_MAX)&&!sliding())return hold();
   if(S.rest&&$('#rest')){const q=S.rest-now();if(q<=0){S.rest=null;if(!sliding())hold();toast('Hết giờ nghỉ. Vào set tiếp đi.')}else $('#rest').textContent=clock(q+999)}};paint();ticker=setInterval(paint,500);
  for(const k of ['kg','reps']){fit($('#'+k));$('#'+k).oninput=e=>{cur[k]=e.target.value;fit(e.target)}}}}}
const fit=i=>i.classList.toggle('long',i.value.length>3);   // 102,5 vẫn nằm gọn trong ô
function readSet(){const kg=Math.min(999,Math.max(0,parseFloat(String(cur.kg).replace(',','.'))||0)),reps=Math.min(999,Math.round(+cur.reps||0));if(reps<1){toast('Ít nhất 1 rep.');return null}return {lift:cur.lift,kg,reps}}
function addSet(s){if(!s)return;if(S.active.sets.length>=100)return toast('Ghi tối đa 100 set một buổi.');S.active.sets.push(s);cur={...s};S.rest=now()+90e3;saveDraft();hold()}
function newLift(){sheet(`<h2 class="t-heading">Bài khác</h2><form class="stack gap2" id="lf">${field('ln','Tên bài tập','maxlength="24" placeholder="Incline dumbbell press" autocomplete="off" required')}<button class="btn solid wide">Chọn bài này</button></form>`);$('#ln').focus();$('#lf').onsubmit=e=>{e.preventDefault();const v=$('#ln').value.trim();if(!v)return;const l=[...new Set(mine().flatMap(p=>p.sets.map(s=>s.lift)))].find(x=>x.toLowerCase()===v.toLowerCase())||v;pickLift(l);shut();hold()}}
function tryEnd(){if(elapsed()>=S.need)return endNow();sheet(`<h2 class="t-title">Mới ${Math.floor(elapsed()/6e4)} phút</h2><p class="smoke gap1">Kết thúc bây giờ thì vẫn đăng được, nhưng buổi này không được xác thực và không tính vào tuần.</p><div class="stack tight gap2"><button class="btn solid wide" data-close>Tập tiếp</button><button class="btn quiet wide" id="yes">Vẫn kết thúc</button></div>`);$('#yes').onclick=e=>endNow(e.target)}
const endNow=b=>act(async()=>{await rpc('end_session');await loadState();S.rest=null;cur=null;shut();render(true);if(S.active&&!S.active.forgot)locate()},b);
function staleScreen(){const a=S.active;return {full:1,heat:.1,html:`<div class="empty" style="margin:auto 0">${ico('clock')}<h1 class="t-title">Buổi này còn mở</h1><p class="smoke">Mày bắt đầu lúc ${hm(a.start)}, ${dayName(a.start).toLowerCase()} mà chưa bấm kết thúc. Đóng lại rồi nhờ hai người trong nhóm xác nhận thì vẫn được tính.</p><button class="btn primary wide" id="close">Đóng buổi này</button><button class="btn quiet wide" data-drop>Hủy buổi này</button></div>`,bind(){$('#close').onclick=e=>endNow(e.target)}}}

// ---- 3. ảnh ngẫu nhiên ----
function challengeScreen(){const a=S.active;return {full:1,heat:.34,html:`<div class="count"><h1 class="t-title grow">${esc(a.ch)}</h1><b class="t-number left" id="cd" role="timer" style="font-size:64px"></b></div><div class="drain" aria-hidden="true"><i id="dr"></i></div>${finder}<p class="t-small gap1" style="text-align:center">Anh em sẽ thấy cả yêu cầu lẫn ảnh, nên chụp cho đúng.</p>${shutter('Chụp ảnh theo yêu cầu')}`,
 bind(){const paint=()=>{const r=a.by-now();if(r<=0){if(!busy)render();return}$('#cd').textContent=Math.ceil(r/1e3);$('#dr').style.transform=`scaleX(${Math.min(1,r/6e4)})`;setHeat(.1+.24*r/6e4)};paint();ticker=setInterval(paint,250);
  bindCam((data,live)=>act(async()=>{await rpc('take_shot',{p_live:live});queue(photoPath(a.id,1),data);await loadState();render(true)},$('#shutter')),true)}}}
function missedScreen(){const a=S.active,more=a.tries<2;return {full:1,heat:0,html:`<div class="empty" style="margin:auto 0">${ico('clock')}<h1 class="t-title">Hết 60 giây</h1><p class="smoke">${more?'Còn một lần nữa, với yêu cầu khác. Đồng hồ chạy ngay khi mày bấm.':'Hết lượt chụp rồi. Buổi này vẫn đăng được nhưng chưa được xác thực.'}</p><button class="btn primary wide" id="nx">${more?'Chụp lần cuối':'Xem lại buổi tập'}</button></div>`,bind(){$('#nx').onclick=e=>{if(more)return act(async()=>{await rpc('retry_shot');await loadState();render(true)},e.target);a.gaveup=true;saveDraft();render(true)}}}}

// ---- 4. kết quả ----
async function check(){const a=S.active;if(!a||a.phase==='check')return;a.phase='check';const show=()=>{if(S.active===a&&tab==='train'&&!stage())render()};show();
 try{await locating;await flush();const ev=await rpc('review');Object.assign(a,{ev,ok:ev.every(e=>e.ok),phase:'done',fresh:true})}
 catch(e){if(e.kind==='out')return dropOut();a.phase='wait';a.why=e.kind?e.message:'Có lỗi lạ. Thử lại nha.'}
 show()}
function resultScreen(){const a=S.active,s=stat(S.me),dup=mine().some(p=>counts(p)&&sameDay(p.ts,a.start)),here=sameWeek(a.start,now()),n=s.n+(dup||!here?0:1),full=n>=s.promise&&!dup;
 if(!a.phase)setTimeout(check);
 const duo=`<div class="duo"><div class="photo">${pic(a.p0,'Ảnh đầu buổi')}</div><div class="photo">${pic(a.p1,'Ảnh cuối buổi')}</div></div>`;
 if(a.phase!=='done')return {full:1,heat:.18,html:a.phase==='wait'?`<div class="result">${duo}<h1 class="t-title" role="status">Chưa kiểm tra được</h1><p class="smoke">${esc(a.why)} Buổi này với ảnh vẫn còn, chưa mất đi đâu.</p></div><div class="push stack tight" style="padding-top:20px"><button class="btn primary wide" data-recheck>Thử lại</button><button class="btn quiet wide" data-tab="home">Để sau</button></div>`:`<div class="result" aria-busy="true">${duo}<h1 class="t-title" role="status">${a.forgot?'Đang gửi ảnh…':'Đang gửi ảnh và so vị trí…'}</h1><div class="stack tight">${'<div class="bone" style="height:32px"></div>'.repeat(4)}</div></div>`};
 const play=a.fresh;a.fresh=false;const near=a.acc0!=null&&a.acc0<=300&&!(a.acc1!=null&&a.acc1<=300)&&!a.forgot&&now()-a.ended<6e5;
 return {full:1,heat:a.ok?1:0,burst:a.ok&&play,html:`<div class="result ${a.ok&&play?'ignite':''}">${duo}
 ${a.ok?`<div><h1 class="t-title" role="status">Đã xác thực</h1><b class="t-giant" style="display:block;margin:4px 0 6px -4px" aria-label="${n} trên ${s.promise} buổi">${n}/${s.promise}</b><p class="t-label">${dup?'Hôm nay đã tính một buổi rồi, nên buổi này không cộng thêm.':full?(n===s.promise?`Đủ lời hứa tuần này${s.streak?`, ${s.streak+1} tuần liên tiếp`:''}.`:'Hơn cả lời hứa rồi.'):s.broke&&s.n===0?'Quay lại được là khó nhất. Mày làm rồi đó.':`Còn ${s.promise-n} buổi nữa là giữ lời.`}</p></div>`:`<div><h1 class="t-title" role="status">Chưa xác thực</h1><p class="smoke">${!a.forgot&&a.ended-a.start<S.need?'Buổi này vẫn đăng được, nhưng không tính vào tuần.':people().length<3?'Vẫn đăng được. Nhóm cần ít nhất ba người thì mới nhờ xác nhận được.':'Vẫn đăng được. Đủ hai người trong nhóm xác nhận thì buổi này được tính.'}</p></div>`}
 <section class="card">${evList(a.ev,play)}</section></div>
 <div class="push stack tight" style="padding-top:18px">${near?'<button class="btn wide" data-relocate>Lấy lại vị trí</button>':''}<button class="btn ${a.ok?'solid':'primary'} wide" data-topost>Viết vài chữ rồi đăng</button></div>`}}

// ---- 5. đăng ----
const GUESS={'bench press':'push','barbell row':'pull',squat:'legs',deadlift:'full'};
function postScreen(){const a=S.active;if(a.phase!=='done')return resultScreen();a.type??=GUESS[a.sets.at(-1)?.lift.toLowerCase()]||'push';
 const canAsk=!a.ok&&people().length>2&&(a.forgot||a.ended-a.start>=S.need)&&!mine().some(p=>p.ask&&sameWeek(p.ts,a.start));if(canAsk)a.ask??=true;else a.ask=null;
 return {full:1,heat:a.ok?.55:.04,html:`<div class="bar1"><button class="icon-btn" data-toresult aria-label="Quay lại">${ico('back')}</button><h1 class="t-heading grow">Đăng cho anh em</h1></div>
 <div class="photo gap1 preview-photo" style="max-height:44dvh;aspect-ratio:auto;height:44dvh;flex:none">${pic(a.p1||a.p0,'Ảnh sẽ đăng')}${a.p1?`<span class="inset">${pic(a.p0,'Ảnh đầu buổi')}</span>`:''}<p class="says" id="capv" ${a.cap?'':'hidden'}>${esc(a.cap)}</p></div>
 <h2 class="t-label gap2" id="tl" style="margin-bottom:8px">Hôm nay tập gì</h2><div class="chips" role="group" aria-labelledby="tl">${Object.entries(TYPES).map(([k,l])=>`<button class="chip" data-type="${k}" aria-pressed="${a.type===k}">${l}</button>`).join('')}</div>
 <div class="gap2">${field('cap','Nói gì với anh em',`maxlength="60" autocomplete="off" placeholder="Bỏ trống cũng được" value="${esc(a.cap)}"`)}</div>
 ${canAsk?`<div class="setting"><span class="grow"><b class="t-label" id="ak">Nhờ anh em xác nhận</b><span class="t-small smoke" style="display:block">Cần hai người. Mỗi tuần nhờ một lần.</span></span><button class="switch" role="switch" aria-checked="${a.ask}" aria-labelledby="ak" data-askswitch></button></div>`:''}
 <div class="push" style="padding-top:20px"><button class="btn primary wide" data-publish>Đăng</button></div>`,bind(){$('#cap').oninput=e=>{a.cap=e.target.value;saveDraft();$('#capv').textContent=a.cap;$('#capv').hidden=!a.cap}}}}
const publish=b=>act(async()=>{const a=S.active,was=stat(S.me),ok=await rpc('publish',{p_type:a.type,p_caption:a.cap,p_sets:a.sets});let req=false;
 if(!ok&&a.ask)req=await rpc('ask_vouch',{p_id:a.id}).then(()=>true).catch(()=>false);
 S.active=null;jset(DRAFT,null);tab='home';await reload().catch(()=>{});go('home');const s=stat(S.me);
 toast(!ok?(req?'Đã đăng và nhờ anh em xác nhận.':'Đã đăng. Buổi này chưa được xác thực.'):s.n>was.n?`Đã đăng. Tuần này ${s.n}/${s.promise} buổi.`:'Đã đăng. Mỗi ngày chỉ tính một buổi.');
 if(PUSH.can&&!PUSH.on&&!asked('remind'))setTimeout(()=>{if(tab==='home'&&!$('#sheet').open)askRemind()},1600)},b);
function askRemind(){markAsked('remind');sheet(`<h2 class="t-heading">Lần sau tao nhắc mày bấm kết thúc nha?</h2><p class="smoke gap1">Tập xong hay quên bấm. Cho phép thông báo thì tới giờ mày hay tập xong, tao nhắc một lần, 45 phút sau nhắc thêm một lần nữa.</p><div class="stack tight gap2"><button class="btn solid wide" data-remind>Bật nhắc</button><button class="btn quiet wide" data-close>Thôi khỏi</button></div>`)}
