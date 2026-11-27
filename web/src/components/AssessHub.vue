<script setup>
/* 评估：总览（评估问题 Q0—Q3 + 评估维度）→ 点击问题进入实证分析详情；与长链条案例同一交互
   Q1 详情为刘洁交付的实证结果页；问题表述取自课题汇报材料（潜在结果框架下的假设检验） */
import {computed,nextTick} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import PageHero from './PageHero.vue'
import AssessQ1 from './assess/AssessQ1.vue'
const route=useRoute(),router=useRouter()
const questions=[
 {id:'q0',no:'Q0',name:'基金投入与经济响应',q:'基础研究基金投入如何带动论文、专利、新产品、营业收入与招聘？',status:'研究中',cells:[
  {h:'H0b',p:'同一技术方向的基金投入越多，其技术关联企业随后专利、新产品、营业收入与招聘岗位越多。',text:true},
  {h:'技术方向面板',p:'基金 × 论文、专利、产品、收入、招聘'},
  {h:'研究中',p:'因果识别与估计',muted:true}]},
 {id:'q1',no:'Q1',name:'论文供给与企业专利',q:'论文供给与企业发明专利申请有何关系？',status:'实证结果',ready:true,cells:[
  {h:'H1a · H1b',p:'前期论文供给与企业发明专利申请；专利知识存量的调节作用',text:true},
  {h:'70 个技术点 · 2020—2025',p:'PPML · 技术点与年份固定效应'},
  {h:'0.499***',p:'H1a 得到支持；H1b 未获支持',key:true}]},
 {id:'q3',no:'Q3',name:'新技术与经营绩效',q:'新技术形成的新产品能否提升企业经营绩效？',status:'研究中',cells:[
  {h:'H3b',p:'新技术形成的新产品能够提高企业后续营业收入，并增加实际付费客户数量。',text:true},
  {h:'产品 × 企业经营数据',p:'潜在结果框架'},
  {h:'研究中',p:'营业收入与付费客户',muted:true}]}]
const dims=[
 {n:'01',t:'经济效应',q:'科研成果如何转化为产业动能？',d:'连接技术采用、产品发展与企业经营，追踪成果从知识走向应用。',k:['产品创新','技术采用','经营表现']},
 {n:'02',t:'政策与资源配置',q:'资助与政策如何塑造创新格局？',d:'结合资助布局、研究团队与政策实施，比较方向、机构与地区差异。',k:['资助布局','人才培育','政策作用']},
 {n:'03',t:'社会影响',q:'创新为经济社会带来哪些改变？',d:'结合应用场景与公开资料，研究就业、技能需求与公共服务的变化。',k:['就业变化','技能需求','公共服务']}]
const current=computed(()=>questions.find(q=>q.ready&&q.id===route.query.q)||null)
function scrollTop(){nextTick(()=>document.querySelector('.assess')?.scrollIntoView({behavior:'smooth',block:'start'}))}
function open(q){if(!q.ready)return;router.push({query:{...route.query,q:q.id}});scrollTop()}
function back(){router.push({query:{...route.query,q:undefined}});scrollTop()}
</script>
<template><div class="assess">
 <template v-if="!current">
  <PageHero title="基础研究多维评估" lead="以多源全域数据底座为基础，结合短链条分析与长链条案例，从经济效应、政策与资源配置、社会影响三个维度回答基础研究的价值之问。"/>
  <section class="as-panel">
   <header><h3>评估问题</h3><span>依托潜在结果框架提出研究假设，以假设检验开展因果推断，点击问题查看实证分析</span></header>
   <div class="aq-board" tabindex="0" role="region" aria-label="评估问题与检验结果">
    <div class="aq-grid aq-head"><span>问题</span><span>研究假设</span><span>数据与方法</span><span>检验结果</span></div>
    <component :is="q.ready?'button':'div'" v-for="q in questions" :key="q.id" :type="q.ready?'button':undefined" class="aq-grid aq-row" :class="{off:!q.ready}" :aria-label="q.ready?`查看${q.no}实证分析`:undefined" @click="open(q)">
     <span class="aq-name"><em>{{q.no}}<small :class="{muted:!q.ready}">{{q.status}}</small></em><strong>{{q.q}}</strong><small>{{q.name}}</small><i v-if="q.ready">查看实证分析 →</i></span>
     <span v-for="(c,k) in q.cells" :key="k" class="aq-cell" :class="{key:c.key,muted:c.muted,text:c.text}"><strong>{{c.h}}</strong><small>{{c.p}}</small></span>
    </component>
   </div>
  </section>
  <section class="as-panel">
   <header><h3>评估维度</h3></header>
   <div class="as-grid"><article v-for="d in dims" :key="d.n"><b>{{d.n}}</b><h4>{{d.t}}</h4><p class="q">{{d.q}}</p><p>{{d.d}}</p><div class="as-k"><span v-for="k in d.k" :key="k">{{k}}</span></div></article></div>
   <div class="as-foot"><span>相关分析</span><router-link :to="{path:'/evolution',query:{domain:'ai'}}">技术演进 · 投入与产出 →</router-link><router-link :to="{path:'/chain',query:{domain:'ai'}}">短链条分析 →</router-link><router-link :to="{path:'/cases',query:{domain:'ai'}}">长链条案例 →</router-link></div>
  </section>
 </template>
 <template v-else>
  <nav class="aq-bar" aria-label="评估导航"><button type="button" class="aq-back" @click="back">← 返回评估总览</button><span>{{current.no}} · {{current.name}}</span></nav>
  <div :key="current.id" class="pane-swap"><AssessQ1/></div>
  <nav class="aq-bar" aria-label="评估导航"><button type="button" class="aq-back" @click="back">← 返回评估总览</button><span>{{current.no}} · {{current.name}}</span></nav>
 </template>
