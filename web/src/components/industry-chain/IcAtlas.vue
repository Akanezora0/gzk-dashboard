<script setup>
/* 产业链分析 01 · 证据全景：开头六环节规模，下接六列证据图（科学基金 → 企业与机构 → 技术大类 → 产品与服务 → 相关专利 → 经济指标） */
import {ref,computed,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {useTip,textWidth,toggleFullscreen} from '../../helpers/strengthTip.js'
import {companyColors,categoryColors,headline,compactValue,period,metricTitle,fmtN} from '../../helpers/industryChain.js'
const props=defineProps({atlas:Object,fundAi:Number})
const emit=defineEmits(['open'])
const {tip,show,move,hide}=useTip()
const A=computed(()=>props.atlas)

/* ---------- 开头：六环节规模 ---------- */
const wan=n=>n>=1e4?(n/1e4).toFixed(1).replace(/\.0$/,'')+' 万':fmtN(n)
const flow=computed(()=>{const c=A.value.counts;return [
 {k:'fund',n:'基金项目',v:props.fundAi?fmtN(props.fundAi):'—',u:'项人工智能基金',hub:true,tone:'#a21535'},
 {k:'co',n:'企业与机构',v:fmtN(c.companies),u:`精选 ${A.value.featured.length} 家展示`,tone:companyColors[0]},
 {k:'cat',n:'技术大类',v:'7 类',u:'80 个技术点',tone:companyColors[1]},
 {k:'prod',n:'产品与服务',v:fmtN(c.products),u:'项已采纳产品',tone:companyColors[2]},
 {k:'pat',n:'相关专利',v:wan(c.labeledPatents),u:'件已挂钩技术',tone:companyColors[3]},
 {k:'eco',n:'经济指标',v:wan(c.annualValues),u:'条年度指标',tone:companyColors[4]}]})
const FX=[110,338,566,794,1022,1250],FY=118
const flowLinks=computed(()=>flow.value.slice(1).map((b,i)=>{const a=flow.value[i],x0=FX[i]+(a.hub?66:58)+6,x1=FX[i+1]-64,xe=x1-14;return {id:a.k+b.k,x0,x1,xe,ca:a.tone,cb:b.tone}}))

/* ---------- 证据图 ---------- */
const board=ref(null)
const filters=ref({category:'all',tech:'all',scope:'all'})
const groups=computed(()=>A.value.categories.map(c=>({name:c.name,techs:A.value.technologies.filter(t=>t.level1===c.name)})))
const inScope=(c,s)=>s==='all'||(s==='enterprise'?c.entityScope==='enterprise':c.entityScope!=='enterprise')
const usesFilter=ids=>(filters.value.tech==='all'||ids.includes(filters.value.tech))&&(filters.value.category==='all'||ids.some(id=>A.value.techMap.get(id)?.level1===filters.value.category))
function featureProducts(f,i){
 const list=f.products.map(id=>A.value.products[id]).filter(Boolean)
 return list.filter(p=>usesFilter(p.technologyIds||[])).slice(0,i<3?3:2)
}
const W=1560,TOP=74,RH=88
const X={fund:[18,198],co:[244,434],cat:[494,750],prod:[810,1070],pat:[1110,1282],eco:[1322,1542]}
const rows=computed(()=>{
 const out=[]
 A.value.featured.forEach((f,i)=>{
  const c=A.value.companies[f.companyId];if(!c||!inScope(c,filters.value.scope)||!usesFilter(c.technologyIds||[]))return
  out.push({f,c,i,color:companyColors[i%companyColors.length],products:featureProducts(f,i),eco:headline(c,A.value.economics[c.id]),fund:A.value.funding.find(x=>x.companyId===c.id)})
 })
 return out.map((r,k)=>({...r,k,y:TOP+k*RH,cy:TOP+k*RH+RH/2}))
})
const H=computed(()=>TOP+Math.max(7,rows.value.length)*RH+42)
const catCY=i=>TOP+i*RH+RH/2
const fundCY=computed(()=>TOP+7*RH/2)
function prodBoxes(r){const n=r.products.length,h=n>2?25:n===2?38:40,gap=4,total=n*h+(n-1)*gap;return r.products.map((p,j)=>({p,y:r.cy-total/2+j*(h+gap),h}))}
const catOf=id=>A.value.catIndex.get(A.value.techMap.get(id)?.level1)
const elbow=(x0,y0,x1,y1,m=(x0+x1)/2)=>`M${x0},${y0} H${m} V${y1} H${x1}`
const model=computed(()=>{
 const edges=[],brackets=[]
 rows.value.forEach(r=>{
  const o=r.c.id,boxes=prodBoxes(r)
  if(r.fund)edges.push({id:'f'+o,owner:o,d:elbow(X.fund[1],fundCY.value,X.co[0],r.cy,214+r.i*4),color:r.color,dashed:!r.fund.projectNumbers?.length,trunk:true})
  const cats=new Map()
  boxes.forEach(({p,y,h})=>(p.technologyIds||[]).forEach(t=>{
   const i=catOf(t);if(i==null)return
   if(!cats.has(i))cats.set(i,new Set());cats.get(i).add(p.id)
  }))
  cats.forEach((pids,i)=>{
   edges.push({id:`cc${o}${i}`,owner:o,cat:i,d:elbow(X.co[1],r.cy,X.cat[0],catCY(i),456+r.i*2),color:r.color})
   boxes.filter(b=>pids.has(b.p.id)).forEach(b=>edges.push({id:`cp${o}${i}${b.p.id}`,owner:o,cat:i,products:[b.p.id],d:elbow(X.cat[1],catCY(i),X.prod[0],b.y+b.h/2,770+r.i*2),color:r.color}))
  })
  const companyPath=endX=>`M${X.co[1]},${r.cy} H452 V${TOP+7*RH+12+r.i*2} H${endX-18} V${r.cy} H${endX}`
  edges.push({id:'pp'+o,owner:o,d:companyPath(X.pat[0]),color:r.color,soft:true})
  if(r.eco)edges.push({id:'pe'+o,owner:o,d:companyPath(X.eco[0]),color:r.color,soft:true,dashed:r.eco.entityRelation==='related_entity'})
 })
 return {edges,brackets}
})

/* 悬停：企业、产品、技术大类（展开技术点）、技术点 */
const hover=ref(null),expanded=ref(null),selected=ref(null)
const activeHover=computed(()=>selected.value?{type:'company',owner:selected.value}:hover.value)
function selectCompany(r){if(selected.value===r.c.id)emit('open',{kind:'company',id:r.c.id});else selected.value=r.c.id}
let closeTimer=0
const panel=computed(()=>{
 const i=expanded.value;if(i==null)return null
 const g=groups.value[i],step=30,h=58+g.techs.length*step,y=Math.max(TOP-6,Math.min(catCY(i)-30,H.value-h-4))
 const used=new Map()
 rows.value.forEach(r=>prodBoxes(r).forEach(({p,y:py,h:ph})=>(p.technologyIds||[]).forEach(t=>{if(catOf(t)!==i)return;if(!used.has(t))used.set(t,[]);used.get(t).push({r,py:py+ph/2,p})})))
 const leaves=g.techs.map((t,j)=>({t,y:y+48+j*step,links:used.get(t.id)||[]}))
 return {i,g,y,h,leaves}
})
const linked=computed(()=>{
 const h=activeHover.value;if(!h)return null
 const nodes=new Set(),edges=new Set()
 const addOwner=o=>{model.value.edges.forEach(e=>{if(e.owner===o){edges.add(e.id);if(e.cat!=null)nodes.add('cat'+e.cat);(e.products||[]).forEach(id=>nodes.add('p'+id))}});model.value.brackets.forEach(b=>{if(b.owner===o)edges.add(b.id)});rows.value.find(r=>r.c.id===o)?.products.forEach(p=>nodes.add('p'+p.id));nodes.add('co'+o);nodes.add('pat'+o);nodes.add('eco'+o);nodes.add('fund')}
 if(h.type==='company'||h.type==='product'||h.type==='pat'||h.type==='eco')addOwner(h.owner)
 if(h.type==='cat'){nodes.add('cat'+h.i);model.value.edges.forEach(e=>{if(e.cat===h.i){edges.add(e.id);edges.add('b'+e.owner);nodes.add('co'+e.owner);(e.products||[]).forEach(id=>nodes.add('p'+id))}})}
 if(h.type==='leaf'){nodes.add('cat'+h.cat);nodes.add('leaf'+h.id);rows.value.forEach(r=>{const ps=r.products.filter(p=>p.technologyIds?.includes(h.id));if(!ps.length)return;nodes.add('co'+r.c.id);edges.add('b'+r.c.id);ps.forEach(p=>nodes.add('p'+p.id));edges.add(`cc${r.c.id}${h.cat}`);ps.forEach(p=>edges.add(`cp${r.c.id}${h.cat}${p.id}`))})}
 if(h.type==='fund'){nodes.add('fund');model.value.edges.forEach(e=>{if(e.id.startsWith('f')){edges.add(e.id);nodes.add('co'+e.owner)}})}
 return {nodes,edges}
})
const dim=key=>linked.value&&!linked.value.nodes.has(key)
const edgeOn=id=>linked.value?.edges.has(id)
const fundLabel=computed(()=>{
 const h=activeHover.value;if(!h||!['company','product','pat','eco'].includes(h.type))return null
 const r=rows.value.find(x=>x.c.id===h.owner),nums=r?.fund?.projectNumbers||[];if(!nums.length)return null
 const lh=34+nums.length*21,above=r.cy<fundCY.value,y=above?fundCY.value-36-lh-10:fundCY.value+36+10
 return {nums,y,h:lh,color:r.color}
})
function enter(e,h,html){if(dragging.value)return;if(h.type==='leaf')keepCategory();else leaveCat();hover.value=h;show(e,html)}
function leave(){hover.value=null;hide()}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const card=(kind,title,body,foot,sources=[])=>`<span class="ic-tip-k">${esc(kind)}</span><b class="ic-tip-t">${esc(title)}</b>${body?`<p>${esc(body)}</p>`:''}${foot?`<span class="ic-tip-f">${foot}</span>`:''}${sources[0]?`<span class="ic-tip-source">来源：${esc(sources[0].title||sources[0].sourceTitle||sources[0].url||'项目归档证据')}</span>`:''}`
const companyTip=(e,r)=>enter(e,{type:'company',owner:r.c.id},card(r.c.entityScope==='enterprise'?'企业':'科研机构',r.f.shortName||r.c.name,r.f.description||r.c.businessSummary,`${fmtN(r.c.coverage.products)} 项产品 · ${fmtN(r.c.coverage.labeledPatents)} 件技术挂钩专利${r.fund?.projectNumbers?.length?` · ${r.fund.projectNumbers.length} 个基金编号`:''}`,r.f.sources))
const productTip=(e,r,p)=>enter(e,{type:'product',owner:r.c.id},card('产品与服务 · '+(r.f.shortName||r.c.name),p.name,p.intro,(p.technologyIds||[]).slice(0,3).map(id=>A.value.techMap.get(id)?.name).filter(Boolean).join(' · '),p.sources))
const catTip=i=>{if(dragging.value)return;keepCategory();expanded.value=i;hover.value={type:'cat',i};hide()}
const leafTip=(e,t,i)=>enter(e,{type:'leaf',id:t.id,cat:i},card(t.level1+' · '+t.level2,t.name,t.definition,`${fmtN(t.products)} 项产品 · ${fmtN(t.patents)} 件专利`))
const patTip=(e,r)=>enter(e,{type:'pat',owner:r.c.id},card('相关专利',`${fmtN(r.c.coverage.labeledPatents)} 件`,`${r.f.shortName||r.c.name}及关联公司专利中已挂钩技术点的部分；归集专利 ${fmtN(r.c.coverage.patents)} 件。`))
const ecoTip=(e,r)=>enter(e,{type:'eco',owner:r.c.id},card('经济指标',metricTitle(r.eco),`${compactValue(r.eco)} · ${period(r.eco)}${r.eco.reportingEntity?' · '+r.eco.reportingEntity:''}`))
const fundTip=e=>enter(e,{type:'fund'},card('科学基金','国家自然科学基金','依据论文致谢中的基金编号与作者署名，关联到企业和机构的研究。',`${rows.value.filter(r=>r.fund?.projectNumbers?.length).length} 家精选主体核得基金编号`))
function keepCategory(){clearTimeout(closeTimer);closeTimer=0}
function closeCategory(){keepCategory();expanded.value=null;if(['cat','leaf'].includes(hover.value?.type)){hover.value=null;hide()}}
function leaveCat(){keepCategory();if(expanded.value!==null)closeTimer=setTimeout(closeCategory,220)}
function leaveCanvas(){leave();leaveCat()}
function categoryFocusOut(e){if(e.relatedTarget?.closest('.ic-panel,.ic-category-trigger'))return;leaveCat()}
function reset(){selected.value=null;filters.value={category:'all',tech:'all',scope:'all'};hover.value=null;closeCategory();resetCanvas()}
function clearTransient(){hover.value=null;closeCategory();hide()}
function setTech(v){clearTransient();selected.value=null;filters.value={...filters.value,tech:v,category:v==='all'?filters.value.category:'all'}}
function setCat(v){clearTransient();selected.value=null;filters.value={...filters.value,category:v,tech:'all'}}

/* 画布：按钮缩放、Ctrl/⌘+滚轮缩放、鼠标拖动与触屏滚动。 */
const viewport=ref(null),baseWidth=ref(1100),zoom=ref(1),dragging=ref(false)
const canvasWidth=computed(()=>baseWidth.value*zoom.value)
let observer,drag=null,suppressClick=false
async function zoomTo(value,point){
 const el=viewport.value;if(!el)return
 clearTransient()
 const next=Math.max(.25,Math.min(3,Number(value.toFixed(3)))),old=zoom.value
 const x=point?.x??el.clientWidth/2,y=point?.y??el.clientHeight/2
 const gx=(el.scrollLeft+x)/old,gy=(el.scrollTop+y)/old
 zoom.value=next;await nextTick();el.scrollLeft=gx*next-x;el.scrollTop=gy*next-y
}
function wheelZoom(e){if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=viewport.value.getBoundingClientRect();zoomTo(zoom.value*Math.exp(-e.deltaY*.002),{x:e.clientX-r.left,y:e.clientY-r.top})}
async function resetCanvas(fit=false){clearTransient();const el=viewport.value;if(!el)return;zoom.value=fit?Math.min(el.clientWidth/baseWidth.value,el.clientHeight/(baseWidth.value*H.value/(W+8)) ):1;await nextTick();el.scrollLeft=0;el.scrollTop=0}
function panStart(e){if(e.button!==0||e.pointerType==='touch')return;suppressClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.value.scrollLeft,top:viewport.value.scrollTop}}
function panMove(e){if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragging.value&&Math.hypot(dx,dy)<5)return;if(!dragging.value){dragging.value=true;clearTransient();viewport.value.setPointerCapture(e.pointerId)}viewport.value.scrollLeft=drag.left-dx;viewport.value.scrollTop=drag.top-dy;e.preventDefault()}
function panEnd(e){if(!drag||drag.id!==e.pointerId)return;suppressClick=dragging.value;drag=null;dragging.value=false;if(viewport.value.hasPointerCapture(e.pointerId))viewport.value.releasePointerCapture(e.pointerId)}
function canvasClick(e){if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;return}if(!e.target.closest('.ic-node,.ic-panel'))selected.value=null}
function canvasKey(e){if(e.key==='Escape'){clearTransient();selected.value=null;return}if(e.target!==viewport.value)return;if(['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')resetCanvas(true);else zoomTo(zoom.value*(e.key==='-'?1/1.2:1.2))}}
function windowBlur(){clearTransient();drag=null;dragging.value=false}
onMounted(()=>{observer=new ResizeObserver(()=>{baseWidth.value=Math.max(1100,viewport.value?.clientWidth||1100)});observer.observe(viewport.value);viewport.value.addEventListener('wheel',wheelZoom,{passive:false});window.addEventListener('blur',windowBlur)})
onBeforeUnmount(()=>{keepCategory();observer?.disconnect();viewport.value?.removeEventListener('wheel',wheelZoom);window.removeEventListener('blur',windowBlur)})
const fit=(t,w,size)=>Math.min(size,size*w/Math.max(1,textWidth(t,size)))
const ecoTitle=r=>r.eco?metricTitle(r.eco):''
const headings=computed(()=>[
 ['fund','科学基金','论文致谢与科研来源'],['co','企业与机构',`精选 ${rows.value.length} 家 · 全库 ${fmtN(A.value.counts.companies)}`],
 ['cat','技术大类','悬停展开具体技术点'],['prod','产品与服务',`全库 ${fmtN(A.value.counts.products)} 项已采纳产品`],
 ['pat','相关专利','按主体归集 · 保留申请人'],['eco','经济指标','指标 / 年份 / 披露主体']])
