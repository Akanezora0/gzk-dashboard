<script setup>
import {ref,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import * as echarts from 'echarts/core'
import {BarChart,LineChart,ScatterChart,CustomChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,LegendComponent,MarkLineComponent,DataZoomComponent} from 'echarts/components'
import {SVGRenderer} from 'echarts/renderers'
echarts.use([BarChart,LineChart,ScatterChart,CustomChart,GridComponent,TooltipComponent,LegendComponent,MarkLineComponent,DataZoomComponent,SVGRenderer])
const props=defineProps({option:Object,height:{type:Number,default:260},label:String})
const el=ref(null)
let chart,observer,frame
function draw(){if(chart&&props.option)chart.setOption({...props.option,animation:!matchMedia('(prefers-reduced-motion: reduce)').matches},{notMerge:true})}
onMounted(()=>{chart=echarts.init(el.value,null,{renderer:'svg'});draw();observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>chart?.resize())});observer.observe(el.value)})
watch(()=>props.option,()=>nextTick(draw))
onBeforeUnmount(()=>{observer?.disconnect();cancelAnimationFrame(frame);chart?.dispose()})
</script>
<template><div ref="el" class="policy-chart" :style="{height:height+'px'}" role="img" :aria-label="label" tabindex="0"/></template>
<style scoped>.policy-chart{width:100%;min-width:0;touch-action:pan-y}.policy-chart:focus-visible{outline:2px solid #a21535;outline-offset:3px;border-radius:4px}</style>
