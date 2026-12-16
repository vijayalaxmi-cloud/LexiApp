type User = { id: number; name: string; email: string; role: string }
export function useSession() {
 const token = useState<string>('token', () => '')
 const user = useState<User|null>('user', () => null)
 function restore() { if (!import.meta.client || token.value) return; try { token.value = sessionStorage.getItem('lexiapp.token') || ''; user.value = JSON.parse(sessionStorage.getItem('lexiapp.user') || 'null') } catch { clear() } }
 function save(data: {token:string,user:User}) {token.value=data.token;user.value=data.user;sessionStorage.setItem('lexiapp.token',data.token);sessionStorage.setItem('lexiapp.user',JSON.stringify(data.user))}
 function clear(){token.value='';user.value=null;if(import.meta.client){sessionStorage.removeItem('lexiapp.token');sessionStorage.removeItem('lexiapp.user')}}
 return {token,user,restore,save,clear}
}