</div></template>
<style scoped>
.assess{display:flex;flex-direction:column;gap:18px;padding-top:26px;scroll-margin-top:96px}
.as-panel{padding:28px 30px 30px;background:#fff;border:1px solid #e6dfdb;border-radius:4px}
.as-panel header{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin-bottom:20px;flex-wrap:wrap}
.as-panel h3{margin:0;font-size:21px;font-weight:750;color:#232930;padding-left:14px;border-left:4px solid #a21535;line-height:1.2}
.as-panel header span{font-size:13.5px;color:#9a9296}
.aq-board{overflow-x:auto;padding:2px 2px 6px}
.aq-grid{display:grid;grid-template-columns:250px minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr);column-gap:36px;min-width:980px;padding:0 20px}
.aq-head{margin-bottom:10px}
.aq-head span{padding:9px 0;font-size:15px;font-weight:750;color:#a21535;border-bottom:3px solid #a21535;text-align:center}
.aq-head span:first-child{text-align:left;color:#8a8286;font-weight:600;font-size:12.5px;border-bottom-color:transparent}
.aq-row{width:100%;align-items:center;margin:0 0 12px;padding-top:20px;padding-bottom:20px;min-height:116px;border:1px solid #ece5e1;border-radius:4px;background:#fcfaf9;font:inherit;font-weight:inherit;text-align:left;color:inherit}
.aq-row:last-child{margin-bottom:0}
button.aq-row{cursor:pointer;transition:border-color .18s,background .18s,box-shadow .18s}
button.aq-row:hover{border-color:#d9b3bd;background:#fff;box-shadow:0 8px 22px rgba(120,30,50,.06)}
button.aq-row:focus-visible{outline:3px solid #ac6b7a;outline-offset:3px}
.aq-row.off{background:#fbf9f8}
.aq-name{display:flex;flex-direction:column;gap:3px;padding-right:14px;border-right:1px solid #ece5e1}
.aq-name em{display:flex;align-items:center;gap:8px;font-style:normal;font-size:13px;font-weight:800;letter-spacing:1px;color:#a21535}
.aq-name em small{padding:1px 6px;border-radius:2px;background:#fbeef1;font-size:11px;font-weight:700;letter-spacing:0;color:#a21535}
.aq-name em small.muted{background:#f2eeec;color:#7a7378}
.aq-name strong{font-size:16.5px;font-weight:750;line-height:1.5;color:#232930}
.aq-name>small{font-size:12.5px;color:#8a8286}
.aq-name i{margin-top:6px;font-style:normal;font-size:12.5px;font-weight:650;color:#a21535}
.aq-cell{display:flex;flex-direction:column;gap:6px;text-align:center;min-width:0}
.aq-cell strong{font-size:15px;font-weight:700;line-height:1.55;color:#3d3a3c}
.aq-cell small{font-size:12.5px;line-height:1.65;color:#8a8286}
.aq-cell.text{text-align:left}.aq-cell.text strong{color:#a21535}.aq-cell.text small{font-size:13px;color:#5d575b}
.aq-cell.key strong{font-size:26px;font-weight:800;color:#a21535;line-height:1.2}
.aq-cell.muted strong{color:#8a8286}
.as-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.as-grid p.q{flex:none;margin:0 0 6px;font-size:14.5px;font-weight:650;color:#a21535}
.as-grid article{display:flex;flex-direction:column;padding:22px;border:1px dashed #ddd3cf;border-radius:4px;background:repeating-linear-gradient(135deg,#fff 0 10px,#fcf9f8 10px 20px)}
.as-grid b{font-size:14px;font-weight:800;color:#a21535}
.as-grid h4{margin:8px 0;font-size:18px;font-weight:750;color:#232930}
.as-grid p{flex:1;margin:0 0 14px;font-size:13.5px;line-height:1.75;color:#6a6468}
.as-k{display:flex;flex-wrap:wrap;gap:6px}.as-k span{padding:3px 9px;border-radius:2px;background:#f4efed;font-size:12px;color:#7a7378}
.as-foot{display:flex;align-items:center;gap:18px;margin-top:18px;padding:14px 18px;border-radius:4px;background:#fbf5f6;font-size:13.5px;color:#5d575b}
.as-foot a{font-weight:650;color:#a21535;text-decoration:none}
.aq-bar{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 18px;background:#fff;border:1px solid #e6dfdb;border-radius:4px}
.aq-bar>span{font-size:13.5px;color:#8a8286}
.aq-back{padding:8px 16px;border:1px solid #a21535;border-radius:4px;background:#fff;font:inherit;font-size:14px;font-weight:650;color:#a21535;cursor:pointer;transition:background .18s,color .18s}
.aq-back:hover{background:#a21535;color:#fff}
@media(max-width:1000px){.as-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.as-grid{grid-template-columns:1fr}.as-panel{padding:20px 16px}.as-foot{flex-wrap:wrap}.aq-bar{padding:10px 12px}}
</style>
