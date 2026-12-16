export function useApi() {
 const {token,clear}=useSession(); const base=useRuntimeConfig().public.apiBase
 return async function api<T=any>(path:string,options:any={}):Promise<T>{
  try{return await $fetch<T>(path,{...options,baseURL:base,headers:{...(options.headers||{}),...(token.value?{Authorization:`Bearer ${token.value}`}:{})}})}
  catch(e:any){if(e.status===401 && path!=='/api/auth/login'){clear();await navigateTo('/login')}throw new Error(e.data?.error||e.message||'Request failed')}
 }
}
