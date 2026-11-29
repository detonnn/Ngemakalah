<script setup>
import {ref} from 'vue'
import {ui,auth} from '../store.js'
import {runGen} from '../lib/generate.js'
import {api,localName,deviceId} from '../lib/auth.js'
import {exportDocx} from '../lib/docx.js'
import Paper from './Paper.vue'
const dlBusy=ref(false),err=ref('')
const doPrint=()=>window.print()
const zoomBy=d=>{ui.zoom=Math.min(2,Math.max(0.3,+(ui.zoom+d).toFixed(2)))}
async function dl(){
  dlBusy.value=true;err.value=''
  try{
    await exportDocx()
    await api('/api/history',{method:'POST',body:{id:ui.genId,user:auth.name||localName(),deviceId:deviceId()}})
    ui.msg='Selesai dan tercatat di dashboard admin.'
  }catch(e){err.value='Gagal menyelesaikan: '+e.message}
  dlBusy.value=false
}
function regen(){if(confirm('Isi yang sudah kamu edit di kertas akan ditimpa. Lanjut?'))runGen()}
</script>
<template><div>
  <div class="print:hidden mb-5">
    <h2 class="step-h">Hasil</h2>
    <p class="step-p !mb-3">Klik teks di kertas untuk mengedit langsung. Mau ubah data lain? Pilih langkahnya di atas.</p>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn-pri" :disabled="dlBusy||ui.gen||!ui.done" @click="dl">Unduh DOCX</button>
      <button type="button" class="btn" @click="doPrint">Simpan PDF</button>
      <button type="button" class="btn" :disabled="ui.gen" @click="regen">Susun ulang isi</button>
    </div>
    <div class="flex items-center gap-2 text-[13px] mt-2">
      <button type="button" class="btn" aria-label="Perkecil" :disabled="ui.zoom<=0.3" @click="zoomBy(-0.1)">−</button>
      <span class="text-mute w-12 text-center">{{Math.round(ui.zoom*100)}}%</span>
      <button type="button" class="btn" aria-label="Perbesar" :disabled="ui.zoom>=2" @click="zoomBy(0.1)">+</button>
      <button type="button" class="lnk" @click="ui.zoom=1">Ukuran asli</button>
    </div>
    <p role="status" aria-live="polite" class="text-[13px] mt-2 min-h-5" :class="(ui.err||err)?'text-err':'text-mute'">{{ui.gen?'Menyusun isi…':(err||ui.msg)}}</p>
    <p class="text-[13px] text-mute">PDF lewat dialog cetak: pilih "Simpan sebagai PDF" dan matikan "Headers and footers". Nomor daftar isi mengikuti page break tiap bab — cek ulang kalau isi sangat panjang.</p>
  </div>
  <Paper :scale="ui.zoom"/>
</div></template>
