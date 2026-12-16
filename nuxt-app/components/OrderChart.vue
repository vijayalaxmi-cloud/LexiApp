<script setup lang="ts">
import {Bar} from 'vue-chartjs';import {Chart as ChartJS,BarElement,CategoryScale,LinearScale,Tooltip,Legend} from 'chart.js';ChartJS.register(BarElement,CategoryScale,LinearScale,Tooltip,Legend)
const props=defineProps<{groups:any[]}>();const data=computed(()=>({labels:props.groups.map(g=>g.status),datasets:[{label:'Orders',data:props.groups.map(g=>g._count._all),backgroundColor:'#5b55d6',borderRadius:6}]}));const options={responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}
</script><template><div class="chart"><Bar :data="data" :options="options"/></div></template>
