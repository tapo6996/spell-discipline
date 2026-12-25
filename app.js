// Khung app: chuyển màn hình, tấm trượt lên, toast, mọi nút bấm, giữ dữ liệu mới.
const view=$('#view'),app=$('#app'),heat=$('#heat');
let tab='home',ticker=null,toastT=null,onShut=null,busy=false;
const setHeat=h=>heat.style.setProperty('--h',Math.max(0,Math.min(1,h)).toFixed(3));
const SCREENS={home:homeScreen,group:groupScreen,train:trainScreen,me:meScreen};
const sliding=()=>!!$('.slide.held,.slide.armed');

function render(toTop){clearInterval(ticker);ticker=null;stopCam();lazy.disconnect();
 const at=stage(),out=!!at||!S.ready,s=at?{full:1,...WEL[at]()}:!S.ready?(S.failed?errorScreen():loadingScreen()):SCREENS[tab]();
 const live=!out&&tab==='train'&&S.active&&!S.active.ended&&elapsed()<=OPEN_MAX,bar=!out&&(tab!=='train'||live);
 view.className='view'+(s.full?' full':'');view.innerHTML=s.html;heat.dataset.from=s.from||'bottom';setHeat(s.heat);
 heat.classList.remove('burst');if(s.burst){void heat.offsetWidth;heat.classList.add('burst')}
 $('#nav').hidden=!bar;app.classList.toggle('tabbed',bar);if(bar)$('#nav').innerHTML=tabs();
 s.bind?.();hydrate(view);if(toTop)view.scrollTop=0;fade();if(at==='join'&&W.peek===undefined)peek();
 if(!out&&tab==='home'&&S.active&&!S.active.ended)ticker=setInterval(()=>{const e=$('#mini');if(e)e.textContent=clock(elapsed())},1e3)}
function hold(){const y=view.scrollTop,sc=$$('.chips.row,.setpills,.friends',view).map(e=>e.scrollLeft),f=document.activeElement,key=f&&view.contains(f)&&[...f.attributes].filter(a=>a.name.startsWith('data-')||a.name==='id').map(a=>a.name==='id'?'#'+CSS.escape(a.value):`[${a.name}="${CSS.escape(a.value)}"]`)[0];
 render();view.scrollTop=y;$$('.chips.row,.setpills,.friends',view).forEach((e,i)=>e.scrollLeft=sc[i]||0);if(key)$(key,view)?.focus({preventScroll:true});fade()}
function tabs(){const live=S.active&&!S.active.ended;return `<div class="tabs">${[['home','Hôm nay','home'],['group','Nhóm','group'],['train','Tập','bar'],['me','Tao','me']].map(([k,l,i])=>`<button data-tab="${k}" class="${k==='train'?'act':''} ${k==='train'&&live?'live':''}" ${tab===k?'aria-current="page"':''}>${k==='train'?`<span class="disc">${ico(i)}</span>`:ico(i)}<span>${l}</span></button>`).join('')}</div>`}
// Cuộn xuống thì ánh sáng lùi lại, để phần đọc luôn tối và rõ.
function fade(){const y=view.scrollTop,q=heat.dataset.from==='top'?Math.max(0,1-y/260):Math.max(.1,1-y/280);heat.style.opacity=q;app.style.setProperty('--veil',tab==='train'?0:tab==='home'?Math.min(1,y/160):1)}
view.addEventListener('scroll',fade,{passive:true});
function go(t){tab=t;if(t==='me')month=0;if(t==='home')S.more=5;render(true);if(!stage())try{history.replaceState(null,'','#'+(t==='train'?'live':t))}catch{}view.focus({preventScroll:true});if(t==='home'||t==='group')setTimeout(poll)}
function sheet(html,closed){const d=$('#sheet');d.innerHTML=html;onShut=closed||null;if(!d.open)d.showModal();if(!d.contains(document.activeElement)||document.activeElement.tagName!=='INPUT')d.focus();d.scrollTop=0;hydrate(d)}
const shut=()=>{const d=$('#sheet');if(d.open){onShut=null;d.close()}};
$('#sheet').addEventListener('close',()=>{const f=onShut;onShut=null;f?.()});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'){const r=e.target.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)e.target.close()}});
function toast(t,undo){const e=$('#toast');e.innerHTML=`<span>${esc(t)}</span>${undo?'<button id="undo">Hoàn tác</button>':''}`;e.classList.add('on');if(undo)$('#undo').onclick=()=>{e.classList.remove('on');undo()};clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),undo?6000:3800)}
function ask(title,text,yes,no,fn,danger=true){sheet(`<h2 class="t-heading">${title}</h2><p class="smoke gap1">${text}</p><div class="stack tight gap2"><button class="btn wide" data-close>${no}</button><button class="btn wide ${danger?'danger':'solid'}" id="yes">${yes}</button></div>`);$('#yes').onclick=e=>fn(e.target)}