</script>
<template>
 <section class="rs-page ic-sec ic-overview">
  <header class="rs-head"><span class="rs-no">01</span><h3>产业链证据全景</h3></header>
  <p class="rs-lead soft">以技术为纽带，把科学基金、企业与机构、技术大类、产品与服务、相关专利和经济指标连成六个环节；7 家精选主体呈现从基金项目到企业经营的完整证据。</p>
  <div class="rs-scroll"><svg class="rs-svg ic-flow" viewBox="0 18 1360 244" role="img" aria-label="产业链六个环节的数据规模">
   <defs><linearGradient v-for="l in flowLinks" :key="'g'+l.id" :id="'icg'+l.id" gradientUnits="userSpaceOnUse" :x1="l.x0" :x2="l.x1" y1="0" y2="0"><stop offset="0" :stop-color="l.ca" stop-opacity=".55"/><stop offset="1" :stop-color="l.cb" stop-opacity=".85"/></linearGradient></defs>
   <g v-for="l in flowLinks" :key="l.id">
    <path :d="`M${l.x0},${FY-5} L${l.xe},${FY-5} L${l.xe},${FY-10} L${l.x1},${FY} L${l.xe},${FY+10} L${l.xe},${FY+5} L${l.x0},${FY+5} Z`" :fill="`url(#icg${l.id})`"/>
    <line class="rs-flow" :x1="l.x0+8" :x2="l.xe-6" :y1="FY" :y2="FY" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 22"/>
   </g>
   <circle class="rs-pulse ic-pulse" :cx="FX[0]" :cy="FY" r="66" fill="none" stroke="#a21535" stroke-width="2"/>
   <g v-for="(n,i) in flow" :key="n.k" class="ic-fnode">
    <circle v-if="n.hub" :cx="FX[i]" :cy="FY" r="80" fill="#a21535" opacity=".07"/>
    <circle :cx="FX[i]" :cy="FY" :r="n.hub?66:58" :fill="n.hub?'#a21535':'#fff'" :stroke="n.hub?'none':n.tone" stroke-width="2.5"/>
    <text :x="FX[i]" :y="FY+7" :font-size="n.hub?21:19" font-weight="750" text-anchor="middle" :fill="n.hub?'#fff':'#2a2a2a'">{{n.n}}</text>
    <text :x="FX[i]" :y="FY+(n.hub?108:100)" font-size="25" font-weight="780" text-anchor="middle" fill="#2a2a2a">{{n.v}}</text>
    <text :x="FX[i]" :y="FY+(n.hub?131:123)" font-size="13.5" text-anchor="middle" fill="#78716c">{{n.u}}</text>
   </g>
  </svg></div>

  <div ref="board" class="ic-board">
   <div class="ic-tools">
    <select :value="filters.category" aria-label="技术大类" @change="setCat($event.target.value)"><option value="all">全部技术大类</option><option v-for="c in A.categories" :key="c.name" :value="c.name">{{c.name}}</option></select>
    <select :value="filters.tech" aria-label="技术点" @change="setTech($event.target.value)"><option value="all">全部 80 个技术点</option><optgroup v-for="g in groups" :key="g.name" :label="g.name"><option v-for="t in g.techs" :key="t.id" :value="t.id">{{t.name}}</option></optgroup></select>
    <select v-model="filters.scope" aria-label="主体类型" @change="clearTransient();selected=null"><option value="all">全部主体</option><option value="enterprise">企业</option><option value="institution">研究机构</option></select>
    <span class="ic-grow"></span>
    <div class="ic-zoom-controls" role="group" aria-label="画布缩放">
     <button class="rs-btn ic-zoom-btn" aria-label="缩小画布" title="缩小" :disabled="zoom<=.25" @click="zoomTo(zoom/1.2)">−</button>
     <output aria-live="polite">{{Math.round(zoom*100)}}%</output>
     <button class="rs-btn ic-zoom-btn" aria-label="放大画布" title="放大" :disabled="zoom>=3" @click="zoomTo(zoom*1.2)">+</button>
     <button class="rs-btn" title="显示完整连线图" @click="resetCanvas(true)">适配画布</button>
    </div>
    <button class="rs-btn" @click="reset">重置视图</button>
    <button class="rs-btn" @click="toggleFullscreen(board)">全屏</button>
   </div>
   <div ref="viewport" class="ic-canvas" :style="{'--canvas-height':baseWidth*H/(W+8)+'px'}" :class="{dragging}" tabindex="0" role="region" aria-label="产业链画布，可拖动，Ctrl或Command加滚轮缩放" @pointerdown="panStart" @pointermove="panMove" @pointerup="panEnd" @pointercancel="panEnd" @lostpointercapture="panEnd" @click.capture="canvasClick" @keydown="canvasKey" @mouseleave="leaveCanvas" @scroll="clearTransient"><svg class="ic-graph ic-atlas" :style="{width:canvasWidth+'px'}" :class="{focus:!!linked}" :viewBox="`-4 0 ${W+8} ${H}`" role="img" aria-label="科学基金、企业与机构、技术大类、产品与服务、相关专利和经济指标的关联图" @mouseleave="leaveCanvas">
    <g class="ic-heads">
     <g v-for="[k,t,note] in headings" :key="k">
      <rect :x="X[k][0]" y="10" :width="X[k][1]-X[k][0]" height="56" rx="9"/>
      <text :x="(X[k][0]+X[k][1])/2" y="36" text-anchor="middle">{{t}}</text>
      <text class="note" :x="(X[k][0]+X[k][1])/2" y="56" text-anchor="middle">{{note}}</text>
      <line v-if="k!=='fund'" :x1="X[k][0]-22" :x2="X[k][0]-22" y1="64" :y2="H-28"/>
     </g>
    </g>
    <g class="ic-edges">
     <path v-for="e in model.edges" :key="e.id" :d="e.d" :stroke="e.color" :class="{on:edgeOn(e.id),trunk:e.trunk,soft:e.soft}" :stroke-dasharray="e.dashed?'4 4':null"/>
     <path v-for="b in model.brackets" :key="b.id" class="bracket" :d="b.d" :stroke="b.color" :class="{on:edgeOn(b.id)}"/>
    </g>
    <g class="ic-node fund" :class="{dim:dim('fund')}" role="button" tabindex="0" aria-label="国家自然科学基金" @mouseenter="fundTip($event)" @mousemove="move" @mouseleave="leave" @click="emit('open',{kind:'funding'})" @keydown.enter="emit('open',{kind:'funding'})">
     <rect :x="X.fund[0]" :y="fundCY-40" :width="X.fund[1]-X.fund[0]" height="80" rx="9" fill="#ae0d28"/>
     <text :x="(X.fund[0]+X.fund[1])/2" :y="fundCY-4" text-anchor="middle" fill="#fff" font-size="17" font-weight="650">国家自然科学基金</text>
     <text class="sub" :x="(X.fund[0]+X.fund[1])/2" :y="fundCY+17" text-anchor="middle" font-size="12">论文项目号与研究关联</text>
    </g>
    <g v-if="fundLabel" class="ic-fundnums">
     <rect :x="X.fund[0]" :y="fundLabel.y" :width="X.fund[1]-X.fund[0]" :height="fundLabel.h" rx="4" fill="#fff" :stroke="fundLabel.color" stroke-width="1.3"/>
     <text :x="(X.fund[0]+X.fund[1])/2" :y="fundLabel.y+21" text-anchor="middle" font-size="12" fill="#8a8286">基金编号</text>
     <text v-for="(n,j) in fundLabel.nums" :key="n" :x="(X.fund[0]+X.fund[1])/2" :y="fundLabel.y+42+j*21" text-anchor="middle" font-size="14.5" font-weight="700" fill="#a21535">{{n}}</text>
    </g>
    <g v-for="(c,i) in A.categories" :key="c.name" class="ic-node cat ic-category-trigger" :style="{'--c':categoryColors[i]}" :class="{dim:dim('cat'+i)}" role="button" tabindex="0" :aria-label="c.name" @mouseenter="catTip(i)" @mouseleave="leaveCat" @focus="catTip(i)" @focusout="categoryFocusOut" @click="emit('open',{kind:'category',index:i})" @keydown.enter="emit('open',{kind:'category',index:i})">
     <rect :x="X.cat[0]" :y="catCY(i)-31" :width="X.cat[1]-X.cat[0]" height="66" rx="9"/>

     <text :x="(X.cat[0]+X.cat[1])/2" :y="catCY(i)+6" text-anchor="middle" :font-size="fit(c.name,232,18)" font-weight="700">{{c.name}}</text>
    </g>
    <g v-for="r in rows" :key="r.c.id">
     <g class="ic-node co" :class="{dim:dim('co'+r.c.id)}" :style="{'--c':r.color}" role="button" tabindex="0" :aria-label="r.f.shortName" @mouseenter="companyTip($event,r)" @mousemove="move" @mouseleave="leave" @click="selectCompany(r)" @keydown.enter="selectCompany(r)" :aria-pressed="selected===r.c.id">
      <rect :x="X.co[0]" :y="r.cy-33" :width="X.co[1]-X.co[0]" height="66" rx="9"/>

      <text :x="(X.co[0]+X.co[1])/2" text-anchor="middle" :y="r.cy-5" :font-size="fit(r.f.shortName,170,18)" font-weight="750">{{r.f.shortName}}</text>
      <text :x="(X.co[0]+X.co[1])/2" text-anchor="middle" :y="r.cy+20" font-size="11.5" fill="#8a8286">{{r.c.entityScope==='enterprise'?r.c.category:'科研机构'}}</text>
     </g>
     <g v-for="b in prodBoxes(r)" :key="b.p.id" class="ic-node prod" :class="{dim:dim('p'+b.p.id)}" :style="{'--c':r.color}" role="button" tabindex="0" :aria-label="b.p.name" @mouseenter="productTip($event,r,b.p)" @mousemove="move" @mouseleave="leave" @click="emit('open',{kind:'product',id:b.p.id})" @keydown.enter="emit('open',{kind:'product',id:b.p.id})">
      <rect :x="X.prod[0]" :y="b.y" :width="X.prod[1]-X.prod[0]" :height="b.h" rx="9"/>
      <text :x="(X.prod[0]+X.prod[1])/2" :y="b.y+b.h/2+6" text-anchor="middle" :font-size="fit(b.p.name,236,18)" font-weight="650">{{b.p.name}}</text>
     </g>
     <g class="ic-node pat" :style="{'--c':r.color}" :class="{dim:dim('pat'+r.c.id)}" role="button" tabindex="0" :aria-label="`${r.f.shortName}相关专利`" @mouseenter="patTip($event,r)" @mousemove="move" @mouseleave="leave" @click="emit('open',{kind:'patents',id:r.c.id})" @keydown.enter="emit('open',{kind:'patents',id:r.c.id})">
      <rect :x="X.pat[0]" :y="r.cy-33" :width="X.pat[1]-X.pat[0]" height="66" rx="9"/>
      <text :x="(X.pat[0]+X.pat[1])/2" :y="r.cy-1" text-anchor="middle" font-size="18" font-weight="650">{{fmtN(r.c.coverage.labeledPatents)}} 件</text>
      <text :x="(X.pat[0]+X.pat[1])/2" :y="r.cy+20" text-anchor="middle" font-size="11.5" fill="#8a8286">技术挂钩专利</text>
     </g>
     <g v-if="r.eco" class="ic-node eco" :style="{'--c':r.color}" :class="{dim:dim('eco'+r.c.id)}" role="button" tabindex="0" :aria-label="`${r.f.shortName}经济指标`" @mouseenter="ecoTip($event,r)" @mousemove="move" @mouseleave="leave" @click="emit('open',{kind:'metrics',id:r.c.id})" @keydown.enter="emit('open',{kind:'metrics',id:r.c.id})">
      <rect :x="X.eco[0]" :y="r.cy-37" :width="X.eco[1]-X.eco[0]" height="74" rx="9"/>
      <text :x="(X.eco[0]+X.eco[1])/2" :y="r.cy-17" text-anchor="middle" :font-size="fit(ecoTitle(r),196,13)" fill="#8a8286">{{ecoTitle(r)}}</text>
      <text :x="(X.eco[0]+X.eco[1])/2" :y="r.cy+7" text-anchor="middle" class="val" :font-size="fit(compactValue(r.eco),196,20)" font-weight="650">{{compactValue(r.eco)}}</text>
      <text class="sub" :x="(X.eco[0]+X.eco[1])/2" :y="r.cy+27" text-anchor="middle" font-size="12">{{period(r.eco)}}</text>
     </g>
    </g>
    <text v-if="!rows.length" :x="X.co[0]" y="110" font-size="15" fill="#8a8286">当前筛选下没有精选主体，可在下方“分析对象”按技术点查看全部关联产品。</text>
    <g v-if="panel" class="ic-panel" @mouseenter="catTip(panel.i)" @mouseleave="leaveCat" @focusin="keepCategory" @focusout="categoryFocusOut">
     <rect class="ic-panel-bg" :x="X.cat[0]-6" :y="panel.y" :width="X.cat[1]-X.cat[0]+12" :height="panel.h" rx="6" :stroke="categoryColors[panel.i]"/>
     <g class="ic-panel-links"><template v-for="l in panel.leaves" :key="l.t.id"><path v-for="(k,j) in l.links" :key="j" :d="elbow(X.cat[1]+6,l.y,X.prod[0],k.py,770+k.r.i*2)" :stroke="k.r.color" :class="{on:hover?.type==='leaf'&&hover.id===l.t.id}"/></template></g>
     <g class="ic-node cat open" role="button" tabindex="0" @click="emit('open',{kind:'category',index:panel.i})" @keydown.enter="emit('open',{kind:'category',index:panel.i})">
      <circle :cx="X.cat[0]+14" :cy="panel.y+24" r="4" :fill="categoryColors[panel.i]"/>
      <text :x="X.cat[0]+26" :y="panel.y+29" font-size="14.5" font-weight="750">{{panel.g.name}}</text>
     </g>
     <g v-for="l in panel.leaves" :key="l.t.id" class="ic-node leaf" :class="{dim:hover?.type==='leaf'&&hover.id!==l.t.id,has:l.links.length}" role="button" tabindex="0" :aria-label="l.t.name" @mouseenter="leafTip($event,l.t,panel.i)" @mousemove="move" @click="emit('open',{kind:'tech',id:l.t.id})" @keydown.enter="emit('open',{kind:'tech',id:l.t.id})">
      <rect :x="X.cat[0]+4" :y="l.y-12" :width="X.cat[1]-X.cat[0]-8" height="24" rx="3"/>
      <text :x="X.cat[0]+14" :y="l.y+4.5" :font-size="fit(l.t.name,166,12.5)">{{l.t.name}}</text>
     </g>
    </g>
   </svg></div>
   <div class="ic-legend ic-canvas-legend"><span><i></i>来源记录关联</span><span><i class="dash"></i>机构层面关联</span></div>
  </div>
  <Teleport :to="board||'body'"><div v-if="tip.show" class="rs-tip ic-tip ic-atlas-tip" :style="{left:tip.x+'px',top:tip.y+'px'}" v-html="tip.html"></div></Teleport>
 </section>
</template>
