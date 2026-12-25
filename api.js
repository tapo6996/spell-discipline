// Nói chuyện với server: đăng nhập, gọi hàm, ảnh.
const AUTH='spell-auth',PEND='spell-pending';
const jget=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const jset=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let auth=jget(AUTH),refreshing=null;
class Oops extends Error{constructor(m,kind){super(m);this.kind=kind}}
async function http(path,o={}){const c=new AbortController,t=setTimeout(()=>c.abort(),20e3);
 try{return await fetch(SB.url+path,{...o,signal:c.signal,headers:{apikey:SB.key,...o.headers}})}catch{throw new Oops('Mạng đang yếu. Kiểm tra sóng rồi thử lại.','net')}finally{clearTimeout(t)}}
const keep=s=>{auth={at:s.access_token,rt:s.refresh_token,exp:Date.now()+s.expires_in*1e3,uid:s.user.id};jset(AUTH,auth)};
const AUTH_ERR={invalid_credentials:'Sai email hoặc mật khẩu.',user_already_exists:'Email này có tài khoản rồi. Bấm "Đăng nhập".',email_exists:'Email này có tài khoản rồi. Bấm "Đăng nhập".',weak_password:'Mật khẩu cần ít nhất 8 ký tự.',email_address_invalid:'Email này không dùng được.',email_not_confirmed:'Mở email để xác nhận tài khoản trước.',over_request_rate_limit:'Thử nhiều lần quá. Đợi vài phút rồi thử lại.',signup_disabled:'Hiện chưa mở đăng ký.'};
async function sign(kind,email,password){const r=await http(kind==='up'?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})}),b=await r.json().catch(()=>({}));
 if(!r.ok)throw new Oops(AUTH_ERR[b.error_code]||'Chưa vào được. Thử lại sau vài phút.','auth');
 if(!b.access_token)throw new Oops('Mở email để xác nhận tài khoản rồi đăng nhập.','auth');keep(b)}
async function token(force){if(!auth)throw new Oops('Mày cần đăng nhập lại.','out');if(!force&&auth.exp-Date.now()>6e4)return auth.at;
 refreshing??=(async()=>{const r=await http('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({refresh_token:auth.rt})});
  if(r.ok)return keep(await r.json());if(r.status>=500||r.status===429)throw new Oops('Server đang bận. Thử lại sau chút nữa.','net');
  const o=jget(AUTH);if(o&&o.rt!==auth.rt){auth=o;return}auth=null;jset(AUTH,null);throw new Oops('Mày cần đăng nhập lại.','out')})().finally(()=>refreshing=null);
 await refreshing;return auth.at}
async function authed(path,o={}){let r=await http(path,{...o,headers:{...o.headers,authorization:'Bearer '+await token()}});if(r.status===401)r=await http(path,{...o,headers:{...o.headers,authorization:'Bearer '+await token(true)}});return r}
async function rpc(name,args={}){const r=await authed('/rest/v1/rpc/'+name,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(args)}),t=await r.text();let b=null;try{b=t?JSON.parse(t):null}catch{}
 if(r.ok)return b;throw new Oops(b?.code==='P0001'?b.message:'Server chưa làm được việc này. Thử lại nha.',b?.code==='P0001'?'rule':'server')}
function signOut(){if(auth)http('/auth/v1/logout?scope=local',{method:'POST',headers:{authorization:'Bearer '+auth.at}}).catch(()=>{});auth=null;for(const k of [AUTH,PEND,'spell-sets'])jset(k,null)}
// Ảnh nằm chờ trong máy cho tới khi gửi xong, nên tắt app giữa chừng không mất.
const MEM={};const pending=()=>({...jget(PEND),...MEM});
function queue(path,data){const p=jget(PEND)||{};p[path]=data;if(!jset(PEND,p))MEM[path]=data}
let flushing=null;
const flush=()=>flushing??=(async()=>{for(const [path,data] of Object.entries(pending())){
  const r=await authed('/storage/v1/object/shots/'+path,{method:'POST',headers:{'content-type':'image/jpeg'},body:await(await fetch(data)).blob()});
  if(!r.ok&&r.status>=500)throw new Oops('Chưa gửi được ảnh. Thử lại nha.','net');
  const p=jget(PEND)||{};delete p[path];jset(PEND,Object.keys(p).length?p:null);delete MEM[path]}})().finally(()=>flushing=null);
const cache=new Map;
function photo(path){const w=pending()[path];if(w)return Promise.resolve(w);if(!cache.has(path))cache.set(path,authed('/storage/v1/object/authenticated/shots/'+path).then(async r=>{if(!r.ok)throw 0;return URL.createObjectURL(await r.blob())}).catch(e=>{cache.delete(path);throw e}));return cache.get(path)}
const removePhotos=paths=>paths.length?authed('/storage/v1/object/shots',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({prefixes:paths})}).then(r=>{if(!r.ok)throw new Oops('Chưa xóa được ảnh. Thử lại nha.','server')}):Promise.resolve();
