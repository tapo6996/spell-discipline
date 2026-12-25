// Mảnh giao diện dùng lại ở nhiều màn hình. Mỗi hàm trả về HTML.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PATH={home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',group:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c.4-4 2.900-6 6.500-6s6.100 2 6.500 6M16 4.500a3.300 3.300 0 0 1 0 6.200M18 14.500c2.200.7 3.300 2.600 3.500 5.500',bar:'M3 10v4M6.500 7v10M17.500 7v10M21 10v4M6.500 12h11',me:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 21c.5-4.500 3.300-7 7.500-7s7 2.500 7.500 7',
 ok:'M5 12.500l4.500 4.500L19 7.500',no:'M6 12h12',x:'M6 6l12 12M18 6L6 18',right:'M5 12h14M13 6l6 6-6 6',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',more:'M5 12h.01M12 12h.01M19 12h.01',flip:'M4 9.500A8 8 0 0 1 18 6.500l2 2M20 3.500v5h-5M20 14.500A8 8 0 0 1 6 17.500l-2-2M4 20.500v-5h5',
 pin:'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21M12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5',warn:'M12 4l9 16H3zM12 10v4.500M12 17.300v.01',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7.500V12l3 2',flame:'M12 21c3.900 0 6.500-2.600 6.500-6.200 0-4.300-3.700-6-4.300-10.300C11 6 9.600 8.600 9.900 11 8.700 10.600 8 9.500 7.900 8.300 6.400 10 5.500 12 5.500 14.600 5.500 18.400 8.100 21 12 21',cal:'M5 6h14v14H5zM5 10.500h14M9 3.500V7M15 3.500V7',link:'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',
 cam:'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7',off:'M3 3l18 18M8.500 5.900A15 15 0 0 1 21 9M3 9a15 15 0 0 1 3-2M6.500 12.800A10 10 0 0 1 10 11M14.500 11.600a10 10 0 0 1 3 1.700M12 18.500v.01',hand:'M4 13c3-1 4 1 6 0s3-4 6-4M6 8.500l.01 0M9.500 5.500h.01M14 4.500h.01M18 6h.01M5 18c4-1 5 1 8 0s4-3 7-3',mail:'M4 6h16v12H4zM4 7l8 6.500L20 7',repeat:'M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3',lift:'M3 10v4M6.500 7v10M17.500 7v10M21 10v4M6.500 12h11',upload:'M12 16V5M7.500 9.500L12 5l4.500 4.500M5 19.500h14'};
const ico=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[n]}"/></svg>`;
const hm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const dm=t=>`${new Date(t).getDate()}/${new Date(t).getMonth()+1}`;
const dayName=t=>sameDay(t,now())?'Hôm nay':sameDay(t,addDays(now(),-1))?'Hôm qua':['Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy','Chủ nhật'][weekday(t)]+' '+dm(t);
const clock=ms=>{const s=Math.max(0,Math.floor(ms/1e3)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return (h?h+':':'')+p(Math.floor(s/60)%60)+':'+p(s%60)};
const kgs=n=>String(n).replace('.',',');
const short=n=>n.length>10?n.split(' ').at(-1):n;                          // tên dài: gọi bằng chữ cuối
const call=m=>m.id==='me'?'Mày':m.name;

const circle=p=>`<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="r0" cx="24" cy="24" r="22"/>${p>0?`<circle class="r1" cx="24" cy="24" r="22" pathLength="100" stroke-dasharray="${Math.min(100,p*100)} 200"/>`:''}</svg>`;
function avatar(m,big){const s=stat(m),p=s.n/s.promise;return `<span class="av ${p>=1?'full':''} ${big?'big':''}" role="img" aria-label="${esc(m.name)}, tuần này ${s.n}/${s.promise} buổi">${circle(p)}<b>${esc([...m.name.split(' ').at(-1)][0].toUpperCase())}</b></span>`}
const noPic=t=>`<div class="none t-small">${ico('cam')}${t}</div>`;
const pic=(n,alt)=>{if(!n)return noPic('Không có ảnh');const u=S.active&&n.includes(S.active.id)&&pending()[n]||URLS.get(n);return `<img ${u?`src="${esc(u)}"`:`data-path="${esc(n)}"`} alt="${alt}">`};
const fill=i=>photo(i.dataset.path).then(u=>{i.src=u;delete i.dataset.path}).catch(()=>{if(i.isConnected&&i.alt)i.outerHTML=noPic('Chưa tải được ảnh')});
const lazy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){lazy.unobserve(e.target);fill(e.target)}}),{root:document.querySelector('#view'),rootMargin:'500px'});
const hydrate=r=>$$('img[data-path]',r).forEach(i=>r.id==='sheet'?fill(i):lazy.observe(i));

