<script setup>
/* 评估 · Q1 论文供给与企业发明专利申请：刘洁交付的 Q1 实证结果页
   布局与文字保持原样，仅配色与 dashboard 统一；数据见 q1-data.js */
import {ref,computed} from 'vue'
import data from './q1-data.js'

const baseline=data.main[0].paper
const coefficient=v=>v.toFixed(3).replace('-','−')
const number=v=>v.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const intervalText=([lo,hi])=>`[${coefficient(lo)}，${coefficient(hi)}]`

/* 经济量级换算 */
const paperLevel=ref('577.5'),growth=ref(10)
const change=computed(()=>{const papers=Number(paperLevel.value),pct=Number(growth.value)
 const logChange=Math.log1p((papers/(1+papers))*(pct/100));return Math.expm1(baseline.value*logChange)})
const expectedChange=computed(()=>{const v=100*change.value;return `${v>0?'+':''}${v.toFixed(2)}%`})
const exampleApplications=computed(()=>(100*(1+change.value)).toFixed(1))

/* 稳健性检验 */
const withBaselineInterval=rows=>rows.map(r=>r.value===baseline.value&&r.se===baseline.se?{...r,ci:baseline.ci}:r)
const comparisons=[
 {id:'windows',title:'论文累计窗口',summary:'分别采用三年、五年和十年窗口，论文供给系数均显著为正，估计量级接近。',rows:withBaselineInterval(data.windows)},
 {id:'tags',title:'专利技术标签',summary:'把仅与技术方向相近的专利也纳入后，关系仍为正，估计值下降。',rows:withBaselineInterval(data.tags)},
 {id:'exclusions',title:'逐一剔除技术大类',summary:'每次去掉一个技术大类，论文数与申请量仍呈正向关系。',rows:data.exclusions},
 {id:'joint',title:'联合申请分摊规则',summary:'换一种计数办法后，估计结果接近。已有专利较多的方向，论文与申请量的关联仍较弱。',rows:[{label:'申请人和技术点分摊',...baseline},{label:'仅技术点分摊',...data.alternatives[0].paper}]}]
const scale=v=>`${v/0.9*100}%`
const ticks=[0,0.3,0.6,0.9]
function drawComparison({id,title,summary,rows}){
 const axis=`<div class="q1-coef-axis" aria-hidden="true"><div class="q1-coef-axis-track">${ticks.map(t=>`<span class="q1-coef-tick" style="--tick:${scale(t)}">${t}</span>`).join('')}</div></div>`
 const estimates=rows.map(({label,value,se,ci})=>{
  const interval=ci??[value-1.96*se,value+1.96*se],[lower,upper]=interval
  const detail=`${label}，系数 ${coefficient(value)}，${ci?'原文':'近似'} 95% 置信区间 ${intervalText(interval)}`
  const pos=`--low:${scale(lower)};--high:${scale(upper)};--estimate:${scale(value)};--baseline:${scale(baseline.value)}`
  return `<div class="q1-coef-row" role="group" aria-label="${detail}" title="${detail}"><span aria-hidden="true">${label}</span><span class="q1-coef-track" style="${pos}" aria-hidden="true"><span class="q1-coef-ref"></span><span class="q1-coef-interval"></span><span class="q1-coef-dot"></span></span><strong aria-hidden="true">${coefficient(value)}</strong></div>`}).join('')
 return `<figure class="q1-robust-card" data-comparison="${id}"><figcaption><h3 class="q1-robust-title">${title}</h3><p class="q1-robust-summary">${summary}</p></figcaption><div class="q1-mini-coef" role="group" aria-label="${title}的论文供给系数及 95% 置信区间。横轴由 0 到 0.9，虚线表示基准系数 0.499。">${estimates}${axis}</div></figure>`}
const robustnessHtml=comparisons.map(drawComparison).join('')

/* 联合申请分摊口径 */
const modelFacets=[
 {term:'paper',title:'前五年论文供给',subtitle:'交互模型中，论文供给主效应为上年末专利存量为零时的论文弹性。',domain:[0,1.1],ticks:[0,0.5,1.0],tickDigits:1},
 {term:'stock',title:'上年末专利存量',subtitle:'把前五年论文数设为零，比较已有专利较多和较少时的当年申请量。',domain:[0,1],ticks:[0,0.5,1.0],tickDigits:1},
 {term:'interaction',title:'论文供给 × 专利存量',subtitle:'负值表示已有专利越多，同样增加论文时，模型估算的申请量相对增幅越小。',domain:[-0.10,0.02],ticks:[-0.10,-0.05,0],tickDigits:2}]
