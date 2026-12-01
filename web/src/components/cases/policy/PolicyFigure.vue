<script setup>
import {computed,onMounted,ref} from 'vue'
import PolicyChart from './PolicyChart.vue'
import {loadPolicyCharts,panelsFor} from './policy-chart-options.js'
const props=defineProps({src:String,title:String,caption:String})
const data=ref(null),failed=ref(false)
const name=computed(()=>props.src.split('/').pop().replace('.svg',''))
const available=new Set(['policy-evolution','diffusion-patents','chain-trends','baseline-robustness','chain-effects'])
const panels=computed(()=>panelsFor(name.value,data.value))
async function load(){failed.value=false;try{data.value=await loadPolicyCharts()}catch{failed.value=true}}
onMounted(()=>{if(available.has(name.value))load()})
</script>
<template><figure class="pf" :data-chart="name">
 <header><b>{{title}}</b></header>
 <template v-if="available.has(name)">
  <section v-for="(panel,i) in panels" :key="i" class="pf-panel">
   <h6 v-if="panel.title">{{panel.title}}</h6>
   <PolicyChart :option="panel.option" :height="panel.height||250" :label="`${title} ${panel.title}`"/>
  </section>
  <button v-if="failed" class="button secondary" @click="load">重新加载图表</button>
 </template>
 <img v-else class="pf-original" :src="src" :alt="title" loading="lazy">
 <figcaption v-if="caption">{{caption}}</figcaption>
</figure></template>
<style scoped>
.pf{margin:0;min-width:0;display:flex;flex-direction:column;padding:16px 18px;border:1px solid #ece5e1;border-radius:6px;background:#fff}
.pf header{margin-bottom:12px}.pf header b{font-size:15px;font-weight:700;color:#232930}
.pf-panel+ .pf-panel{padding-top:14px;border-top:1px solid #f2ecea}
.pf-panel h6{margin:0 0 5px;font-size:12.5px;font-weight:600;color:#6a6468}
.pf-original{display:block;width:100%;height:auto}
.pf figcaption{margin-top:10px;padding-top:10px;border-top:1px solid #f2ecea;font-size:12.5px;line-height:1.7;color:#8a8286}
@media(max-width:760px){.pf{padding:14px 10px}}
</style>