// Chạy một việc cần mạng: khóa nút, báo lỗi, không để bấm hai lần.
async function act(fn,b){if(busy)return;busy=true;if(b?.isConnected)b.disabled=true;
 try{return await fn()}catch(e){if(e.kind==='out')return dropOut(e.message);toast(e.kind?e.message:'Có lỗi lạ. Thử lại nha.');if(!e.kind)console.error(e);
  if(e.kind==='rule'&&tab==='train'&&S.ready)reload().then(()=>{if(!busy)render()}).catch(()=>{})}
 finally{busy=false;if(b?.isConnected)b.disabled=false}}
// Hết phiên hoặc đăng xuất: xóa sạch dữ liệu đang giữ.
function dropOut(msg){shut();Object.assign(S,{ready:false,failed:'',me:null,group:null,places:[],posts:[],active:null,rest:null});cur=null;cache.clear();for(const u of URLS.values())URL.revokeObjectURL(u);URLS.clear();W.step='login';W.peek=undefined;tab='home';render(true);if(msg)toast(msg)}
onNet=ok=>{if(S.net===ok)return;S.net=ok;setTimeout(()=>{if(S.ready&&!stage()&&tab==='home'&&!busy&&!sliding())hold()},60)};

// ---- bài đăng ----
const post=id=>S.posts.find(p=>p.id===id);
function proofSheet(id){const p=post(id);if(!p)return;const m=who(p.who),st=statusOf(p),flag=p.mine.includes('flag');
 sheet(`<h2 class="t-heading">${esc(st[2])}</h2><p class="t-small smoke">${esc(call(m))}, ${dayName(p.ts).toLowerCase()} lúc ${hm(p.ts)}${p.forgot?'':', '+p.min+' phút'}</p><div class="duo gap2"><div class="photo">${pic(p.p0,'Ảnh đầu buổi')}</div><div class="photo">${pic(p.p1,'Ảnh cuối buổi')}</div></div><div class="gap2">${evList(p.ev)}</div>${p.ch&&p.p1?`<p class="gap1"><span class="t-small smoke" style="display:block">Yêu cầu cuối buổi</span>${esc(p.ch)}</p>`:''}
 ${p.sets.length?`<p class="gap1"><span class="t-small smoke" style="display:block">Set đã ghi</span>${p.sets.map(s=>`${esc(s.lift)} ${kgs(s.kg)}kg × ${s.reps}`).join('<br>')}</p>`:''}
 ${p.flags?`<p class="t-small smoke gap1">${p.flags} người báo ảnh không khớp. Đủ 2 người thì buổi này không tính.</p>`:''}
 <div class="stack tight gap2">${p.who!=='me'&&p.ask&&!p.mine.includes('vouch')&&!counts(p)?`<button class="btn solid wide" data-vouch="${id}">Tao thấy nó tập thật</button>`:''}${p.who!=='me'&&p.verified&&p.p1?`<button class="btn wide" data-flag="${id}">${flag?'Bỏ báo ảnh không khớp':'Ảnh không khớp yêu cầu'}</button>`:''}<button class="btn wide" data-close>Đóng</button></div>`)}