const mpos=(v,[mn,mx])=>`${(100*(v-mn)/(mx-mn)).toFixed(4)}%`
function modelEstimate({value,se,ci},domain,source,cls){
 const [lower,upper]=ci??[value-1.96*se,value+1.96*se]
 const description=`${source}系数 ${coefficient(value)}，${ci?'原文':'近似'} 95% 置信区间 ${intervalText([lower,upper])}`
 const pos=`--point:${mpos(value,domain)};--lo:${mpos(lower,domain)};--hi:${mpos(upper,domain)}`
 return {description,mark:`<span class="${cls}" style="${pos}"><span class="q1-model-ci"></span><span class="q1-model-point"></span></span>`}}
function modelFacet({term,title,subtitle,domain,ticks,tickDigits}){
 const rows=data.main.map((model,i)=>{const cur=model[term],eq=data.alternatives[i][term];if(cur===null||eq===null)return ''
  const a=modelEstimate(cur,domain,'表 2','q1-model-mark'),b=modelEstimate(eq,domain,'表 5','q1-model-mark alternative')
  const d=`${model.label}。${a.description}。${b.description}。`
  return `<div class="q1-model-row" role="group" aria-label="${d}" title="${d}"><span class="q1-model-label" aria-hidden="true">${model.label}</span><div class="q1-model-track" aria-hidden="true"><span class="q1-model-zero"></span>${a.mark}${b.mark}</div></div>`}).join('')
 const tm=ticks.map(t=>`<span class="q1-model-tick" style="--tick:${mpos(t,domain)}">${t===0?'0':t.toFixed(tickDigits).replace('-','−')}</span>`).join('')
 return `<figure class="q1-model-facet" aria-labelledby="q1-facet-${term}"><figcaption><h3 class="q1-model-title" id="q1-facet-${term}">${title}</h3><p class="q1-model-subtitle">${subtitle}</p></figcaption><div class="q1-model-chart" style="--zero:${mpos(0,domain)}">${rows}<div class="q1-model-axis" aria-hidden="true"><div class="q1-model-axis-track">${tm}</div></div></div></figure>`}
const modelsHtml=modelFacets.map(modelFacet).join('')

