<script setup>
import {S,CF,rd} from '../store.js'
async function setLogo(e){const f=e.target.files[0];if(f)S.logo=await rd(f)}
</script>
<template><div>
<h2 class="step-h">Halaman sampul</h2>
<p class="step-p">Isi data kamu. Kolom kosong tampil sebagai placeholder di kertas.</p>
<div class="grid grid-cols-2 gap-x-3">
          <label v-for="[k,l] in CF" :key="k" class="lbl">{{l}}<input class="fld" v-model="S.c[k]" autocomplete="off"></label>
        </div>
        <label class="lbl"><input type="checkbox" v-model="S.useLogo"> Tambahkan logo di tengah sampul</label>
        <template v-if="S.useLogo"><label class="lbl">File logo<input class="fld" type="file" accept="image/*" @change="setLogo"></label>
        <label class="lbl">Ukuran logo: {{S.logoCm}} cm<input class="w-full" type="range" min="1" max="8" step="0.5" v-model.number="S.logoCm"></label></template>
</div></template>
