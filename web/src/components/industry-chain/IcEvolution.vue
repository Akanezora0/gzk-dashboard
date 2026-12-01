<script setup>
import {computed,ref,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {arr} from '../../helpers/industryChain.js'
import {safeUrl} from '../../shared'
import IndustryControlIcon from '../industry/IndustryControlIcon.vue'
const props=defineProps({evolution:Object,techMap:Object})
const emit=defineEmits(['open'])
const tones=['#a04d75','#7c72a5','#578f8b','#b88761','#687fa5','#a7779d','#71937b','#ac8459']
const series=computed(()=>arr(props.evolution?.series))
const color=s=>tones[series.value.indexOf(s)%tones.length]
const yearOf=v=>{const m=String(v.releaseDate||'').match(/^(\d{4})/);return m?Number(m[1]):null}
const dateOf=v=>{const d=String(v.releaseDate||'').match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);if(!d)return '';if(v.datePrecision==='year'||!d[2])return d[1];if(v.datePrecision==='month'||!d[3])return `${d[1]}.${d[2]}`;return `${d[1]}.${d[2]}.${d[3]}`}
const model=computed(()=>{
 const groups=new Map()
 series.value.forEach(s=>arr(s.companyIds).forEach(cid=>{if(!groups.has(cid))groups.set(cid,{cid,series:[],items:[]});const g=groups.get(cid);g.series.push(s);arr(s.versions).forEach(v=>g.items.push({s,v}))}))
 const rows=[...groups.values()],years=rows.flatMap(r=>r.items.map(x=>yearOf(x.v)).filter(Boolean)),start=Math.min(2022,...years),end=Math.max(2026,...years)
 const cols=Array.from({length:end-start+1},(_,i)=>start+i)
 if(rows.some(r=>r.items.some(x=>!yearOf(x.v))))cols.push(null)
 rows.forEach(r=>{r.cells=cols.map(y=>r.items.filter(x=>yearOf(x.v)===y).sort((a,b)=>String(a.v.releaseDate||'').localeCompare(String(b.v.releaseDate||''))))})
 const slots=cols.map((_,i)=>Math.max(1,...rows.map(r=>r.cells[i].length))),widths=slots.map(n=>n*116+(n-1)*4+12)
 return {rows,cols,versions:rows.reduce((n,r)=>n+r.items.length,0),minWidth:132+widths.reduce((a,b)=>a+b,0),template:['132px',...widths.map((w,i)=>`minmax(${w}px,${slots[i]}fr)`)].join(' ')}
})
const name=cid=>props.evolution?.names?.[cid]||cid
const preview=ref(null),panel=ref(null),pos=ref({left:'12px',top:'12px'}),currentId=ref(''),baselineId=ref(''),allMethods=ref(false),allPatents=ref(false)
let closeTimer=0,anchor=null
const current=computed(()=>preview.value?.s.versions.find(v=>v.id===currentId.value))
const baseline=computed(()=>preview.value?.s.versions.find(v=>v.id===baselineId.value))
const changes=computed(()=>arr(preview.value?.s.transitions).find(t=>t.from===baselineId.value&&t.to===currentId.value)?.changes||[])
const methods=computed(()=>arr(current.value?.technologies))
const patents=computed(()=>{
 const ids=new Set(methods.value.map(t=>t.technologyId)),seen=new Set()
 return arr(preview.value?.s.patentLinks).filter(p=>arr(preview.value.s.companyIds).includes(p.companyId)&&arr(p.technologyIds).some(id=>ids.has(id))).filter(p=>{const k=p.patentKey||p.applicationNumber||p.publicationNumber;if(!k||seen.has(k))return false;seen.add(k);return true})
})
const sources=ids=>arr(ids).map(id=>props.evolution?.sources?.[id]).filter(Boolean)
function keep(){clearTimeout(closeTimer)}
function close(){keep();preview.value=null;anchor=null}
function scheduleClose(){keep();closeTimer=setTimeout(close,280)}
function position(){
 if(!panel.value||!anchor)return
 const a=anchor.getBoundingClientRect(),margin=12,width=Math.min(660,window.innerWidth-margin*2)
 const below=window.innerHeight-a.bottom-margin-8,above=a.top-margin-8,useBelow=below>=above
 const maxHeight=Math.min(window.innerHeight*.78,window.innerHeight-margin*2,Math.max(220,useBelow?below:above))
 panel.value.style.width=width+'px';panel.value.style.maxHeight=maxHeight+'px'
 const height=panel.value.getBoundingClientRect().height
 pos.value={width:width+'px',maxHeight:maxHeight+'px',left:Math.max(margin,Math.min(a.left,window.innerWidth-width-margin))+'px',top:Math.max(margin,Math.min(useBelow?a.bottom+8:a.top-height-8,window.innerHeight-height-margin))+'px'}
}
function openPreview(e,x){
 keep();anchor=e.currentTarget
 if(preview.value?.s.id!==x.s.id||currentId.value!==x.v.id){preview.value=x;currentId.value=x.v.id;const i=x.s.versions.findIndex(v=>v.id===x.v.id);baselineId.value=i>0?x.s.versions[i-1].id:'';allMethods.value=false;allPatents.value=false}
 nextTick(position)
}
function changeCurrent(){if(currentId.value===baselineId.value)baselineId.value='';allMethods.value=false;allPatents.value=false}
function openDetail(o){close();emit('open',o)}
function onKey(e){if(e.key==='Escape')close()}
onMounted(()=>{window.addEventListener('keydown',onKey);window.addEventListener('resize',position)})
onBeforeUnmount(()=>{keep();window.removeEventListener('keydown',onKey);window.removeEventListener('resize',position)})
</script>
<template>
 <section class="rs-page ic-sec ic-evolution">
  <header class="rs-head"><span class="rs-no">02</span><h3>产品代际演进</h3></header>
  <p class="rs-lead soft">按企业展开产品时间轴；同色表示同系列，悬停查看版本能力、技术点与专利。</p>
  <div class="ic-tl-scroll" tabindex="0" aria-label="企业产品年份时间轴，可横向滚动"><div class="ic-tl" :style="{'--axis-columns':model.template,'--axis-min-width':model.minWidth+'px'}">
   <div class="ic-tl-head"><span>企业 / 产品</span><span v-for="y in model.cols" :key="y||'undated'">{{y?y+' 年':'日期未列'}}</span></div>
   <div v-for="r in model.rows" :key="r.cid" class="ic-tl-row">
    <button class="ic-tl-co" @click="openDetail({kind:'company',id:r.cid})"><b>{{name(r.cid)}}</b><small>{{r.series.length}} 个系列 · {{r.items.length}} 个版本</small></button>
    <div v-for="(cell,i) in r.cells" :key="i" class="ic-tl-cell">
     <button v-for="x in cell" :key="x.v.id" class="ic-chip" :class="{active:preview?.s.id===x.s.id&&currentId===x.v.id}" :style="{'--c':color(x.s)}" aria-haspopup="dialog" :aria-expanded="preview?.s.id===x.s.id&&currentId===x.v.id" aria-controls="ic-version-preview" @mouseenter="openPreview($event,x)" @mouseleave="scheduleClose" @focus="openPreview($event,x)" @blur="scheduleClose" @click="openPreview($event,x)"><b>{{x.v.label}}</b><small>{{dateOf(x.v)}}</small></button>
    </div>
   </div>
  </div></div>
  <Teleport to="body">
   <section v-if="preview&&current" id="ic-version-preview" ref="panel" class="ic-version-preview" role="dialog" aria-label="产品版本演进详解" :style="pos" @mouseenter="keep" @mouseleave="scheduleClose" @focusin="keep" @focusout="scheduleClose">
    <header class="ic-preview-heading"><div><span>{{name(preview.s.companyIds?.[0])}} · {{preview.s.name}}</span><h4>{{current.label}}</h4></div><button aria-label="关闭版本详解" @click="close"><IndustryControlIcon name="close"/></button></header>
    <div class="ic-preview-body">
     <article class="ic-preview-section">
      <h4>{{baseline?'版本能力与变化':'本版产品能力'}}</h4>
      <div class="ic-compare-controls"><label><span>对照版本</span><select v-model="baselineId" aria-label="对照版本"><option value="">仅查看本版</option><option v-for="v in preview.s.versions.filter(v=>v.id!==currentId)" :key="v.id" :value="v.id">{{v.label}}</option></select></label><label><span>查看版本</span><select v-model="currentId" aria-label="查看版本" @change="changeCurrent"><option v-for="v in preview.s.versions" :key="v.id" :value="v.id">{{v.label}}</option></select></label></div>
      <div v-if="changes.length" class="ic-changes"><b>本次变化</b><ul><li v-for="(c,i) in changes" :key="i">{{c.text}}</li></ul></div>
      <div class="ic-compare-grid" :class="{single:!baseline}"><section v-for="v in [baseline,current].filter(Boolean)" :key="v.id" :class="{current:v.id===currentId}"><h5>{{v.label}}</h5><small>{{dateOf(v)}}</small><ul><li v-for="(c,i) in arr(v.capabilities)" :key="i">{{c.text}}</li></ul><div class="ic-preview-sources"><a v-for="(s,i) in sources(v.sourceIds)" :key="i" :href="safeUrl(s.url)" target="_blank" rel="noopener">{{s.title}} ↗</a></div></section></div>
     </article>
     <article class="ic-preview-section"><h4>技术点与相关专利</h4><section v-for="(t,i) in (allMethods?methods:methods.slice(0,4))" :key="i" class="ic-preview-method"><button @click="openDetail({kind:'tech',id:t.technologyId})">{{techMap?.get(t.technologyId)?.name||t.name}} ↗</button><p>{{t.mechanism||t.evidence||techMap?.get(t.technologyId)?.definition}}</p><div class="ic-preview-sources"><a v-for="(s,j) in sources(t.sourceIds)" :key="j" :href="safeUrl(s.url)" target="_blank" rel="noopener">{{s.title}} ↗</a></div></section><button v-if="methods.length>4" class="ic-preview-more" @click="allMethods=!allMethods">{{allMethods?'收起部分技术':'展开全部 '+methods.length+' 项技术'}}</button></article>
     <article v-if="patents.length" class="ic-preview-section"><h4>相关专利 <small>技术主题关联</small></h4><div class="ic-preview-patents"><button v-for="p in (allPatents?patents:patents.slice(0,3))" :key="p.patentKey||p.applicationNumber" @click="openDetail({kind:'patent',patent:p})"><b>{{p.title}} ↗</b><small>申请号 {{p.applicationNumber}}</small><small>申请时间 {{p.applicationDate}}</small></button></div><button v-if="patents.length>3" class="ic-preview-more" @click="allPatents=!allPatents">{{allPatents?'收起部分专利':'展开全部 '+patents.length+' 件专利'}}</button></article>
    </div>
   </section>
  </Teleport>
 </section>
</template>
