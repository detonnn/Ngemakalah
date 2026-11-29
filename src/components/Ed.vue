<script setup>
import {ref,onMounted,watch} from 'vue'
const props=defineProps({modelValue:String,ph:String})
const emit=defineEmits(['update:modelValue'])
const el=ref(null)
onMounted(()=>{el.value.textContent=props.modelValue})
watch(()=>props.modelValue,v=>{if(el.value&&el.value.textContent!==v)el.value.textContent=v})
</script>
<template>
  <div ref="el" class="p" contenteditable="plaintext-only" :data-ph="ph" @input="emit('update:modelValue',el.textContent)"></div>
</template>
