<script setup>
import {ref,onMounted,watch} from 'vue'
const props=defineProps({modelValue:String,ph:String})
const emit=defineEmits(['update:modelValue'])
const el=ref(null)
onMounted(()=>{el.value.innerText=props.modelValue})
watch(()=>props.modelValue,v=>{if(el.value&&el.value.innerText!==v)el.value.innerText=v})
</script>
<template>
  <div ref="el" class="p" contenteditable="plaintext-only" :data-ph="ph" @input="emit('update:modelValue',el.innerText)"></div>
</template>
