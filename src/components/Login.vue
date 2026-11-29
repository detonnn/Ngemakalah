<script setup>
import {ref} from 'vue'
import {api,saveSession,saveName,deviceId} from '../lib/auth.js'
import {auth,ui} from '../store.js'
const name=ref(localStorage.getItem('nk_name')||'')
const pwd=ref(''),adminMode=ref(false),busy=ref(false),err=ref('')
function submit(){
  err.value=''
  if(adminMode.value){
    busy.value=true
    api('/api/session',{method:'POST',body:{adminPassword:pwd.value}})
      .then(d=>{saveSession(d);auth.name=d.name;auth.admin=d.admin;ui.view='admin'})
      .catch(e=>{err.value=e.message})
      .finally(()=>{busy.value=false})
    return
  }
  const n=name.value.trim()
  if(!n){err.value='Isi nama dulu.';return}
  busy.value=true
  api('/api/session',{method:'POST',body:{name:n,deviceId:deviceId()}})
    .then(d=>{saveSession(d);saveName(n);auth.name=d.name;auth.admin=false;ui.view='app'})
    .catch(e=>{err.value=e.message})
    .finally(()=>{busy.value=false})
}
</script>
<template>
<main class="min-h-screen grid place-items-center px-6 py-10">
  <div class="w-full max-w-sm">
    <h1 class="wordmark text-center text-4xl mb-1">ngemakalah</h1>
    <p class="rule mx-auto"></p>
    <h2 class="step-h text-center">{{adminMode?'Masuk admin':'Mulai menyusun'}}</h2>
    <p class="step-p text-center">{{adminMode?'Admin bisa menyusun tanpa batas dan melihat riwayat semua user.':'Cukup nama — 1 dokumen per 24 jam per perangkat.'}}</p>
    <form class="grid gap-3" @submit.prevent="submit">
      <template v-if="!adminMode">
        <label class="lbl">Nama kamu
          <input v-model="name" class="fld" maxlength="40" autocomplete="name" placeholder="Nama">
        </label>
      </template>
      <template v-else>
        <label class="lbl">Password admin
          <input v-model="pwd" class="fld" type="password" autocomplete="current-password" placeholder="Password">
        </label>
      </template>
      <button type="submit" class="btn-pri" :disabled="busy">{{busy?'Tunggu…':(adminMode?'Masuk':'Lanjut')}}</button>
      <p role="alert" class="text-[13px] text-err" :class="err?'':'invisible'">{{err||'-'}}</p>
    </form>
    <button type="button" class="lnk text-[13px] mx-auto block mt-2" @click="adminMode=!adminMode;err=''">{{adminMode?'Masuk sebagai user':'Masuk sebagai admin'}}</button>
  </div>
</main>
</template>