function menuSheet(id){const p=post(id);if(!p)return;
 sheet(p.who==='me'?`<h2 class="vh">Tùy chọn</h2><div class="rows"><button data-share="${id}">${ico('upload')}Lưu ảnh đăng story</button><button class="danger" data-rm="${id}">${ico('x')}Xóa buổi này</button></div>`:
 `<h2 class="vh">Tùy chọn</h2><div class="rows">${p.verified&&p.p1?`<button data-flag="${id}">${ico('no')}<span class="grow">${p.mine.includes('flag')?'Bỏ báo ảnh không khớp':'Ảnh không khớp yêu cầu'}<span class="t-small smoke" style="display:block">Yêu cầu là: ${esc(p.ch)}</span></span></button>`:''}<button data-hide="${id}">${ico('x')}<span class="grow">Ẩn bài này<span class="t-small smoke" style="display:block">Chỉ ẩn trên máy này. Bài vẫn được tính như thường.</span></span></button></div>`)}
// Bỏ phiếu: đổi ngay trên màn hình, server không chịu thì trả lại như cũ.
const flip=(p,k)=>{const on=p.mine.includes(k),f={chalk:'chalk',flag:'flags',vouch:'votes'}[k];p.mine=on?p.mine.filter(x=>x!==k):[...p.mine,k];p[f]+=on?-1:1;return !on};
const vote=(id,k,b,after)=>act(async()=>{const p=post(id);if(!p)return;const on=flip(p,k);hold();try{await rpc('vote',{p_id:id,p_kind:k,p_on:on})}catch(e){const q=post(id);if(q)flip(q,k);hold();throw e}shut();hold();after?.(post(id),on)},b);
async function share(id){const p=post(id);await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.fillStyle='#0B090A';x.fillRect(0,0,1080,1920);
 const s=stat(S.me),h=Math.min(1,s.n/s.promise),g=x.createRadialGradient(120,1980,0,120,1980,500+900*h);g.addColorStop(0,'#FFB038');g.addColorStop(.28,'#FF6D29');g.addColorStop(.6,'#453027');g.addColorStop(1,'rgba(11,9,10,0)');x.fillStyle=g;x.fillRect(0,0,1080,1920);
 const put=async(path,X,Y,z,r)=>{const i=new Image;i.src=await photo(path);await i.decode();x.save();x.beginPath();x.roundRect(X,Y,z,z,r);x.clip();x.drawImage(i,X,Y,z,z);x.restore()};
 if(p.p1||p.p0)await put(p.p1||p.p0,60,230,960,76);if(p.p1&&p.p0){x.fillStyle='#fff';x.beginPath();x.roundRect(94,264,272,272,54);x.fill();await put(p.p0,100,270,260,48)}
 const T=(t,Y,z,w=600,wide='expanded',col='#fff')=>{x.fillStyle=col;x.font=`${w} ${z}px Archivo,sans-serif`;try{x.fontStretch=wide}catch{}x.fillText(t,60,Y,960)},b=[...p.sets].sort((a,b)=>b.kg-a.kg)[0];
 T('Spell Discipline',160,46);T(p.cap||'Xong buổi '+TYPES[p.type].toLowerCase(),1310,66);T(TYPES[p.type]+(p.forgot?'':`, ${p.min} phút`),1392,44,500,'normal');if(b)T(`${b.lift} ${kgs(b.kg)}kg × ${b.reps}`,1456,44,500,'normal');
 T(`${s.n}/${s.promise}`,1730,210);T('buổi tuần này'+(s.streak>1?`, ${s.streak} tuần liên tiếp`:''),1806,44,600,'normal');
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),f=new File([blob],'spell-discipline.png',{type:'image/png'});
 if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Đã lưu ảnh story.')}
