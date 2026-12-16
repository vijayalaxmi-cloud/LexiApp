import {io} from 'socket.io-client'
export function useLive(refresh:()=>void){const {token}=useSession();const base=useRuntimeConfig().public.apiBase;let socket:ReturnType<typeof io>|undefined;onMounted(()=>{if(!token.value)return;socket=io(base,{auth:{token:token.value}});socket.on('change',refresh);socket.on('connect',refresh)});onBeforeUnmount(()=>socket?.disconnect())}
