import {reactive} from 'vue'
export const CF=[['matkul','Mata kuliah'],['dosen','Dosen pengampu'],['nama','Nama'],['kelas','Kelas'],['nim','NIM'],['prodi','Program studi'],['fakultas','Fakultas'],['univ','Universitas'],['tahun','Tahun'],['kota','Kota']]
export const LBL=Object.fromEntries(CF)
let n=0
export const newSoal=()=>({id:++n,j:'',d:'',code:'',imgs:[],t:''})
export const S=reactive({type:'laprak',c:{},logo:null,useLogo:false,topic:'',soal:[newSoal()],sec:{},logoCm:3})
export const tgl=()=>new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})
export const rd=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)})

export const FONTS=[['Times New Roman','serif'],['Arial','sans-serif'],['Calibri','sans-serif'],['Cambria','serif'],['Georgia','serif'],['Verdana','sans-serif']]
export const PRESETS={
  umum:{font:'Times New Roman',size:12,code:10,line:1.5,after:6,align:'justify',indent:1,mt:3,mb:3,ml:4,mr:3,paper:'A4',pageNum:'bc',numFrom:'cover'},
  contoh:{font:'Times New Roman',size:12,code:9,line:1.08,after:6,align:'justify',indent:1.27,mt:3,mb:3,ml:4,mr:3,paper:'Letter',pageNum:'br',numFrom:'cover'}
}
export const FM=reactive({...PRESETS.umum})
export const PAPER={A4:{cm:21,h:29.7,tw:[11906,16838],css:'A4'},Letter:{cm:21.59,h:27.94,tw:[12240,15840],css:'letter'}}
const DS=JSON.parse(JSON.stringify(S)),DF={...FM}
export const resetDoc=()=>{for(const k of Object.keys(S))delete S[k];Object.assign(S,JSON.parse(JSON.stringify(DS)));for(const k of Object.keys(FM))delete FM[k];Object.assign(FM,DF)}

export const ui=reactive({step:0,max:0,intro:false,done:false,genId:'',gen:false,zoom:typeof window!=='undefined'&&window.innerWidth<640?0.5:1,msg:'',err:false,view:'app'})
export const auth=reactive({ready:false,name:'',admin:false})
export const go=n=>{ui.step=n;ui.max=Math.max(ui.max,n);window.scrollTo(0,0)}