async function sendInvite(){const url=location.origin+location.pathname+'#'+S.group.code;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{return await navigator.share({title:'Spell Discipline',text:`Vào nhóm ${S.group.name} tập với tao`,url})}catch(e){if(e.name==='AbortError')return}}
 sheet(`<h2 class="t-heading">Link mời vào ${esc(S.group.name)}</h2><p class="smoke gap1">Ai có link này đều vào được nhóm, nên chỉ gửi cho người quen. Nhóm tối đa 12 người.</p><div class="gap2">${field('lk','Link mời',`readonly value="${esc(url)}"`)}</div><div class="stack tight gap2"><button class="btn solid wide" id="cp">Chép link</button><button class="btn quiet wide" data-close>Đóng</button></div>`);$('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(url);shut();toast('Đã chép link mời.')}catch{$('#lk').select();$('#cp').textContent='Đã chọn, giữ để chép'}}}
function remind(b){if(PUSH.on)return act(async()=>{await PUSH.disable();hold();toast('Đã tắt nhắc trên máy này.')},b);
 if(PUSH.ios&&!PUSH.app)return sheet(`<h2 class="t-heading">Thêm app vào Màn hình chính</h2><p class="smoke gap1">iPhone chỉ cho app gửi thông báo khi mở từ Màn hình chính. Cần iOS 16.4 trở lên.</p><ol class="rows gap1">${['Mở trang này bằng Safari, bấm nút Chia sẻ.','Chọn "Thêm vào MH chính".','Mở app từ biểu tượng mới, đăng nhập lại.','Vào tab Tao, bật "Nhắc bấm kết thúc".'].map((t,i)=>`<li><b class="t-figure">${i+1}</b><span>${t}</span></li>`).join('')}</ol>${S.active?'<p class="t-small smoke gap1">Buổi đang tập vẫn còn, nhưng set đã ghi chỉ nằm ở đây.</p>':''}<button class="btn solid wide gap2" data-close>Hiểu rồi</button>`);
 if(!PUSH.can)return toast('Trình duyệt này không nhận thông báo được. Mở bằng Chrome hoặc Safari nha.');
 act(async()=>{await PUSH.enable();shut();hold();toast('Đã bật. Tới giờ tao nhắc mày bấm kết thúc.')},b)}

// ---- mọi nút bấm: tên trong data-... dẫn tới việc cần làm ----
const ON={
 tab:go,close:()=>$('#sheet').close(),member:memberSheet,proof:proofSheet,menu:menuSheet,
 chalk:(v,b)=>vote(v,'chalk',b),
 vouch:(v,b)=>vote(v,'vouch',b,p=>toast(counts(p)?`Đủ hai người. Buổi này của ${who(p.who)?.name||'bạn mày'} được tính.`:'Đã xác nhận. Còn thiếu một người nữa.')),
 flag:(v,b)=>vote(v,'flag',b,(p,on)=>toast(on?(p.flags>1?'Đã báo. Đủ hai người nên buổi này không tính nữa.':'Đã báo. Đủ hai người thì buổi này không tính.'):'Đã bỏ báo.',on?()=>vote(v,'flag'):null)),
 hide:v=>{S.hidden.push(v);jset('spell-hidden',S.hidden);shut();hold();toast('Đã ẩn bài này.',()=>{S.hidden=S.hidden.filter(x=>x!==v);jset('spell-hidden',S.hidden);hold()})},
 unhide:()=>{S.hidden=[];jset('spell-hidden',null);hold();toast('Đã hiện lại các bài bị ẩn.')},
 rm:v=>ask('Xóa buổi này?','Ảnh và số liệu mất luôn, tuần này cũng trừ đi buổi này.','Xóa buổi','Giữ lại',b=>act(async()=>{const p=post(v);await removePhotos([p.p0,p.p1].filter(Boolean));await rpc('delete_session',{p_id:v});await reload();shut();hold();toast('Đã xóa buổi tập.')},b)),
 askfor:(v,b)=>{if(people().length<3)return toast('Nhóm cần ít nhất ba người thì mới xác nhận được.');act(async()=>{await rpc('ask_vouch',{p_id:v});await loadFeed();hold();toast('Đã nhờ. Đủ hai người xác nhận thì buổi này được tính.')},b)},
 swap:(v,b)=>{const m=$('.main',b.parentElement),x=m.firstElementChild,y=b.firstElementChild;m.append(y);b.append(x)},
 older:()=>{S.more+=5;hold()},share:(v,b)=>act(()=>share(v).then(shut,()=>{throw new Oops('Chưa tạo được ảnh. Bấm lại lần nữa.','x')}),b),
 invite:sendInvite,
 leave:()=>ask('Rời nhóm này?','Anh em sẽ không thấy buổi tập của mày nữa. Buổi tập vẫn còn trong tài khoản của mày.','Rời nhóm','Ở lại',b=>act(async()=>{await rpc('leave_group');await reload();shut();tab='home';render(true);toast('Đã rời nhóm.')},b)),
 kick:v=>{const m=who(v);ask(`Mời ${esc(m.name)} ra khỏi nhóm?`,'Link mời cũ cũng hết hạn, muốn rủ người mới thì gửi link mới.','Mời ra','Thôi',b=>act(async()=>{await rpc('kick',{p_user:v});await reload();shut();hold();toast(`${m.name} đã ra khỏi nhóm.`)},b))},
 month:v=>{month=Math.min(0,month+ +v);hold()},
 promise:(v,b)=>act(async()=>{await rpc('set_promise',{p_n:+v});await loadState();hold()},b),
 remind:(v,b)=>remind(b),
 place:(v,b)=>act(async()=>{const n=S.places.find(p=>p.id===v)?.name;await rpc('delete_place',{p_id:v});await loadState();hold();toast(`Đã xóa ${n}.`)},b),
 out:()=>{const f=()=>{signOut();dropOut()};S.active||Object.keys(pending()).length?ask('Đăng xuất khi đang tập?','Set đã ghi và ảnh chưa gửi trên máy này sẽ mất.','Đăng xuất','Ở lại',f):ask('Đăng xuất?','Buổi tập và chuỗi tuần vẫn còn khi mày đăng nhập lại.','Đăng xuất','Ở lại',f,false)},
 wipe:()=>ask('Xóa tài khoản?','Mọi ảnh, buổi tập và chuỗi tuần của mày sẽ bị xóa khỏi server, không lấy lại được.','Xóa hết','Giữ lại',b=>act(async()=>{const a=S.active;await flush();await removePhotos([...mine().flatMap(p=>[p.p0,p.p1]),a?.p0,a&&photoPath(a.id,1)].filter(Boolean));await rpc('delete_me');signOut();dropOut();W.step='';render(true);toast('Đã xóa tài khoản.')},b)),
 net:(v,b)=>S.ready?act(async()=>{await flush();await reload();hold();toast('Có mạng lại rồi.')},b):boot(),
 // buổi tập
 camok:()=>openCam(),flip:()=>{facing=facing==='user'?'environment':'user';openCam()},
 loc:()=>{locate()},saveplace:askPlace,recheck:()=>{S.active.phase='';check()},relocate:()=>{locate();S.active.phase='';check()},
 lift:v=>{pickLift(v);hold()},newlift:newLift,step:v=>{const [k,d]=v.split(',');cur[k]=Math.max(k==='reps'?1:0,Math.min(999,(parseFloat(cur[k])||0)+ +d));$('#'+k).value=cur[k];fit($('#'+k))},
 add:()=>addSet(readSet()),again:()=>addSet({...S.active.sets.at(-1)}),
 delset:v=>{const a=S.active,s=a.sets[v];a.sets.splice(v,1);saveDraft();hold();toast(`Đã xóa set ${s.lift} ${kgs(s.kg)} × ${s.reps}.`,()=>{if(S.active!==a||a.ended)return;a.sets.splice(v,0,s);saveDraft();hold()})},
 rest:v=>{S.rest=+v?S.rest+v*1e3:null;hold()},
 drop:()=>ask('Hủy buổi này?','Ảnh đầu buổi và các set đã ghi sẽ mất.','Hủy buổi','Tập tiếp',b=>act(async()=>{const a=S.active;await flush();await removePhotos([a.p0]);await rpc('delete_session',{p_id:a.id});cur=null;await reload();shut();go('home');toast('Đã hủy buổi tập.')},b)),
 topost:()=>{S.active.step='post';saveDraft();render(true)},toresult:()=>{S.active.step='result';saveDraft();render(true)},
 type:v=>{S.active.type=v;saveDraft();hold()},askswitch:()=>{S.active.ask=!S.active.ask;saveDraft();hold()},publish:(v,b)=>publish(b),
 // vào app
 w:v=>{const e=$('#we');if(e)W.email=e.value.trim();W.step=v;render(true)},wp:v=>{W.promise=Math.max(2,Math.min(6,W.promise+ +v));hold()},
 swear:(v,b)=>act(async()=>{await rpc('set_promise',{p_n:W.promise});await loadState();W.step='';render(true)},b),
 later:()=>{clearInvite();render(true)},enter:()=>{W.step='';go('home')},
 join:(v,b)=>act(async()=>{const c=invite(),fresh=!S.group;if(S.group){await rpc('leave_group');await loadState()}await rpc('join_group',{p_code:c});clearInvite();await reload();inGroup(fresh);toast('Vào nhóm rồi. Chào anh em đi.')},b)};
const clearInvite=()=>{history.replaceState(null,'',location.pathname);W.peek=undefined};
const inGroup=fresh=>{W.step=fresh&&!mine().length&&!S.active?'first':'';tab='home';render(true)};
async function peek(){const c=invite();try{const g=await rpc('peek_group',{p_code:c});if(invite()!==c)return;W.peek=g}catch(e){if(e.kind==='out')return dropOut(e.message);S.failed=e.message;S.ready=false}render()}
const FORM={
 up:f=>enterApp('up',f),in:f=>enterApp('in',f),
 name:f=>act(async()=>{W.name=$('#wn').value.trim();await rpc('set_name',{p_name:W.name});W.step='promise';await loadState();render(true)},$('button',f)),
 make:f=>act(async()=>{await rpc('create_group',{p_name:$('#wg').value});await reload();inGroup(true);toast('Nhóm lập xong rồi. Rủ người vào đi.')},$('button',f)),
 paste:()=>{const m=$('#wl').value.trim().match(/([a-z0-9]{12})$/);if(!m)return toast('Link này không đúng. Chép lại cả link nha.');W.peek=undefined;location.hash=m[1]}};
const enterApp=(kind,f)=>act(async()=>{W.email=$('#we').value.trim();await sign(kind,W.email,$('#wp').value);W.step='';S.ready=false;S.failed='';render(true);try{await reload()}catch(e){if(e.kind==='out')throw e;S.failed=e.message}render(true)},$('button',f));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const k in b.dataset)if(ON[k])return ON[k](b.dataset[k],b)});
document.addEventListener('submit',e=>{const k=e.target.dataset.form;if(!k)return;e.preventDefault();FORM[k](e.target)});

