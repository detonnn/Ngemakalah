<script setup>
import {computed} from 'vue'
import {S,newSoal,rd} from '../store.js'
const L=computed(()=>S.type==='laprak')
async function addImgs(q,e){for(const f of e.target.files)q.imgs.push(await rd(f));e.target.value=''}
</script>
<template><div>
<h2 class="step-h">{{L?'Soal / percobaan':'Sub-bab pembahasan'}}</h2>
<p class="step-p">{{L?'Tambahkan tiap soal dengan source code dan screenshot output. Isi penjelasannya nanti disusun otomatis.':'Tulis judul tiap sub-bab dan poin yang mau dibahas.'}}</p>
<div v-for="(q,i) in S.soal" :key="q.id" class="border border-line rounded-sm p-3 mb-2.5">
          <div class="flex justify-between mb-2"><b>{{L?'Soal':'Sub-bab'}} {{i+1}}</b><button v-if="S.soal.length>1" type="button" class="lnk" @click="S.soal.splice(i,1)">Hapus</button></div>
          <label class="lbl">Judul<input class="fld" v-model="q.j"></label>
          <label class="lbl">{{L?'Studi kasus':'Poin yang dibahas'}}<textarea class="fld" rows="2" v-model="q.d"></textarea></label>
          <template v-if="L">
            <label class="lbl">Source code<textarea class="fld font-mono text-[13px]" rows="4" spellcheck="false" v-model="q.code"></textarea></label>
            <label class="lbl">Screenshot output<input class="fld" type="file" accept="image/*" multiple @change="addImgs(q,$event)"></label>
            <div v-if="q.imgs.length" class="flex justify-between text-[13px]"><span>{{q.imgs.length}} gambar terpasang</span><button type="button" class="lnk" @click="q.imgs=[]">Kosongkan</button></div>
          </template>
        </div>
        <button type="button" class="btn" @click="S.soal.push(newSoal())">Tambah</button>
</div></template>
