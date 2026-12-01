<script setup>
/* 产业链分析 05 · 技术、产品与专利链路：技术点经产品和专利连接企业；或从企业展开技术点、产品、专利、关联企业与经营指标 */
import {ref,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {useTip,toggleFullscreen} from '../../helpers/strengthTip.js'
import {arr,fmtN,clip,techPatents,companyExtra,companyValue,metricRows,compactValue,period,metricTitle,introOf,productIntros} from '../../helpers/industryChain.js'
const props=defineProps({scope:Object,techMap:Object,featuredOrder:Array,featuredProducts:Object,shortName:Function,companyOf:Function})
const emit=defineEmits(['open'])
const {tip,show,move,hide}=useTip()
const box=ref(null),patents=ref(null),extra=ref(null),econ=ref([]),hover=ref(null),tick=ref(0)
watch(()=>props.scope?.key,async(key,previous,onCleanup)=>{
 let active=true;onCleanup(()=>{active=false})
 hover.value=null;patents.value=null;extra.value=null;econ.value=[]
 const s=props.scope
 if(!s.isCompany){const all=await techPatents().catch(()=>({}));if(!active)return;patents.value=all[s.id]||{total:0,patents:[]}}
 else{const [x,v]=await Promise.all([companyExtra(s.id),companyValue(s.id)]);if(!active)return;extra.value=x||{patents:[],related:[]};const c=s.companies[0];econ.value=c?metricRows(c,v).slice(0,3):[]}
 productIntros(products.value).then(()=>tick.value++).catch(()=>{})
},{immediate:true})
const preferred=computed(()=>new Set(props.featuredOrder))
// 技术点模式：优先精选主体，每家取 1 项，最多 3 项
const products=computed(()=>{
 const s=props.scope
 if(s.isCompany){const pref=arr(props.featuredProducts?.[s.id]);const rank=p=>{const i=pref.indexOf(p.id);return i<0?pref.length:i};return s.products.slice().sort((a,b)=>rank(a)-rank(b)).slice(0,3)}
 const ranked=s.products.slice().sort((a,b)=>Number(b.companyIds.some(id=>preferred.value.has(id)))-Number(a.companyIds.some(id=>preferred.value.has(id))))
 const seen=new Set(),out=[]
 for(const p of ranked){const o=p.companyIds.find(id=>preferred.value.has(id))||p.companyIds[0];if(!seen.has(o)){out.push(p);seen.add(o)}if(out.length===3)break}
 for(const p of ranked){if(out.length===3)break;if(!out.includes(p))out.push(p)}
 return out
})
const techs=computed(()=>{
 if(!props.scope.isCompany)return []
 const groups=products.value.map(p=>[...new Set(arr(p.technologyIds))].filter(id=>props.techMap.has(id))),sel=[]
 for(let r=0;r<Math.max(0,...groups.map(g=>g.length))&&sel.length<9;r++)for(const g of groups){if(g[r]&&!sel.includes(g[r]))sel.push(g[r]);if(sel.length===9)break}
 return sel.map(id=>props.techMap.get(id))
})
const allTechCount=computed(()=>new Set(props.scope.products.flatMap(p=>arr(p.technologyIds).filter(id=>props.techMap.has(id)))).size)
const ownerOf=p=>p.companyIds.find(id=>preferred.value.has(id))||p.companyIds[0]
const G={green:'#548d7e',violet:'#9278a8',slate:'#768caa',amber:'#b58c5f'}
const model=computed(()=>{
 tick.value
 const s=props.scope,nodes=[],edges=[],heads=[]
 const node=n=>{nodes.push(n);return n}
 const edge=(a,b,x1,y1,x2,y2,color,dashed=false)=>edges.push({a,b,d:`M${x1},${y1} C${(x1+x2)/2},${y1} ${(x1+x2)/2},${y2} ${x2},${y2}`,color,dashed})
 if(!s.isCompany){
  const t=props.techMap.get(s.id)
  node({key:'focus',x:45,y:350,w:275,h:95,title:t?.name||s.title,sub:t?.level1||'',main:true,open:{kind:'tech',id:s.id},tip:['专业技术点',t?.name,t?.definition]})
  heads.push({x:430,y:65,t:'产品路径',n:`展示 ${products.value.length} / ${fmtN(s.products.length)} 项相关产品 · 点击技术节点查看目录`},{x:945,y:65,t:'相关企业',n:'由产品所属主体和专利归集关系分别连接'},{x:430,y:445,t:'专利路径',n:`展示 ${Math.min(3,arr(patents.value?.patents).length)} 件标注样例 · 匹配总量 ${fmtN(patents.value?.total||0)} 件`})
  products.value.forEach((p,i)=>{
   const y=116+i*94,k='p'+i
   node({key:k,x:430,y,w:340,h:72,title:p.name,sub:'产品—技术映射',color:G.green,open:{kind:'product',id:p.id},tip:['产品与服务',p.name,introOf(p.id)||'']})
   edge('focus',k,320,397,430,y+36,'#90b7a8')
   const o=ownerOf(p);if(o){node({key:'pc'+i,x:945,y,w:320,h:72,title:props.shortName(o),sub:props.companyOf(o)?.category||'关联主体',color:G.slate,open:{kind:'company',id:o},tip:['产品关联主体',props.shortName(o),'']});edge(k,'pc'+i,770,y+36,945,y+36,'#90b7a8')}
  })
  arr(patents.value?.patents).slice(0,3).forEach((p,i)=>{
   const y=496+i*94,k='t'+i
   node({key:k,x:430,y,w:340,h:72,title:p.title,sub:p.matchTypeName||p.matchType||'技术标签',color:G.violet,open:{kind:'patent',patent:p},tip:['专利标签样例',p.title,p.evidence||p.abstract||'']})
   edge('focus',k,320,397,430,y+36,'#af9bbb',p.matchType==='nearest')
   if(p.companyId){node({key:'tc'+i,x:945,y,w:320,h:72,title:props.shortName(p.companyId),sub:'专利归集主体',color:G.slate,open:{kind:'company',id:p.companyId},tip:['专利归集主体',props.shortName(p.companyId),p.applicants||'']});edge(k,'tc'+i,770,y+36,945,y+36,'#af9bbb')}
  })
  return {nodes,edges,heads,h:820}
 }
 const c=s.companies[0]
 node({key:'focus',x:40,y:270,w:290,h:94,title:props.shortName(s.id),sub:c?.category||'',main:true,open:{kind:'company',id:s.id},tip:['分析主体',c?.name||s.title,'技术关联由该主体产品的技术映射汇总。']})
 heads.push({x:40,y:65,t:'分析企业',n:'从该主体产品的真实技术映射展开'},{x:440,y:65,t:'具体技术点',n:`展示 ${techs.value.length} / ${fmtN(allTechCount.value)} 项`},{x:945,y:65,t:'产品与服务',n:`展示 ${products.value.length} / ${fmtN(s.products.length)} 项`})
 techs.value.forEach((t,i)=>{
  const y=techs.value.length>1?Math.round(103+i*384/(techs.value.length-1)):295,k='ct'+t.id
  node({key:k,x:440,y,w:320,h:44,title:t.name,color:G.violet,open:{kind:'tech',id:t.id},tip:[t.level1,t.name,t.definition]})
  edge('focus',k,330,317,440,y+22,'#b3a0bf')
  products.value.forEach((p,j)=>{if(arr(p.technologyIds).includes(t.id))edge(k,'cp'+j,760,y+22,945,160+j*166,'#97b6a8')})
 })
 products.value.forEach((p,j)=>{
  const y=124+j*166,mapped=arr(p.technologyIds).filter(id=>props.techMap.has(id)).length
  node({key:'cp'+j,x:945,y,w:335,h:72,title:p.name,sub:`${mapped} 项技术映射`,color:G.green,open:{kind:'product',id:p.id},tip:['产品与服务',p.name,introOf(p.id)||'']})
  edges.push({a:'focus',b:'cp'+j,d:`M330,317 H365 V${552+j*8} H${1290+j*7} V${y+36} H1280`,color:'#9bbdaf'})
 })
 const ex=extra.value||{patents:[],related:[]}
 heads.push({x:40,y:624,t:'相关企业',n:`展示 ${Math.min(3,arr(ex.related).length)} / ${fmtN(ex.relatedTotal||0)} 条已归档关系`},{x:480,y:624,t:'相关专利',n:`${fmtN(c?.labeledPatents||0)} 件已挂钩技术`},{x:920,y:624,t:'经济指标',n:'按指标、观察期和披露范围分别展示'})
 const lower=(key,x,i,col)=>edges.push({a:'focus',b:key,d:`M185,364 V${580+col*5+i*2} H${x-16} V${698+i*80} H${x}`,color:'#b1bbc9'})
 arr(ex.related).slice(0,3).forEach((r,i)=>{const k='cr'+i;node({key:k,x:40,y:666+i*80,w:350,h:64,title:r.name,sub:r.relation||'',color:G.slate,open:r.companyId?{kind:'company',id:r.companyId}:null,tip:['相关企业',r.name,r.relation||'']});lower(k,40,i,0)})
 arr(ex.patents).slice(0,3).forEach((p,i)=>{const k='ck'+i;node({key:k,x:480,y:666+i*80,w:350,h:64,title:p.title,sub:p.applicationNumber||'查看专利资料',color:G.violet,open:{kind:'patent',patent:p},tip:['专利',p.title,p.abstract||'']});lower(k,480,i,1)})
 econ.value.forEach((r,i)=>{const k='ce'+i;node({key:k,x:920,y:666+i*80,w:350,h:64,title:metricTitle(r),sub:`${compactValue(r)} · ${period(r)}`,color:G.amber,open:{kind:'metric',row:r},tip:['经济指标',metricTitle(r),`${compactValue(r)} · ${period(r)}`]});lower(k,920,i,2)})
 return {nodes,edges,heads,h:940}
})
const viewport=ref(null),graph=ref(null),viewportSize=ref({width:1100,height:680}),zoom=ref(1),pan=ref({x:0,y:0}),dragging=ref(false)
// 固定视窗内独立缩放和平移，默认大小也可拖动。
const baseWidth=computed(()=>Math.max(1,Math.min(viewportSize.value.width,viewportSize.value.height*1360/model.value.h)))
const graphOffset=computed(()=>({x:(viewportSize.value.width-baseWidth.value*zoom.value)/2+pan.value.x,y:(viewportSize.value.height-baseWidth.value*zoom.value*model.value.h/1360)/2+pan.value.y}))
let observer,drag=null,suppressClick=false
function zoomTo(z,point){
 const e=viewport.value;if(!e)return;leave()
 const next=Math.max(.3,Math.min(3,z)),ratio=next/zoom.value,x=point?.x??e.clientWidth/2,y=point?.y??e.clientHeight/2
 const left=x-(x-graphOffset.value.x)*ratio,top=y-(y-graphOffset.value.y)*ratio
 zoom.value=next;pan.value={x:left-(e.clientWidth-baseWidth.value*next)/2,y:top-(e.clientHeight-baseWidth.value*next*model.value.h/1360)/2}
}
function fitCanvas(){leave();zoom.value=1;pan.value={x:0,y:0}}
function wheel(e){e.preventDefault();const b=viewport.value.getBoundingClientRect();zoomTo(zoom.value*Math.exp(-e.deltaY*.002),{x:e.clientX-b.left,y:e.clientY-b.top})}
function panStart(e){if(e.button!==0||!e.isPrimary)return;suppressClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX:pan.value.x,panY:pan.value.y}}
function panMove(e){if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragging.value&&Math.hypot(dx,dy)<5)return;if(!dragging.value){dragging.value=true;leave();viewport.value.setPointerCapture(e.pointerId)}pan.value={x:drag.panX+dx,y:drag.panY+dy};e.preventDefault()}