// ---- giữ dữ liệu mới ----
async function poll(){if(document.hidden||busy||!S.ready||stage()||$('#sheet').open||!['home','group'].includes(tab))return;
 const snap=()=>JSON.stringify([S.posts,S.group,S.active?.id,S.active?.ended]),old=snap(),had=new Set(S.posts.map(p=>p.id));
 try{await reload();if(busy||sliding()||$('#sheet').open||!['home','group'].includes(tab)||snap()===old)return;hold();const f=S.posts.find(p=>!had.has(p.id)&&p.who!=='me'&&who(p.who));if(f)toast(`${who(f.who).name} vừa tập xong.`)}catch(e){if(e.kind==='out')dropOut(e.message)}}
setInterval(poll,2e4);
document.addEventListener('visibilitychange',()=>{if(!S.ready||stage())return;if(document.hidden){if(stream)stopCam();return}sendPhotos();if(usesCam()&&!busy&&asked('cam'))openCam();else poll()});
addEventListener('online',()=>{sendPhotos();poll()});
addEventListener('hashchange',()=>{shut();W.peek=undefined;const h=location.hash.slice(1);if(S.ready&&!stage()&&(SCREENS[h]||h==='live'))go(h==='live'?'train':h);else render(true)});
async function boot(){S.failed='';render();if(!auth||!SB.url)return;try{await reload()}catch(e){if(e.kind==='out')return dropOut(e.message);S.failed=e.message;return render()}
 const h=location.hash.slice(1);if(h==='live')tab=S.active?'train':'home';else if(SCREENS[h])tab=h;if(tab==='me')month=0;render(true);sendPhotos();
 PUSH.init().then(()=>{if(PUSH.on&&(tab==='me'||atLive())&&!$('#sheet').open&&!sliding())hold()}).catch(()=>{})}
boot();