/* 描述性统计与回归结果表 */
function table(caption,reading,headings,rows){
 const cols=headings.map(h=>`<th scope="col">${h}</th>`).join('')
 const body=rows.map(([h,...vals])=>`<tr><th scope="row">${h}</th>${vals.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')
 return `<p class="q1-table-reading">${reading}</p><div class="q1-table-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${cols}</tr></thead><tbody>${body}</tbody></table></div>`}
const descriptionHtml=table('表 1　2020—2025 年主样本描述性统计',
 '第一行记录了企业专利申请份额。把每个方向、每一年的申请量从小到大排列，中间位置约为 42 件，平均值却约为 480 件。少数申请量很高的记录拉高了平均值。P25 和 P75 分别对应排序后四分之一和四分之三的位置。',
 ['变量','观测数','均值','标准差','最小值','P25','中位数','P75','最大值','零值数'],
 data.description.map(({label,unit,n,mean,sd,min,p25,median,p75,max,zero})=>[`${label}（${unit}）`,n,...[mean,sd,min,p25,median,p75,max].map(number),zero]))
const est=e=>e?`${coefficient(e.value)}***（${coefficient(e.se)}）`:'—'
const regressionTable=(caption,reading,models)=>table(caption,reading,['变量或规格',...models.map(m=>m.label)],[
 ['前五年论文供给对数',...models.map(m=>est(m.paper))],
 ['上年末专利存量对数',...models.map(m=>est(m.stock))],
 ['论文供给 × 专利存量',...models.map(m=>est(m.interaction))],
 ['技术点固定效应',...models.map(()=>'是')],
 ['年份控制',...models.map(m=>m.yearEffects)],
 ['技术点数',...models.map(m=>m.points)],
 ['技术点年度数',...models.map(m=>m.n)],
 ['估计观测数',...models.map(m=>m.n)],
 ['Pseudo R²',...models.map(m=>m.r2.toFixed(4))]])
const robustnessRows=[...data.windows.map(r=>({...r,window:r.label,tags:'直接＋语义'})),...[data.tags[0],data.tags[2]].map(r=>({...r,window:'5 年',tags:r.label}))]
const regressionNote='<p class="q1-table-reading">括号内的标准误反映估计的不确定程度，计算时考虑同一技术点内的观测可能相互关联。*** 表示在 1% 水平上显著。Pseudo R² 按 McFadden 口径计算，用来衡量模型比同一样本中只含常数项的参照模型更贴合数据的程度。</p>'
const resultsHtml=regressionTable('表 2　主回归 PPML 估计','第（1）、（2）列报告 H1a 的论文供给系数。第（3）、（4）列通过论文供给与专利存量的交互项检验 H1b。',data.main)
 +table('表 3　论文窗口与专利标签的敏感性比较','前三行换论文累计年限，后两行换专利匹配范围。系数都为正，专利匹配范围带来的变化更明显。',
  ['论文窗口','专利标签','论文供给系数（标准误）','技术点数','估计观测数','Pseudo R²'],robustnessRows.map(r=>[r.window,r.tags,est(r),r.points,r.n,r.r2.toFixed(4)]))
 +table('表 4　逐一剔除一级技术大类','每行都去掉一个技术大类后重新估计，得到的系数仍为正。表 3 和表 4 均使用 2020—2025 年样本，并控制技术点和年份差异。',
  ['剔除的大类','论文供给系数（标准误）','95% 置信区间','技术点数','估计观测数','Pseudo R²'],data.exclusions.map(r=>[r.label,est(r),intervalText(r.ci),r.points,r.n,r.r2.toFixed(4)]))
 +regressionTable('表 5　仅在技术点间等分的 PPML 估计','有企业参与的申请按一件计，再分给相关技术点。按相同的列对照表 2，两种计数办法得到的系数相近。',data.alternatives)
 +regressionNote
function jump(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'})}
</script>

<template><div class="aq1">
 <header class="q1-hero">
  <div class="q1-hero-meta"><span class="q1-live-dot" aria-hidden="true"></span> 人工智能领域<span class="q1-meta-divider" aria-hidden="true">/</span> 研究数据展示<span class="q1-snapshot">Q1 实证结果</span></div>
  <div class="q1-eyebrow">国家自然科学基金专项课题 · 研究数据平台</div>
  <h2 class="q1-h1">Q1 论文供给与企业发明专利申请有何关系？</h2>
  <p class="q1-hero-description">基于 2020—2025 年 70 个技术点的假设检验</p>
 </header>

 <div class="q1-main">
  <header class="q1-page-heading" id="q1-findings"><div>
   <h2>研究假设与检验结果</h2>
   <p>本研究采用假设检验，考察前期论文供给与企业创新产出的关系，以及既有专利知识存量是否强化这种关系。使用 2020—2025 年 70 个技术点的面板数据，以企业发明专利申请份额衡量创新产出。采用泊松伪极大似然法（PPML）估计模型，依据系数的方向和显著性判断两项研究假设是否得到支持。</p>
   <nav class="q1-reading-links" aria-label="本页速览"><a href="#q1-scenario" @click.prevent="jump('q1-scenario')">经济量级换算</a><a href="#q1-tables" @click.prevent="jump('q1-tables')">完整结果表</a><a href="#q1-conclusion" @click.prevent="jump('q1-conclusion')">研究结论</a></nav>
  </div></header>

  <div class="q1-findings">
   <article class="q1-card" aria-labelledby="q1-paper-title">
    <h3 id="q1-paper-title">假设一（H1a）</h3>
    <p class="q1-hypothesis">同一技术点前期论文供给越多，随后企业发明专利申请越多。</p>
    <figure class="q1-visual"><figcaption>论文供给与结果变量的时间对应（以 2025 年为例）</figcaption>
     <div class="q1-timeline"><div class="q1-stage"><strong>前五年论文供给</strong><span>2020—2024 年合计</span></div><div class="q1-stage"><strong>企业发明专利申请</strong><span>2025 年申请</span></div></div>
    </figure>
    <div class="q1-finding-note"><h4>估计结果</h4><p>表 2 第（1）列的论文供给系数为 <strong>0.499</strong>，95% 置信区间为 [0.355，0.643]，在 1% 水平上显著为正。第（2）列改用技术大类 × 年份固定效应后，系数为 0.385，仍在 1% 水平上显著为正。</p></div>
    <p class="q1-decision"><strong>检验结论</strong>　H1a 得到支持。同一技术点内，前期论文供给越多，随后企业发明专利申请份额的条件均值越高。</p>
   </article>
   <article class="q1-card" aria-labelledby="q1-stock-title">
    <h3 id="q1-stock-title">假设二（H1b）</h3>
    <p class="q1-hypothesis">上年末专利知识存量越高，同一技术点的专利申请对前期论文供给的响应越强。</p>
    <figure class="q1-visual"><figcaption>完整交互模型在两个存量分位点的论文响应系数</figcaption>
     <div class="q1-stock-chart" role="img" aria-label="从同一零点起算，低专利存量时论文响应系数为 0.299，高存量时为 0.010。">
      <div class="q1-stock-row"><span>低存量（P25）</span><div class="q1-stock-track"><span class="q1-stock-bar" style="--response-width:93.4375%"></span></div></div>
      <div class="q1-stock-row"><span>高存量（P75）</span><div class="q1-stock-track"><span class="q1-stock-bar" style="--response-width:3.125%"></span></div></div>
     </div>
    </figure>
    <div class="q1-finding-note"><h4>估计结果</h4><p>H1b 预期论文供给与专利存量的交互项为正。表 2 第（3）、（4）列的交互系数分别为 −0.048 和 <strong>−0.062</strong>，均在 1% 水平上显著为负。</p><p>完整模型中，存量第 25 和第 75 百分位处的论文响应系数分别为 0.299 和 0.010。高存量处减去低存量处，差值为 −0.289（<i>p</i> &lt; 0.001）。</p></div>
    <p class="q1-decision"><strong>检验结论</strong>　H1b 未获支持。估计方向与强化效应的预期相反，高存量方向的论文响应显著较弱。</p>
   </article>
  </div>

  <section class="q1-evidence q1-plain q1-scenario" id="q1-scenario" aria-labelledby="q1-scenario-title">
   <h2 id="q1-scenario-title">基准估计的经济量级</h2>
   <p>基准系数衡量企业申请份额对「1＋前五年论文数」的弹性。在论文供给规模较大的技术方向，论文增加 10%，对应申请量条件均值约提高 4%–5%。以 100 件为初始预测值，可将相对变化换算为申请份额。</p>
   <div class="q1-scenario-controls">
    <label for="q1-paper-level">前五年原有论文数量
     <select id="q1-paper-level" v-model="paperLevel"><option value="7">7 篇 · 样本较低位置</option><option value="57.5">57.50 篇 · 样本中位数</option><option value="577.5">577.50 篇 · 样本较高位置</option></select>
    </label>
    <label for="q1-paper-growth">论文数量增幅 <output for="q1-paper-growth">{{growth}}%</output>
     <input id="q1-paper-growth" v-model="growth" type="range" min="0" max="30" :aria-valuetext="`${growth}%`">
    </label>
    <p class="q1-scenario-result">预计申请量变化 <output aria-live="polite">{{expectedChange}}</output></p>
   </div>
   <p class="q1-scenario-example">在当前设置下，原本预计的 <strong>100 件</strong>，换算后约为 <output>{{exampleApplications}}</output> 件。</p>
   <p class="q1-note">换算时保持技术点和年份固定效应不变。件数表示模型预测的平均申请份额。</p>
  </section>

  <section class="q1-evidence" aria-labelledby="q1-evidence-title">
   <header class="q1-page-heading"><div><h2 id="q1-evidence-title">稳健性检验</h2><p>调整论文累计窗口、专利标签范围、技术大类样本及联合申请分摊规则后，论文供给系数均显著为正。与论文窗口相比，专利标签范围的变化对系数量级影响更大。</p></div></header>
   <p class="q1-plot-guide"><span class="q1-guide-interval" aria-hidden="true"></span>圆点越靠右，估计的正向关系越强。横线为 95% 置信区间，在相同刻度下，线越长表示估计越不精确。<span class="q1-guide-reference" aria-hidden="true"></span>虚线标出原先的估计值 0.499，方便逐行对照。</p>
   <div class="q1-robust-grid" v-html="robustnessHtml"></div>
   <p class="q1-note">四图共用同一横轴。基准与逐一剔除大类的区间采用原文报告值，其余按估计系数 ± 1.96 倍技术点聚类标准误近似计算。</p>
  </section>

  <section class="q1-evidence" aria-labelledby="q1-models-title">
   <header class="q1-page-heading"><div><h2 id="q1-models-title">联合申请分摊口径的敏感性分析</h2><p>假设一家企业和一所高校共同申请一件专利，涉及两个技术方向。第一种办法先取企业的一半份额，每个方向计 0.25 件。第二种办法把有企业参与的专利按整件分配，每个方向计 0.5 件。</p></div></header>
   <p class="q1-plot-guide">每行比较同一模型规格在两种口径下的估计。圆点与菱形的横向位置越接近，两种分摊规则下的系数差异越小。</p>
   <div class="q1-model-legend" aria-label="回归系数图图例"><span><i class="q1-legend-point" aria-hidden="true"></i>按申请人和技术点分摊（表 2）</span><span><i class="q1-legend-point alternative" aria-hidden="true"></i>仅按技术点分摊（表 5）</span></div>
   <div class="q1-model-grid" v-html="modelsHtml"></div>
   <p class="q1-note">横线为 95% 置信区间，基准模型采用表 2 原文区间，其余为聚类标准误近似区间。各图横轴按本项系数的范围标示。</p>
  </section>

  <section class="q1-evidence q1-plain" aria-labelledby="q1-method-title">
   <h2 id="q1-method-title">样本与变量定义</h2>
   <p>研究覆盖 2020—2025 年的 70 个技术方向。每个方向每年算一条记录，合计 420 条。某年没有相关论文或没有专利申请，也保留这条记录。</p>
   <dl class="q1-definitions">
    <div><dt>前五年论文供给</dt><dd>按技术点汇总申请年前五年发表的相关论文。同一篇论文在同一方向只计一次，涉及多个方向时分别计入。</dd></div>
    <div><dt>当年企业发明专利申请份额</dt><dd>先按申请号去重，再按企业申请人所占份额及技术标签分摊。表中的“件”可以是小数，表示分给这个技术方向的份额。</dd></div>
    <div><dt>上年末可观察专利存量</dt><dd>把截至上年末已有公开或公告记录的企业发明专利份额加总。这样比较各年的申请时，只使用当时已能查到的信息。</dd></div>
   </dl>
   <h3>计量模型与估计方法</h3>
   <p>H1a 的检验依据是基准模型中的论文供给系数 β。H1b 的检验依据是交互模型中的 β₂，它衡量论文响应如何随上年末专利知识存量变化。两项假设均以静态 PPML 估计为依据，控制技术点和年份固定效应，标准误按技术点聚类。</p>
   <p class="q1-formula">基准模型　E[Pat<sub>kt</sub> | ·] = exp[β ln(1 + S<sub>k,t−1</sub>) + α<sub>k</sub> + τ<sub>t</sub>]</p>
   <p class="q1-formula">完整交互模型　E[Pat<sub>kt</sub> | ·] = exp[(β₁ + β₂ ln(1 + K<sub>k,t−1</sub>)) ln(1 + S<sub>k,t−1</sub>) + β₃ ln(1 + K<sub>k,t−1</sub>) + α<sub>k</sub> + τ<sub>t</sub>]</p>
   <p class="q1-note">Pat 为当年企业发明专利申请份额，<i>k</i> 表示技术点，<i>t</i> 表示申请年份，<i>S</i> 是前期论文数，<i>K</i> 是已有专利存量。α 和 τ 分别控制技术点和年份差异。聚类标准误允许同一技术点的跨年记录之间存在相关性。</p>
   <p class="q1-note">研究还尝试了考虑上一年申请量的动态模型（准差分 GMM）。两组工具变量均未通过联合有效性检验，因此这里的结论依据静态 PPML 模型。</p>
  </section>

  <section class="q1-evidence q1-plain" id="q1-tables" aria-labelledby="q1-tables-title">
   <h2 id="q1-tables-title">描述性统计与回归结果</h2>
   <p>表 1 描述样本。表 2 至表 5 给出图上各个估计值的出处。回归表里先看系数是正还是负，再看它有多大。括号里的标准误反映估计的不确定程度。</p>
   <div v-html="descriptionHtml"></div>
   <div v-html="resultsHtml"></div>
  </section>

  <section class="q1-evidence q1-plain q1-takeaway" id="q1-conclusion" aria-labelledby="q1-conclusion-title">
   <h2 id="q1-conclusion-title">研究结论</h2>
   <p><strong>H1a 得到支持。</strong>控制技术点长期差异和年份共同变化后，前期论文供给与随后企业发明专利申请份额呈显著正向关联。这一方向在四类稳健性检验中一致。</p>
   <p><strong>H1b 未获支持。</strong>论文供给与专利知识存量的交互项显著为负，表明已有专利积累较高的方向，其后续专利申请对前期论文供给的相对响应较弱。本项评估的结果变量为企业发明专利申请份额，反映企业创新产出。</p>
  </section>

  <footer class="q1-footer"><span>人工智能技术演进与产业转化研究</span><span>资料来源　《Q1回归方程与实证结果_20261123》</span><router-link :to="{path:'/chain',query:{domain:'ai',module:'industry'}}">返回产业链图谱</router-link></footer>
 </div>
</div></template>

<style>
/* 原页面样式，类名加 q1- 前缀；配色统一为 dashboard：人大红 #a21535、正文 #232930、次要 #5d575b、分隔 #e6dfdb */
.aq1{--q1-ink:#232930;--q1-muted:#5d575b;--q1-rule:#e6dfdb;--q1-tint:#fbf5f6;--q1-wine:#a21535;--q1-soft:#c9a0ab;font-size:16px;line-height:1.7;color:var(--q1-ink)}
.aq1 a{color:var(--q1-wine)}
.aq1 .q1-hero{position:relative;text-align:center;padding:22px 32px 26px;background:#fff;border:1px solid var(--q1-rule);border-top:4px solid var(--q1-wine);border-radius:4px}
.aq1 .q1-hero-meta{display:flex;align-items:center;gap:8px;text-align:left;font-size:12px;letter-spacing:.4px;color:#8a8286}
.aq1 .q1-live-dot{height:6px;width:6px;display:inline-block;border-radius:100%;background:var(--q1-wine)}
.aq1 .q1-meta-divider{margin:0 5px;color:#cfc6c2}
.aq1 .q1-snapshot{margin-left:auto;color:#8a8286}
.aq1 .q1-eyebrow{margin-top:18px;font-size:12px;letter-spacing:3px;color:#b0646f;font-weight:600}
.aq1 .q1-eyebrow:before,.aq1 .q1-eyebrow:after{content:"";width:30px;height:1px;background:#d9b3bd;display:inline-block;vertical-align:middle;margin:0 14px}
.aq1 .q1-h1{font-size:clamp(26px,3vw,38px);line-height:1.35;letter-spacing:.4px;color:#8c1530;margin:14px 0 10px;font-weight:800;text-wrap:balance}
.aq1 .q1-hero-description{max-width:40rem;margin:0 auto;color:var(--q1-muted);font-size:16px;line-height:1.65}
.aq1 .q1-main{padding-top:24px}
.aq1 .q1-page-heading{margin-bottom:1.1rem}
.aq1 .q1-page-heading h2{margin:0;color:var(--q1-ink);font-size:clamp(1.25rem,3vw,1.55rem);font-weight:750}
.aq1 .q1-page-heading p{margin:6px 0 0;color:var(--q1-muted);font-size:1rem;line-height:1.7}
.aq1 .q1-reading-links{display:flex;flex-wrap:wrap;gap:.35rem 1.2rem;margin-top:.65rem}
.aq1 .q1-reading-links a{text-decoration:underline;text-underline-offset:.22em}
.aq1 [id]{scroll-margin-top:96px}
.aq1 .q1-findings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(.75rem,2vw,1.25rem)}
.aq1 .q1-card{display:flex;min-width:0;flex-direction:column;padding:clamp(1.05rem,2.65vw,1.8rem);background:#fff;border:1px solid var(--q1-rule);border-top:3px solid var(--q1-wine);border-radius:4px}
.aq1 .q1-card h3{margin:0;color:var(--q1-ink);font-size:clamp(1.16rem,2.2vw,1.4rem);letter-spacing:0;line-height:1.45}
.aq1 .q1-card p{margin:.55rem 0 0;color:var(--q1-muted);font-size:1rem}
.aq1 .q1-card strong{color:var(--q1-ink)}
.aq1 .q1-card .q1-hypothesis{color:var(--q1-ink);font-weight:600}
.aq1 .q1-visual{margin:0;padding-top:1.35rem}
.aq1 .q1-visual figcaption{margin:0 0 .45rem;color:var(--q1-muted);font-size:.875rem;line-height:1.5}
.aq1 .q1-timeline{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:clamp(.8rem,3vw,2.3rem)}
.aq1 .q1-timeline::before{position:absolute;z-index:-1;inset:50% 20% auto;border-top:1px solid var(--q1-soft);content:""}
.aq1 .q1-stage{display:grid;align-content:center;justify-items:start;gap:.15rem;min-height:4.3rem;padding:.65rem .8rem;border:1px solid var(--q1-rule);border-radius:4px;background:var(--q1-tint);line-height:1.4}
.aq1 .q1-stage:last-child{border-color:#e8c9d0;background:#f6e9ec}
.aq1 .q1-stage strong{font-size:.975rem}
.aq1 .q1-stage span{color:var(--q1-muted);font-size:.875rem}
.aq1 .q1-stock-chart{display:grid;align-content:center;gap:.7rem;min-height:4.3rem;padding:.7rem .85rem;border:1px solid var(--q1-rule);border-radius:4px;background:var(--q1-tint)}
.aq1 .q1-stock-row{display:grid;grid-template-columns:minmax(4.25rem,max-content) minmax(0,1fr);align-items:center;gap:.65rem}
.aq1 .q1-stock-row>span{color:var(--q1-muted);font-size:.875rem;line-height:1.4}
.aq1 .q1-stock-track{height:.6rem;overflow:hidden;border-radius:1rem;background:#efe5e7}
.aq1 .q1-stock-bar{display:block;width:var(--response-width);height:100%;border-radius:inherit;background:var(--q1-wine)}
.aq1 .q1-stock-row+.q1-stock-row .q1-stock-bar{background:#c56a7e}
.aq1 .q1-card .q1-decision{margin-top:auto;padding:.85rem 1rem;border-inline-start:3px solid var(--q1-wine);background:var(--q1-tint);color:var(--q1-ink)}
.aq1 .q1-finding-note+.q1-decision{margin-block-start:1rem}
.aq1 .q1-finding-note{margin-top:1rem;padding-top:.85rem;border-top:1px solid var(--q1-rule)}
.aq1 .q1-finding-note h4,.aq1 .q1-plain h3{margin:0;color:var(--q1-ink);font-size:1.05rem}
.aq1 .q1-finding-note p{font-size:.94rem}
.aq1 .q1-evidence{margin-top:clamp(1.85rem,4vw,3rem)}
.aq1 .q1-plain{min-width:0;padding:clamp(1rem,2.8vw,2rem);border:1px solid var(--q1-rule);border-radius:4px;background:#fff}
.aq1 .q1-plain h2{margin:0;color:var(--q1-ink);font-size:clamp(1.24rem,3vw,1.55rem);font-weight:750}
.aq1 .q1-plain>p{max-width:55rem;margin:.6rem 0 0;color:var(--q1-muted)}
.aq1 .q1-plain>:last-child{margin-bottom:0}
.aq1 .q1-plain>h3{margin-top:1.4rem}
.aq1 .q1-definitions{margin:1rem 0 1.5rem}
.aq1 .q1-definitions dt{color:var(--q1-ink);font-weight:650}
.aq1 .q1-definitions dd{margin:.2rem 0 .75rem;color:var(--q1-muted)}
.aq1 .q1-table-reading{max-width:56rem;margin:1.65rem 0 .4rem;padding-inline-start:.75rem;border-inline-start:2px solid var(--q1-soft);color:var(--q1-ink)}
.aq1 .q1-scenario-example{margin-bottom:.3rem;color:var(--q1-ink)!important}
.aq1 .q1-takeaway{border-inline-start:.25rem solid var(--q1-wine);background:var(--q1-tint)}
.aq1 .q1-takeaway p{color:var(--q1-muted)}
.aq1 .q1-takeaway strong{color:var(--q1-ink)}
.aq1 .q1-robust-grid,.aq1 .q1-model-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
.aq1 .q1-robust-card,.aq1 .q1-model-facet{min-width:0;margin:0;padding:clamp(1rem,2.2vw,1.55rem);border:1px solid var(--q1-rule);border-radius:4px;background:#fff}
.aq1 .q1-robust-title,.aq1 .q1-model-title{margin:0;color:var(--q1-ink);font-size:1.1rem;line-height:1.45}
.aq1 .q1-robust-summary,.aq1 .q1-model-subtitle{margin:.3rem 0 .9rem;color:var(--q1-muted);line-height:1.55;font-size:.94rem}
.aq1 .q1-plot-guide,.aq1 .q1-model-legend{margin:0 0 1rem;color:var(--q1-muted);font-size:.9rem}
.aq1 .q1-guide-interval,.aq1 .q1-legend-point,.aq1 .q1-guide-reference{position:relative;display:inline-block;vertical-align:middle;margin-right:.45em}
.aq1 .q1-guide-interval{width:1.4em;border-top:2px solid var(--q1-soft)}
.aq1 .q1-guide-interval::after,.aq1 .q1-legend-point{width:.52rem;height:.52rem;border-radius:50%;background:var(--q1-wine)}
.aq1 .q1-guide-interval::after{content:"";position:absolute;top:-1px;left:50%;transform:translate(-50%,-50%)}
.aq1 .q1-guide-reference{height:1em;border-left:1px dashed #8a8286}
.aq1 .q1-model-legend{display:flex;gap:.35rem 1.6rem;flex-wrap:wrap}
.aq1 .q1-legend-point.alternative{border-radius:0;background:#2877b0;transform:rotate(45deg)}
.aq1 .q1-model-facet:first-child{grid-row:span 2}
.aq1 .q1-model-chart{display:grid;gap:.55rem;font-size:.9rem}
.aq1 .q1-model-row,.aq1 .q1-model-axis{display:grid;grid-template-columns:minmax(4.5rem,24%) minmax(0,1fr);gap:.65rem;align-items:center}
.aq1 .q1-model-label{line-height:1.4;color:var(--q1-ink)}
.aq1 .q1-model-track{position:relative;height:2.2rem;background:#f7f3f1}
.aq1 .q1-model-zero{position:absolute;left:var(--zero);inset-block:0;border-left:1px solid #8a8286}
.aq1 .q1-model-mark{--mark-color:var(--q1-wine);position:absolute;inset:32% 0 auto}
.aq1 .q1-model-mark.alternative{--mark-color:#2877b0;top:70%}
.aq1 .q1-model-ci,.aq1 .q1-model-point{position:absolute;background:var(--mark-color)}
.aq1 .q1-model-ci{left:var(--lo);width:calc(var(--hi) - var(--lo));height:2px;transform:translateY(-50%)}
.aq1 .q1-model-point{left:var(--point);height:.55rem;width:.55rem;border-radius:50%;transform:translate(-50%,-50%)}
.aq1 .q1-model-mark.alternative .q1-model-point{border-radius:0;transform:translate(-50%,-50%) rotate(45deg)}
.aq1 .q1-model-axis-track{position:relative;grid-column:2;height:1.5rem;border-top:1px solid var(--q1-rule)}
.aq1 .q1-model-tick{position:absolute;left:var(--tick);transform:translateX(-50%);color:var(--q1-muted);font-size:.8rem;font-variant-numeric:tabular-nums}
.aq1 .q1-mini-coef{display:grid;gap:.5rem;font-size:.875rem;font-variant-numeric:tabular-nums}
.aq1 .q1-coef-row,.aq1 .q1-coef-axis{display:grid;grid-template-columns:minmax(7rem,26%) minmax(0,1fr) 3rem;align-items:center;gap:.6rem;min-width:0}
.aq1 .q1-coef-row>:first-child{overflow-wrap:anywhere;color:var(--q1-ink)}
.aq1 .q1-coef-row>:last-child{min-width:3rem;color:var(--q1-wine);font-weight:650;text-align:end}
.aq1 .q1-coef-track{position:relative;min-width:0;height:1.25rem;border-inline-start:1px solid #ddd3cf;border-radius:0 .2rem .2rem 0;background:#f7f3f1}
.aq1 .q1-coef-ref{position:absolute;inset:0 auto 0 var(--baseline);border-inline-start:1px dashed #8a8286}
.aq1 .q1-coef-interval{position:absolute;inset:50% auto auto var(--low);width:calc(var(--high) - var(--low));height:2px;transform:translateY(-50%);background:var(--q1-soft)}
.aq1 .q1-coef-dot{position:absolute;inset:50% auto auto var(--estimate);width:.63rem;height:.63rem;transform:translate(-50%,-50%);border-radius:50%;background:var(--q1-wine)}
.aq1 .q1-coef-axis-track{position:relative;grid-column:2;min-height:1.35rem;border-top:1px solid var(--q1-rule);color:var(--q1-muted);font-size:.8rem}
.aq1 .q1-coef-tick{position:absolute;inset:.13rem auto auto var(--tick);transform:translateX(-50%);white-space:nowrap}
.aq1 .q1-note{color:var(--q1-muted);font-size:.875rem;margin:.6rem 0 0}
.aq1 .q1-scenario-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) minmax(6rem,max-content);align-items:center;gap:.9rem 1.2rem;margin-top:1rem}
.aq1 .q1-scenario label{display:grid;gap:.35rem;color:var(--q1-muted);font-size:.875rem;font-weight:600}
.aq1 .q1-scenario select,.aq1 .q1-scenario input[type=range]{width:100%;min-width:0;min-height:2.5rem;margin:0}
.aq1 .q1-scenario select{padding:.4rem .55rem;color:var(--q1-muted);font-size:1rem;border:1px solid var(--q1-rule);border-radius:4px}
.aq1 .q1-scenario input[type=range]{accent-color:var(--q1-wine);padding:0;border:0}
.aq1 .q1-scenario output{color:var(--q1-wine);font-size:1.05rem;font-weight:700;font-variant-numeric:tabular-nums}
.aq1 .q1-scenario-result{margin:0;color:var(--q1-muted)}
.aq1 .q1-table-scroll{margin:.6rem 0 1.1rem;border:1px solid var(--q1-rule);border-radius:4px;overflow-x:auto}
.aq1 .q1-table-scroll table{width:100%;min-width:41rem;border-collapse:collapse;font-size:.875rem;font-variant-numeric:tabular-nums}
.aq1 .q1-table-scroll caption{padding:.6rem .75rem;color:var(--q1-ink);font-size:.95rem;font-weight:700;text-align:start}
.aq1 .q1-table-scroll :is(th,td){padding:.55rem .68rem;border-top:1px solid var(--q1-rule);text-align:start}
.aq1 .q1-table-scroll th{color:var(--q1-ink);background:#faf6f5;font-weight:650;white-space:nowrap}
.aq1 .q1-table-scroll td{color:#3d3a3c}
.aq1 .q1-formula{padding:.65rem .8rem;border-radius:4px;background:var(--q1-tint);color:var(--q1-ink)!important;overflow-wrap:anywhere}
.aq1 .q1-footer{display:flex;align-items:center;gap:20px;padding:22px 0 4px;margin-top:30px;border-top:1px solid var(--q1-rule);font-size:.875rem;color:#8a8286}
.aq1 .q1-footer>span:nth-child(2){margin-left:auto}
@media(max-width:46rem){.aq1 .q1-eyebrow:before,.aq1 .q1-eyebrow:after{display:none}.aq1 .q1-eyebrow{letter-spacing:1px}.aq1 .q1-model-facet:first-child{grid-row:auto}.aq1 .q1-findings,.aq1 .q1-robust-grid,.aq1 .q1-model-grid{grid-template-columns:1fr}.aq1 .q1-hero{padding:16px 16px 22px}.aq1 .q1-hero-meta{flex-wrap:wrap}.aq1 .q1-footer{align-items:flex-start;flex-direction:column;gap:.3rem}.aq1 .q1-footer>span:nth-child(2){margin-left:0}}
@media(max-width:34rem){.aq1 .q1-scenario-controls{grid-template-columns:1fr}.aq1 .q1-coef-row{grid-template-columns:minmax(0,1fr) max-content;grid-template-areas:"label value" "track track";gap:.2rem .6rem}.aq1 .q1-coef-row>:first-child{grid-area:label}.aq1 .q1-coef-row>:last-child{grid-area:value}.aq1 .q1-coef-track{grid-area:track}.aq1 .q1-coef-axis{grid-template-columns:minmax(0,1fr)}.aq1 .q1-coef-axis-track{grid-column:1}.aq1 .q1-eyebrow:before,.aq1 .q1-eyebrow:after{width:16px;margin:0 8px}}
</style>