function slide(id,label,{unlit=false,again='Bấm lần nữa để xác nhận'}={}){return `<div class="slide ${unlit?'unlit':''}" id="${id}" role="slider" tabindex="0" aria-label="${label}. Kéo sang phải, hoặc bấm hai lần." aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-label="${label}" data-again="${again}"><span class="lamp"></span><span class="say">${label}</span><span class="knob"><span class="grip"></span><span class="go">${ico('right')}</span></span></div>`}
// Kéo hết đường, bấm hai lần, hoặc dùng phím mũi tên đều chạy được.
function bindSlide(el,done){if(!el)return;let x0=null,x=0,moved=false,armed=0,fired=false;const say=$('.say',el),max=()=>el.clientWidth-138;
 const put=v=>{x=Math.max(0,Math.min(max(),v));el.style.setProperty('--x',x+'px');const p=Math.round(x/max()*100);el.setAttribute('aria-valuenow',p);return p};
 const home=()=>{el.classList.add('back');el.classList.remove('held');put(0)},fire=()=>{if(fired)return;fired=true;el.classList.add('back');put(max());setTimeout(()=>{fired=false;done();if(el.isConnected)home()},180)};
 const arm=()=>{if(armed){clearTimeout(armed);armed=0;return fire()}el.classList.add('armed');el.classList.add('back');put(max()*.16);say.textContent=el.dataset.again;armed=setTimeout(()=>{armed=0;say.textContent=el.dataset.label;el.classList.remove('armed');home()},4e3)};
 el.onpointerdown=e=>{if(e.button)return;x0=e.clientX-x;moved=false;el.setPointerCapture(e.pointerId);el.classList.remove('back')};
 el.onpointermove=e=>{if(x0===null)return;if(Math.abs(e.clientX-x0-x)>4||moved){if(!moved)el.classList.add('held');moved=true;put(e.clientX-x0)}};
 el.onpointerup=()=>{if(x0===null)return;x0=null;if(!moved)return arm();x>=max()*.82?fire():home()};
 el.onpointercancel=()=>{x0=null;home()};
 el.onkeydown=e=>{const k=e.key;if(k==='ArrowRight'||k==='ArrowUp'){e.preventDefault();el.classList.add('back');if(put(x+max()/4)>=99)fire()}else if(k==='ArrowLeft'||k==='ArrowDown'){e.preventDefault();el.classList.add('back');put(x-max()/4)}else if(k==='End'){e.preventDefault();fire()}else if(k==='Home'){e.preventDefault();home()}else if(k==='Enter'||k===' '){e.preventDefault();arm()}}}

function weekRow(m){const ws=weekStart(now()),s=stat(m),t=weekday(now());let done=0;
 return `<ul class="week" aria-label="Bảy ngày trong tuần">${DAYS.map((d,i)=>{const ps=S.posts.filter(p=>p.who===m.id&&sameDay(p.ts,addDays(ws,i))),c=ps.find(counts),p=c||ps[0];if(c)done++;
  const v=p?Math.min(1,.42+p.min/110):.1,cls=c?(done>=s.promise?'on top':'on'):p?'maybe':'';
  return `<li class="t-small ${i===t?'now':''}"><span class="vh">${dayName(addDays(ws,i))}: ${c?c.min+' phút, đã tính':p?'chưa xác thực':'chưa tập'}</span><div class="col" aria-hidden="true"><div class="bar grain ${cls}" style="--v:${v}">${c?`<span class="tick">${ico('ok')}</span>`:''}</div></div><span class="day" aria-hidden="true">${d}</span></li>`}).join('')}</ul>`}

