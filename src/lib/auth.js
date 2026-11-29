const TK='nk_token',DK='nk_device',NK='nk_name'

export const getToken=()=>localStorage.getItem(TK)||''
export const localName=()=>localStorage.getItem(NK)||''
export const saveName=n=>localStorage.setItem(NK,n)
export const clearSession=()=>localStorage.removeItem(TK)
export const saveSession=d=>{if(d?.token)localStorage.setItem(TK,d.token)}
export function deviceId(){
  let d=localStorage.getItem(DK)
  if(!d){d=crypto.randomUUID?.()||String(Date.now()+Math.random());localStorage.setItem(DK,d)}
  return d
}
export const authHeader=()=>getToken()?{Authorization:'Bearer '+getToken()}:{}
export async function ensureSession(){
  if(getToken())return getToken()
  const name=localName()
  if(!name)return ''
  const d=await api('/api/session',{method:'POST',body:{name,deviceId:deviceId()}})
  saveSession(d)
  return d.token
}

export async function api(path,{method='GET',body}={}){
  const headers={...authHeader()}
  if(body!==undefined)headers['Content-Type']='application/json'
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000)
  try{
    const r=await fetch(path,{method,headers,signal:ctl.signal,body:body===undefined?undefined:JSON.stringify(body)})
    let d=null
    try{d=await r.json()}catch{}
    if(!r.ok){const e=new Error(d?.error||'HTTP '+r.status);e.status=r.status;e.data=d;throw e}
    return d
  }finally{clearTimeout(timer)}
}
