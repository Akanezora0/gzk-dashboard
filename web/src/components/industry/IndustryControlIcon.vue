<script setup>
defineProps({name:{type:String,required:true}})
const paths={left:'M19 12H5m7-7-7 7 7 7',right:'M5 12h14m-7-7 7 7-7 7',close:'m6 6 12 12M18 6 6 18'}
</script>
<template><svg class="industry-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path :d="paths[name]"/></svg></template>
<style scoped>
.industry-control-icon{display:block;flex:none;width:18px;height:18px;pointer-events:none}
</style>