function heatmap(m,weeks=17){const ws=weekStart(now()),ps=S.posts.filter(p=>p.who===m.id),by={};ps.forEach(p=>(by[+dayStart(p.ts)]??=[]).push(p));
 let h=['T2','','T4','','T6','','CN'].map(d=>`<span>${d}</span>`).join('');
 for(let w=weeks-1;w>=0;w--){const a=addDays(ws,-7*w),pr=promiseAt(m,a);let n=0;for(let d=0;d<7;d++){const day=addDays(a,d),q=by[+day]||[];let c='';if(q.some(counts)){n++;c=n===pr?'k':'x'}else if(q.length)c='u';h+=`<i class="${c} ${+day>now()?'f':''} ${sameDay(day,now())?'t':''}"></i>`}}
 return `<div class="heatmap" style="--weeks:${weeks}" role="img" aria-label="${weeks} tuần gần đây: ${ps.filter(counts).length} buổi được tính">${h}</div>`}
const legend=`<p class="legend t-small"><span><i></i>Nghỉ</span><span><i class="u"></i>Chưa xác thực</span><span><i class="x"></i>Được tính</span><span><i class="k"></i>Đủ lời hứa</span></p>`;
const evList=(ev,play)=>`<ul class="evidence ${play?'play':''}">${ev.map((e,i)=>`<li class="${e.ok?'':'no'}" style="--n:${i}"><span class="mark">${ico(e.ok?'ok':'no')}</span><span><span class="vh">${e.ok?'Đạt: ':'Chưa đạt: '}</span>${esc(e.label)}</span></li>`).join('')}</ul>`;
const field=(id,label,attrs='',hint='')=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" ${attrs}>${hint?`<p class="t-small smoke">${hint}</p>`:''}</div>`;
const segments=s=>`<div class="pips" role="img" aria-label="${s.n} trên ${s.promise} buổi">${Array.from({length:Math.max(s.n,s.promise)},(_,i)=>`<i class="${i<s.n?(i>=s.promise-1?'k':'x'):''}"></i>`).join('')}</div>`;

const statusOf=p=>p.verified?(p.flags>=2?['bad','warn','Bị báo ảnh không khớp']:['ok','ok','Đã xác thực']):counts(p)?['ok','ok','Anh em đã xác nhận']:p.ask?['','clock',`Chờ xác nhận, ${p.votes}/2 người`]:['','no','Chưa xác thực'];
function postCard(p){const m=who(p.who),me=p.who==='me',b=[...p.sets].sort((a,b)=>b.kg-a.kg)[0],[c,i,t]=statusOf(p),has=k=>p.mine.includes(k);
 return `<article class="post" id="${p.id}"><header class="head"><button data-member="${m.id}" aria-label="Xem ${esc(call(m))}">${avatar(m)}</button><div class="who"><b class="t-label">${esc(call(m))}</b><p class="t-small smoke">${dayName(p.ts)}, ${hm(p.ts)}${p.place?' · '+esc(p.place):''}</p></div><button class="icon-btn bare" data-menu="${p.id}" aria-label="Tùy chọn cho bài của ${esc(call(m))}">${ico('more')}</button></header>
 <div class="photo"><div class="main">${pic(p.p1||p.p0,p.p1?'Ảnh cuối buổi':'Ảnh đầu buổi')}</div>${p.p1&&p.p0?`<button class="inset" data-swap aria-label="Đổi ảnh đầu và cuối buổi">${pic(p.p0,'Ảnh đầu buổi')}</button>`:''}${p.cap?`<p class="says">${esc(p.cap)}</p>`:''}</div>
 <div class="facts"><b class="t-figure">${p.forgot?'Chưa rõ giờ':p.min+' phút'}</b><b class="t-figure">${TYPES[p.type]}</b>${b?`<span class="t-small">${esc(b.lift)} <b class="t-figure" style="color:#fff">${kgs(b.kg)}kg × ${b.reps}</b></span>`:''}</div>
 <div class="under"><button class="status ${c}" data-proof="${p.id}">${ico(i)}${t}${ico('next')}</button>${me&&p.chalk?`<span class="t-small smoke">${p.chalk} người ném phấn</span>`:''}</div>
 ${me?(!p.verified&&!p.ask&&longOk(p)&&!mine().some(q=>q.ask&&sameWeek(q.ts,p.ts))?`<button class="btn wide" data-askfor="${p.id}">Nhờ anh em xác nhận</button>`:''):`<button class="chalk" data-chalk="${p.id}" aria-pressed="${has('chalk')}">${ico('hand')}${has('chalk')?'Đã ném phấn':'Ném phấn'}${p.chalk?`<span class="n">${p.chalk}</span>`:''}</button>`}</article>`}
