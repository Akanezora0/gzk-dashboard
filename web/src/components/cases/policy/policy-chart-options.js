const colors=['#a21535','#506f84','#c9a26a']
let pending
export function loadPolicyCharts(){
 if(!pending)pending=fetch('/policy-cases/data/interactive-charts.json').then(r=>{if(!r.ok)throw new Error('图表数据加载失败');return r.json()}).then(d=>d.charts).catch(e=>{pending=null;throw e})
 return pending
}
const fmt=v=>v==null?'—':Number(v).toLocaleString('zh-CN',{maximumFractionDigits:3})
const base=()=>({color:colors,textStyle:{fontFamily:'system-ui,Microsoft YaHei,sans-serif',color:'#4b4649'},grid:{left:48,right:38,top:52,bottom:34},legend:{top:4,itemWidth:16,itemHeight:8,textStyle:{color:'#6a6468',fontSize:11}},tooltip:{trigger:'axis',confine:true,backgroundColor:'#fff',borderColor:'#e6dfdb',textStyle:{color:'#4b4649',fontSize:12},axisPointer:{type:'line',lineStyle:{color:'#caa4ae'}},valueFormatter:fmt},animationDuration:450})
function time(years,series,unit='',rightUnit){
 const o=base();o.xAxis={type:'category',data:years,axisLine:{lineStyle:{color:'#ded7d4'}},axisTick:{show:false},axisLabel:{fontSize:10,color:'#8a8286'}}
 const axis=name=>({type:'value',name,nameTextStyle:{color:'#8a8286',fontSize:10},axisLabel:{fontSize:10,color:'#8a8286'},splitLine:{lineStyle:{color:'#f0e9e6'}},axisLine:{show:false}})
 o.yAxis=rightUnit?[axis(unit),{...axis(rightUnit),splitLine:{show:false}}]:axis(unit)
 o.series=series.map(s=>({symbolSize:5,showSymbol:true,barMaxWidth:22,lineStyle:{width:2},emphasis:{focus:'series'},...s}))
 o.tooltip.formatter=items=>`${items[0].axisValue}年<br>`+items.map(p=>{const s=series[p.seriesIndex],i=p.dataIndex;return `${p.marker}${p.seriesName}：${fmt(p.value)}${s.unit||''}${s.raw?`<br>　原始数量：${fmt(s.raw[i])}${s.rawUnit||'件'}`:''}`}).join('<br>')
 return o
}
export function coefficientOption(rows){
 const o=base();o.grid={left:92,right:28,top:24,bottom:40};o.legend=undefined
 o.xAxis={type:'value',name:'系数与95%置信区间',nameLocation:'middle',nameGap:27,splitLine:{lineStyle:{color:'#f0e9e6'}},axisLabel:{fontSize:11},min:0}
 o.yAxis={type:'category',data:rows.map(r=>r.name),inverse:true,axisLine:{show:false},axisTick:{show:false},axisLabel:{color:'#4b4649',fontSize:12}}
 o.tooltip={...o.tooltip,trigger:'item',formatter:p=>{const r=rows[p.dataIndex];return `<b>${r.name}</b><br>系数：${r.value.toFixed(3)}<br>95%置信区间：[${r.lower.toFixed(3)}, ${r.upper.toFixed(3)}]<br>观测数：${fmt(r.n)}`}}
 o.series=[{type:'custom',data:rows.map((r,i)=>[r.value,i,r.lower,r.upper]),renderItem:(params,api)=>{const y=api.value(1),l=api.coord([api.value(2),y]),r=api.coord([api.value(3),y]),m=api.coord([api.value(0),y]);return {type:'group',children:[{type:'line',shape:{x1:l[0],y1:l[1],x2:r[0],y2:r[1]},style:{stroke:colors[0],lineWidth:2}},... [l,r].map(p=>({type:'line',shape:{x1:p[0],y1:p[1]-5,x2:p[0],y2:p[1]+5},style:{stroke:colors[0],lineWidth:2}})),{type:'circle',shape:{cx:m[0],cy:m[1],r:5},style:{fill:colors[0],stroke:'#fff',lineWidth:1.5}}]}},encode:{x:[0,2,3],y:1},emphasis:{itemStyle:{shadowBlur:8,shadowColor:'#d9b3bd'}}}]
 return o
}
export function provinceOption(rows,unit){
 const o=base();o.grid={left:70,right:56,top:10,bottom:30};o.legend=undefined
 o.xAxis={type:'value',splitLine:{lineStyle:{color:'#f0e9e6'}},axisLabel:{fontSize:11,color:'#8a8286'}}
 o.yAxis={type:'category',inverse:true,data:rows.map(r=>r.province),axisLine:{show:false},axisTick:{show:false},axisLabel:{color:'#4b4649',fontSize:12}}
 o.series=[{name:unit==='篇'?'累计政策':'年度专利',type:'bar',barMaxWidth:12,itemStyle:{color:unit==='篇'?colors[0]:colors[1],borderRadius:[0,3,3,0]},data:rows.map(r=>r.value),label:{show:true,position:'right',color:'#6a6468',formatter:p=>fmt(p.value)}}]
 o.tooltip.formatter=ps=>{const p=ps[0],r=rows[p.dataIndex];return `${r.province}<br>${p.marker}${fmt(r.value)}${unit}<br>样本份额：${(r.share*100).toFixed(2)}%`}
 return o
}
export function compositionOption(parts){
 const o=base(),total=parts.reduce((a,c)=>a+c[1],0);o.grid={left:6,right:6,top:12,bottom:45}
 o.xAxis={type:'value',show:false,max:total};o.yAxis={type:'category',show:false,data:['专利']}
 o.legend={...o.legend,top:undefined,bottom:0};o.tooltip.trigger='item'
 o.tooltip.formatter=p=>`${p.marker}${p.seriesName}<br>${fmt(p.value)}件 · ${(p.value/total*100).toFixed(2)}%`
 o.series=parts.map(c=>({name:c[0],type:'bar',stack:'patents',barWidth:22,data:[c[1]],itemStyle:{color:c[2]},emphasis:{focus:'series'}}))
 return o
}
export function panelsFor(name,data){
 const d=data?.[name];if(!d)return []
 if(Array.isArray(d))return [{title:'',option:coefficientOption(d),height:Math.max(240,d.length*65)}]
 const {years,series:s}=d
 if(name==='policy-evolution')return [
  {title:'累计政策数量',option:time(years,[{name:'累计政策',type:'bar',data:s.a.y,unit:'篇'}],'篇')},
  {title:'年度新增政策与篇均评分',option:time(years,[{name:'新增政策',type:'bar',data:s.b.policyNew,unit:'篇'},{name:'篇均评分',type:'line',yAxisIndex:1,data:s.b.meanScore,unit:'分/篇'}],'篇','分/篇')}]
 if(name==='diffusion-patents')return [
  {title:'政策覆盖',option:time(years,[{name:'首次出台政策城市',type:'bar',data:s.a.firstCities,unit:'个'},{name:'覆盖率',type:'line',data:s.a.coverageShare.map(x=>x*100),yAxisIndex:1,unit:'%'}],'个','%')},
  {title:'年度专利总量',option:time(years,[{name:'专利总量 ln(1+x)',type:'line',data:s.b.y,raw:s.b.rawCounts}],'ln(1+x)')},
  {title:'分组城市专利均值',option:time(years,[{name:'已有政策',type:'line',data:s.c.covered.y,raw:s.c.covered.rawPatentMeans,rawUnit:'件/城市'},{name:'尚无政策',type:'line',data:s.c.uncovered.y,raw:s.c.uncovered.rawPatentMeans,rawUnit:'件/城市'}],'ln(1+均值)')}]
 if(name==='chain-trends')return ['a','b'].map((k,i)=>({title:i?'分段专利年度总量':'分段累计政策篇数',option:time(years,['upstream','midstream','downstream'].map((key,j)=>({name:['上游','中游','下游'][j],type:'line',data:s[k][key],itemStyle:{color:['#506f84','#c9a26a','#a21535'][j]},raw:i?s.b['raw'+key[0].toUpperCase()+key.slice(1)]:null,unit:i?'':'篇'})),i?'ln(1+x)':'篇')}))
 return []
}
