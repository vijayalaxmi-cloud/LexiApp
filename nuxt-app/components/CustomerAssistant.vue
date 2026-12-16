<script setup lang="ts">
type Message={id:number;role:string;text:string;feedback?:string|null;createdAt:string}
type Conversation={id:number;title:string;status:string;messages:Message[]}
const api=useApi(),{user}=useSession(),open=ref(false),expanded=ref(false),conversation=ref<Conversation|null>(null),history=ref<Conversation[]>([]),draft=ref(''),busy=ref(false),error=ref(''),thread=ref<HTMLElement|null>(null)
const suggestions=['Check product availability','Check order details','What is your shipping policy?','How do I return rental equipment?']
const scroll=()=>nextTick(()=>{if(thread.value)thread.value.scrollTop=thread.value.scrollHeight})
async function list(){history.value=await api('/api/support/conversations')}
async function fresh(){conversation.value=await api('/api/support/conversations',{method:'POST'});await list();scroll()}
async function run(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';try{await fn()}catch(e:any){error.value=e.message}finally{busy.value=false}}
async function toggle(){open.value=!open.value;if(open.value)await run(async()=>{await list();if(!conversation.value){if(history.value[0])await select(history.value[0].id);else await fresh()}else await select(conversation.value.id)})}
async function select(id:number){conversation.value=await api(`/api/support/conversations/${id}`);scroll()}
async function send(text=draft.value){const message=text.trim();if(!message||!conversation.value||busy.value)return;await run(async()=>{conversation.value=await api(`/api/support/conversations/${conversation.value!.id}/messages`,{method:'POST',body:{text:message}});draft.value='';await list();scroll()})}
async function status(status:string){if(!conversation.value)return;await run(async()=>{conversation.value=await api(`/api/support/conversations/${conversation.value!.id}/status`,{method:'PATCH',body:{status}});await list();scroll()})}
async function feedback(m:Message,feedback:string){await run(async()=>{await api(`/api/support/conversations/${conversation.value!.id}/messages/${m.id}/feedback`,{method:'PATCH',body:{feedback}});m.feedback=feedback})}
let timer:ReturnType<typeof setInterval>|undefined
onMounted(()=>{timer=setInterval(()=>{if(open.value&&conversation.value?.status==='ESCALATED'&&!busy.value)void run(()=>select(conversation.value!.id))},7000)})
onBeforeUnmount(()=>{if(timer)clearInterval(timer)})
watch(()=>user.value?.id,()=>{open.value=false;conversation.value=null;history.value=[];draft.value='';error.value=''})
</script>
<template>
 <div v-if="user" class="assistant-dock">
  <section v-if="open" class="assistant-window" :class="{expanded}" aria-label="Customer Assistant">
   <div class="assistant-head"><div><strong>Customer Assistant</strong><small>Policy answers &amp; support</small></div><div class="assistant-head-actions"><button type="button" @click="expanded=!expanded" :aria-label="expanded?'Restore chat':'Expand chat'">{{expanded?'↙':'↗'}}</button><button type="button" aria-label="Close assistant" @click="open=false">×</button></div></div>
   <div class="assistant-history"><select aria-label="Recent conversations" :value="conversation?.id||''" :disabled="busy" @change="run(()=>select(Number(($event.target as HTMLSelectElement).value)))"><option value="" disabled>Recent conversations</option><option v-for="c in history" :key="c.id" :value="c.id">{{c.title}}</option></select><button class="assistant-link" :disabled="busy" @click="run(fresh)">New chat</button></div>
   <div ref="thread" class="assistant-thread" role="log" aria-live="polite">
    <div v-for="m in conversation?.messages||[]" :key="m.id" :class="['message-row',m.role.toLowerCase()]">
     <small v-if="m.role==='AGENT'">Support team</small><div class="bubble">{{m.text}}</div>
     <div v-if="m.role==='ASSISTANT'&&m.id!==conversation?.messages[0]?.id" class="feedback">Was this helpful? <button :aria-pressed="m.feedback==='YES'" :disabled="busy" @click="feedback(m,'YES')">Yes</button><button :aria-pressed="m.feedback==='NO'" :disabled="busy" @click="feedback(m,'NO')">No</button></div>
    </div>
    <div v-if="conversation?.messages.length===1&&conversation.status==='OPEN'" class="quick-actions"><button v-for="s in suggestions" :key="s" :disabled="busy" @click="send(s)">{{s}}</button></div>
    <div v-if="conversation?.status==='ESCALATED'" class="chat-notice">Waiting for the support team. Replies will appear here automatically.</div><div v-else-if="conversation?.status==='RESOLVED'" class="chat-notice">Conversation resolved. Start a new chat if you need more help.</div>
    <p v-if="busy" class="chat-notice">Working…</p>
   </div>
   <div class="assistant-bottom"><p v-if="error" class="error" role="alert">{{error}} <button class="assistant-link" @click="run(async()=>{await list();if(conversation)await select(conversation.id);else await fresh()})">Retry / refresh</button></p>
    <form class="assistant-compose" @submit.prevent="send()"><input v-model="draft" aria-label="Chat message" placeholder="Type a message…" maxlength="1500" :disabled="busy||conversation?.status!=='OPEN'"><button :disabled="busy||!draft.trim()||conversation?.status!=='OPEN'">Send</button></form>
    <div class="assistant-footer-links"><button class="assistant-link" :disabled="busy||conversation?.status!=='OPEN'" @click="send('Talk to a person')">Talk to a person</button><button class="assistant-link" :disabled="busy||!conversation||conversation.status==='RESOLVED'" @click="status('RESOLVED')">Mark as resolved</button></div>
    <small class="assistant-disclaimer">Conversations are saved for support and quality review. General questions may be sent to AI if enabled. Avoid sensitive personal details.</small>
   </div>
  </section>
  <button class="chat-launch" @click="toggle"><span>{{open?'×':'✦'}}</span> {{open?'Close chat':'Ask Lexi'}}</button>
 </div>
</template>
