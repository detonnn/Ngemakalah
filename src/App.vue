<script setup>
import {computed,watchEffect,onMounted} from 'vue'
import {S,FM,PAPER,ui,auth,go,resetDoc} from './store.js'
import {api,clearSession,getToken} from './lib/auth.js'
import {runGen} from './lib/generate.js'
import Login from './components/Login.vue'
import Admin from './components/Admin.vue'
import StepPick from './components/StepPick.vue'
import StepCover from './components/StepCover.vue'
import StepTopic from './components/StepTopic.vue'
import StepSoal from './components/StepSoal.vue'
import StepFormat from './components/StepFormat.vue'
import StepResult from './components/StepResult.vue'
import Paper from './components/Paper.vue'
onMounted(async()=>{
  if(getToken()){
    try{const me=await api('/api/session');auth.name=me.name;auth.admin=me.admin}
    catch{clearSession()}
  }
  if(!getToken()){auth.name='';auth.admin=false}
  auth.ready=true
})
const STEPS=['Jenis','Sampul','Topik','Soal','Format','Hasil']
const comps=[StepPick,StepCover,StepTopic,StepSoal,StepFormat,StepResult]
const canNext=computed(()=>ui.step!==2||!!S.topic.trim())
function next(){
  if(ui.step===4){go(5);if(!ui.done)runGen()}
  else go(ui.step+1)
}
function switchAccount(){
  api('/api/session',{method:'DELETE'}).catch(()=>{})
  clearSession();auth.name='';auth.admin=false;resetDoc()
  ui.view='app';ui.step=0;ui.max=0;ui.done=false;ui.genId=''
}
const ps=document.createElement('style');document.head.append(ps)
watchEffect(()=>{const n=`{content:counter(page);font-family:"${FM.font}";font-size:${FM.size}pt}`,z='{content:none}'
  ps.textContent=`@page{size:${PAPER[FM.paper].css};margin:${FM.mt}cm ${FM.mr}cm ${FM.mb}cm ${FM.ml}cm;@bottom-center${FM.pageNum==='bc'?n:z}@bottom-right${FM.pageNum==='br'?n:z}}@page :first{@bottom-center{content:none}@bottom-right{content:none}}`})
</script>
<template>
<div class="min-h-screen bg-page text-ink">
  <p v-if="!auth.ready" class="p-10 text-center text-mute">Memuat…</p>
  <Login v-else-if="!auth.name"/>
  <Admin v-else-if="ui.view==='admin'"/>
  <template v-else>
  <button type="button" class="fixed bottom-4 right-4 z-20 print:hidden text-[13px] bg-white border border-line rounded-sm px-3 py-2 shadow-sm" @click="switchAccount">Ganti akun</button>
  <header v-if="ui.step>0" class="print:hidden sticky top-0 z-10 bg-page/90 backdrop-blur border-b border-line">
    <div class="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
      <button type="button" class="wordmark text-xl" @click="go(0)">ngemakalah</button>
      <button v-if="auth.admin" type="button" class="lnk text-[13px] whitespace-nowrap" @click="ui.view='admin'">Dashboard admin</button>
      <nav aria-label="Langkah" class="flex gap-1 overflow-x-auto text-[13px]">
        <button v-for="(s,i) in STEPS" :key="s" type="button" :disabled="i>ui.max" :aria-current="i===ui.step?'step':undefined" @click="go(i)"
          class="px-2.5 py-1.5 rounded-sm whitespace-nowrap disabled:text-mute disabled:opacity-60 disabled:cursor-default"
          :class="i===ui.step?'bg-ink text-white':'hover:bg-black/5'">{{i+1}}. {{s}}</button>
      </nav>
    </div>
  </header>
  <Transition name="step" mode="out-in">
    <StepPick v-if="ui.step===0"/>
    <main v-else :key="ui.step" class="mx-auto max-w-6xl px-4 py-8 print:p-0 print:max-w-none">
      <div :class="ui.step===5?'':'grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px]'">
        <section class="min-w-0" :class="ui.step===5?'':'max-w-xl'">
          <component :is="comps[ui.step]"/>
          <div v-if="ui.step!==5" class="flex flex-wrap gap-2 mt-8">
            <button type="button" class="btn" @click="go(ui.step-1)">Kembali</button>
            <button type="button" class="btn-pri" :disabled="!canNext" @click="next">{{ui.step===4?(ui.done?'Lihat hasil':'Susun dokumen'):'Lanjut'}}</button>
            <button v-if="ui.done&&ui.step<4" type="button" class="btn" @click="go(5)">Ke hasil</button>
          </div>
          <p v-if="ui.step===2&&!canNext" class="text-[13px] text-mute mt-2">Isi topik dulu untuk lanjut.</p>
        </section>
        <aside v-if="ui.step!==5" class="block lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-7rem)] overflow-y-auto"><Paper :scale="0.5" :cover-only="ui.step===1"/></aside>
      </div>
    </main>
  </Transition>
  </template>
</div>
</template>
