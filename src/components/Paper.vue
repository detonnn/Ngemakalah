<script setup>
import {computed} from 'vue'
import {S,LBL,FM,FONTS,PAPER} from '../store.js'
import {model} from '../lib/model.js'
import Ed from './Ed.vue'
const props=defineProps({scale:{type:Number,default:1},coverOnly:Boolean})
const blocks=computed(()=>model())
const pages=computed(()=>{
  const out=[];let cur=null
  for(const b of blocks.value){if(b.pb||!cur){cur=[];out.push(cur)}cur.push(b)}
  return out
})
const L=computed(()=>S.type==='laprak')
const F=k=>S.c[k]||`[${LBL[k]}]`
const sty=computed(()=>({'--ff':`"${FM.font}",${FONTS.find(f=>f[0]===FM.font)?.[1]||'serif'}`,'--fs':FM.size+'pt','--code':FM.code+'pt','--lh':FM.line,'--af':FM.after+'pt','--ind':FM.indent+'cm','--al':FM.align,'--ph':PAPER[FM.paper].h+'cm',width:PAPER[FM.paper].cm+'cm',zoom:props.scale,padding:`${FM.mt}cm ${FM.mr}cm ${FM.mb}cm ${FM.ml}cm`}))
const setP=(b,v)=>{if(b.k)S.sec[b.k]=v;else S.soal[b.i].t=v}
</script>
<template>
  <div class="overflow-x-auto"><div class="paper" :style="sty">
    <section class="cover">
      <h1>{{L?'LAPORAN PRAKTIKUM':'MAKALAH'}}</h1>
      <p v-if="!L" class="t" :class="{ph:!S.topic}">{{S.topic||'[Judul makalah]'}}</p>
      <p class="t u" :class="{ph:!S.c.matkul}">{{F('matkul')}}</p>
      <p :class="{ph:!S.c.dosen}">Dosen Pengampu: {{F('dosen')}}</p>
      <img v-if="S.useLogo&&S.logo" class="logo" :style="{width:S.logoCm+'cm'}" :src="S.logo" alt="Logo">
      <br v-else>
      <p>Disusun oleh:</p>
      <table>
        <tr><td>Nama</td><td>:</td><td :class="{ph:!S.c.nama}">{{F('nama')}}</td></tr>
        <tr><td>Kelas</td><td>:</td><td :class="{ph:!S.c.kelas}">{{F('kelas')}}</td></tr>
        <tr><td>NIM</td><td>:</td><td :class="{ph:!S.c.nim}">{{F('nim')}}</td></tr>
      </table>
      <p class="t u" :class="{ph:!S.c.prodi}">{{F('prodi')}}</p>
      <p class="t u" :class="{ph:!S.c.fakultas}">{{F('fakultas')}}</p>
      <p class="t u" :class="{ph:!S.c.univ}">{{F('univ')}}</p>
      <p class="t u" :class="{ph:!S.c.tahun}">Tahun {{F('tahun')}}</p>
    </section>
  </div>
  <template v-if="!coverOnly"><div v-for="(pg,pi) in pages" :key="pi" class="paper" :style="sty"><template v-for="(b,n) in pg" :key="n">
      <h2 v-if="b.t==='c'" class="c" :class="{pb:b.pb}">{{b.x}}</h2>
      <h3 v-else-if="b.t==='h1'" class="h1">{{b.x}}</h3>
      <h4 v-else-if="b.t==='h2'" class="h2">{{b.x}}</h4>
      <p v-else-if="b.t==='b'" class="lead"><b>{{b.x}}</b></p>
      <div v-else-if="b.t==='s'" class="s" :style="b.al==='r'?'text-align:right':'text-align:var(--al)'">{{b.x}}</div>
      <div v-else-if="b.t==='r'" class="r">{{b.x}}</div>
      <div v-else-if="b.t==='toc'" class="toc"><span>{{b.x}}</span><span class="dots"></span><span>{{b.page}}</span></div>
      <pre v-else-if="b.t==='code'">{{b.x}}</pre>
      <figure v-else-if="b.t==='img'"><img :src="b.src" :alt="'Gambar '+b.n"><figcaption>Gambar {{b.n}}. {{b.cap}}</figcaption></figure>
      <Ed v-else-if="b.t==='p'" :model-value="b.x" :ph="b.ph||'Klik untuk menulis'" @update:model-value="setP(b,$event)"/>
    </template></div></template>
  </div>
</template>
