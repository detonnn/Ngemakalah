<script setup>
import {ref} from 'vue'
import {FM,FONTS,PRESETS} from '../store.js'
const preset=ref('umum'),KEY='fmt-saya',saved=ref(false)
try{saved.value=!!localStorage.getItem(KEY)}catch{}
function applyPreset(){if(preset.value==='saya'){try{Object.assign(FM,JSON.parse(localStorage.getItem(KEY)))}catch{}}else Object.assign(FM,PRESETS[preset.value])}
function savePreset(){try{localStorage.setItem(KEY,JSON.stringify(FM));saved.value=true;preset.value='saya'}catch{}}
</script>
<template><div>
<h2 class="step-h">Format dokumen</h2>
<p class="step-p">Sesuaikan dengan aturan dosen. Preview di kanan ikut berubah.</p>
<label class="lbl">Preset
          <select class="fld" v-model="preset" @change="applyPreset"><option value="umum">Standar umum (A4, spasi 1,5)</option><option value="contoh">Mirip contoh laprak (Letter)</option><option v-if="saved" value="saya">Format saya</option></select></label>
        <div class="grid grid-cols-2 gap-x-3">
          <label class="lbl">Font<select class="fld" v-model="FM.font"><option v-for="f in FONTS" :key="f[0]">{{f[0]}}</option></select></label>
          <label class="lbl">Ukuran teks (pt)<input class="fld" type="number" min="8" max="20" step="0.5" v-model.number="FM.size"></label>
          <label class="lbl">Ukuran source code (pt)<input class="fld" type="number" min="6" max="14" step="0.5" v-model.number="FM.code"></label>
          <label class="lbl">Spasi baris<input class="fld" type="number" min="1" max="3" step="0.05" v-model.number="FM.line"></label>
          <label class="lbl">Jarak paragraf (pt)<input class="fld" type="number" min="0" max="24" v-model.number="FM.after"></label>
          <label class="lbl">Indent paragraf (cm)<input class="fld" type="number" min="0" max="3" step="0.01" v-model.number="FM.indent"></label>
          <label class="lbl">Rata teks<select class="fld" v-model="FM.align"><option value="justify">Kiri-kanan</option><option value="left">Kiri</option></select></label>
          <label class="lbl">Kertas<select class="fld" v-model="FM.paper"><option>A4</option><option>Letter</option></select></label>
        </div>
        <p class="text-[13px] text-mute mb-1.5">Margin (cm)</p>
        <div class="grid grid-cols-4 gap-x-2">
          <label class="lbl">Atas<input class="fld" type="number" min="0" step="0.1" v-model.number="FM.mt"></label>
          <label class="lbl">Bawah<input class="fld" type="number" min="0" step="0.1" v-model.number="FM.mb"></label>
          <label class="lbl">Kiri<input class="fld" type="number" min="0" step="0.1" v-model.number="FM.ml"></label>
          <label class="lbl">Kanan<input class="fld" type="number" min="0" step="0.1" v-model.number="FM.mr"></label>
        </div>
        <div class="grid grid-cols-2 gap-x-3">
          <label class="lbl">Nomor halaman<select class="fld" v-model="FM.pageNum"><option value="bc">Bawah tengah</option><option value="br">Bawah kanan</option><option value="none">Tanpa nomor</option></select></label>
          <label class="lbl">Mulai nomor dari<select class="fld" v-model="FM.numFrom"><option value="cover">Sampul (tampil mulai hal. 2)</option><option value="isi">Halaman isi = 1</option></select></label>
        </div>
        <button type="button" class="btn" @click="savePreset">Simpan sebagai Format saya</button>
</div></template>
