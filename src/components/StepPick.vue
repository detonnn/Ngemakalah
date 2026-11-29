<script setup>
import {S,ui,go} from '../store.js'
const first=!ui.intro
const pick=t=>{S.type=t;ui.intro=true;go(1)}
</script>
<template>
<main class="min-h-screen grid place-items-center px-6 py-10">
  <div class="w-full max-w-2xl text-center" :class="{anim:first}">
    <h1 class="wm" aria-label="ngemakalah"><span v-for="(c,i) in 'ngemakalah'" :key="i" :style="{'--i':i}" aria-hidden="true">{{c}}</span></h1>
    <div class="rule"></div>
    <p class="q text-mute">Mau bikin apa hari ini?</p>
    <div class="cards grid sm:grid-cols-2 gap-3 mt-6 text-left">
      <button type="button" class="pick" @click="pick('laprak')"><b>Laporan praktikum</b><span>Tujuan, teori, pelaksanaan dengan source code dan screenshot, kesimpulan.</span></button>
      <button type="button" class="pick" @click="pick('makalah')"><b>Makalah</b><span>BAB I-III, pembahasan per sub-bab, daftar pustaka.</span></button>
    </div>
  </div>
</main>
</template>
