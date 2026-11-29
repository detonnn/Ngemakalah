<script setup>
import {S} from '../store.js'
</script>
<template><div>
<h2 class="step-h">Topik</h2>
<p class="step-p">Ceritakan topik keseluruhan. Ini jadi judul dan bahan untuk menyusun isi.</p>
<label class="lbl">Judul / topik<textarea class="fld" rows="3" v-model="S.topic" :placeholder="S.type==='laprak'?'Contoh: Pertemuan 17 Array Satu Dimensi':'Contoh: Dampak Media Sosial terhadap Remaja'"></textarea></label>
</div></template>