function panEnd(e){if(!drag||drag.id!==e.pointerId)return;suppressClick=dragging.value;drag=null;dragging.value=false;if(viewport.value.hasPointerCapture(e.pointerId))viewport.value.releasePointerCapture(e.pointerId)}
function canvasClick(e){if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}}
function canvasKey(e){if(e.target!==viewport.value)return;if(['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')fitCanvas();else zoomTo(zoom.value*(e.key==='-'?1/1.2:1.2))}}
async function exportGraph(){leave();await nextTick();const original=graph.value,copy=original.cloneNode(true),a=[original,...original.querySelectorAll('*')],b=[copy,...copy.querySelectorAll('*')];a.forEach((e,i)=>{const css=getComputedStyle(e);b[i].setAttribute('style',['fill','stroke','stroke-width','stroke-opacity','stroke-dasharray','opacity','font-family','font-size','font-weight','text-anchor'].map(k=>k+':'+css.getPropertyValue(k)).join(';'))});copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width','1360');copy.setAttribute('height',String(model.value.h));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=props.scope.title+'—技术产品专利链路.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
watch(()=>props.scope.key,fitCanvas)
onMounted(()=>{observer=new ResizeObserver(()=>{viewportSize.value={width:viewport.value.clientWidth,height:viewport.value.clientHeight}});observer.observe(viewport.value);viewport.value.addEventListener('wheel',wheel,{passive:false})})
onBeforeUnmount(()=>{observer?.disconnect();viewport.value?.removeEventListener('wheel',wheel)})
const linked=computed(()=>{const k=hover.value;if(!k)return null;const set=new Set([k]);model.value.edges.forEach(e=>{if(e.a===k||e.b===k){set.add(e.a);set.add(e.b)}});return set})
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function enter(e,n){if(dragging.value)return;hover.value=n.key;const [k,t,b]=n.tip||[];show(e,`<span class="ic-tip-k">${esc(k)}</span><b class="ic-tip-t">${esc(t)}</b>${b?`<p>${esc(clip(b,140))}</p>`:''}`)}
function leave(){hover.value=null;hide()}
</script>
<template>
 <section class="rs-page ic-sec ic-chain-section">
  <header class="rs-head"><span class="rs-no">05</span><h3>技术、产品与专利链路</h3></header>
  <p class="rs-lead soft"><template v-if="!scope.isCompany">{{scope.title}}分别经产品与专利连接到企业，形成从技术到产业主体的两条路径。</template><template v-else>{{shortName(scope.id)}}从产品的技术映射展开，连接技术点、产品与服务，并延伸到关联企业、相关专利和经济指标。</template></p>
  <div ref="box" class="ic-board">
   <div class="ic-tools"><span class="ic-tools-t">链条分析 · {{scope.title}}</span></div>
   <div ref="viewport" class="ic-chain-canvas" :class="{dragging}" tabindex="0" aria-label="技术产品专利链路画布" @pointerdown="panStart" @pointermove="panMove" @pointerup="panEnd" @pointercancel="panEnd" @lostpointercapture="panEnd" @click.capture="canvasClick" @scroll="leave" @mouseleave="leave" @keydown="canvasKey">
    <div class="ic-chain-stage"><svg ref="graph" class="ic-graph ic-chain" :style="{width:baseWidth*zoom+'px',transform:`translate(${graphOffset.x}px,${graphOffset.y}px)`}" :class="{focus:!!linked}" :viewBox="`0 0 1360 ${model.h}`" role="img" :aria-label="`${scope.title}的技术、产品与专利链路`" @mouseleave="leave">
    <g v-for="h in model.heads" :key="h.t" class="ic-chead"><text :x="h.x" :y="h.y" class="t">{{h.t}}</text><text :x="h.x" :y="h.y+22" class="n">{{h.n}}</text></g>
    <g class="ic-edges"><path v-for="(e,i) in model.edges" :key="i" :d="e.d" :stroke="e.color" :class="{on:linked&&linked.has(e.a)&&linked.has(e.b),soft:e.soft}" :stroke-dasharray="e.dashed||e.soft?'4 4':null"/></g>
    <g v-for="n in model.nodes" :key="n.key" class="ic-node" :class="{main:n.main,dim:linked&&!linked.has(n.key),link:!!n.open}" :style="{'--c':n.color||'#a21535'}" :role="n.open?'button':null" :tabindex="n.open?0:null" :aria-label="n.title" @mouseenter="enter($event,n)" @mousemove="move" @mouseleave="leave" @click="n.open&&emit('open',n.open)" @keydown.enter="n.open&&emit('open',n.open)">
     <rect :x="n.x" :y="n.y" :width="n.w" :height="n.h" rx="12"/>
     <text :x="n.x+n.w/2" :y="n.sub?n.y+30:n.y+n.h/2+5" text-anchor="middle" :font-size="n.main?16:13" font-weight="650">{{clip(n.title,n.main?15:23)}}</text>
     <text v-if="n.sub" :x="n.x+n.w/2" :y="n.y+53" text-anchor="middle" font-size="10" class="sub">{{clip(n.sub,40)}}</text>
    </g>
    <text v-if="!products.length" x="330" y="80" font-size="14" fill="#8a8286">该技术点下没有已采纳产品</text>
   </svg></div></div>
   <div class="ic-chain-bottom">
    <div class="ic-chain-controls" role="group" aria-label="链路图控件">
     <button aria-label="放大链路图" title="放大" @click="zoomTo(zoom*1.2)"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg></button>
     <button aria-label="缩小链路图" title="缩小" @click="zoomTo(zoom/1.2)"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button>
     <button aria-label="适合窗口" title="适合窗口" @click="fitCanvas"><svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg></button>
     <i></i><button aria-label="切换专注模式" title="专注模式" @click="toggleFullscreen(box)"><svg viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/></svg></button>
     <button aria-label="导出链路图" title="导出SVG" @click="exportGraph"><svg viewBox="0 0 24 24"><path d="M12 3v12m-4-4 4 4 4-4M5 16v5h14v-5"/></svg></button>
    </div>
    <div class="ic-legend"><span><i></i>已有来源支持的关联</span><span><i class="dash"></i>关联主体／案例资料</span></div>
    <span class="ic-chain-note">点击节点探索技术、产品、专利与企业资料。</span>
   </div>
  </div>
  <Teleport :to="box||'body'"><div v-if="tip.show" class="rs-tip ic-tip" :style="{left:tip.x+'px',top:tip.y+'px'}" v-html="tip.html"></div></Teleport>
 </section>
</template>
