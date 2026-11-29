import {S,FM,tgl} from '../store.js'
export const pengantar=()=>{const k=S.type=='laprak'?'laporan praktikum':'makalah';return `Puji syukur kehadirat Tuhan Yang Maha Esa atas rahmat dan karunia-Nya, sehingga penulis dapat menyelesaikan ${k} ini dengan baik. ${S.type=='laprak'?'Laporan ini disusun sebagai dokumentasi dan pertanggungjawaban atas pelaksanaan praktikum.':'Makalah ini disusun untuk memenuhi tugas mata kuliah.'}\n\nPenulis mengucapkan terima kasih kepada dosen pengampu dan semua pihak yang telah membantu dalam penyusunannya.\n\nPenulis menyadari bahwa ${k} ini masih memiliki kekurangan. Kritik dan saran yang membangun sangat diharapkan.`};

/* Model dokumen tunggal: dipakai preview dan DOCX */
export function model(){
  const L=S.type=='laprak',s=S.sec,B=[],F=[],imgs=[];let g=0,page=0;
  const H=(a,t,x,toc=1,pb=0)=>{if(pb)page++;a.push({t,x,toc,pb,page})};
  const P=(a,k,ph,m)=>a.push({t:'p',x:s[k]??(k=='pengantar'?pengantar():''),k,ph,m});
  if(L){
    H(B,'c',S.topic||'[Pertemuan dan topik]',1,1);
    H(B,'h1','Tujuan Praktikum');P(B,'tujuan','Satu baris satu poin tujuan','ul');
    H(B,'h1','Teori Dasar');P(B,'teori','Teori dasar');
    H(B,'h1','Pelaksanaan Praktikum');
    S.soal.forEach((q,i)=>{
      H(B,'h2',String.fromCharCode(65+i)+'. '+(q.j||'[Judul soal]'),0);
      if(q.d)B.push({t:'s',x:'Studi kasus: '+q.d});
      if(q.code){B.push({t:'b',x:'Source code:'});B.push({t:'code',x:q.code});}
      q.imgs.forEach(src=>{const cap='Output program '+(q.j||'soal '+(i+1));B.push({t:'img',src,cap,n:++g});imgs.push({t:'r',x:`Gambar ${g}. ${cap}`})});
      B.push({t:'p',x:q.t||'',i,ph:'Penjelasan program'});
    });
    H(B,'h1','Kendala Praktikum');P(B,'kendala','Kendala');
    H(B,'h1','Kesimpulan');P(B,'kesimpulan','Kesimpulan');
    H(B,'h1','Saran');P(B,'saran','Saran');
    H(B,'h1','Daftar Pustaka');P(B,'pustaka','Satu baris satu referensi','ref');
  }else{
    H(B,'c','BAB I PENDAHULUAN',1,1);
    H(B,'h2','1.1 Latar Belakang');P(B,'latar','Latar belakang');
    H(B,'h2','1.2 Rumusan Masalah');P(B,'rumusan','Rumusan masalah');
    H(B,'h2','1.3 Tujuan');P(B,'tujuan','Satu baris satu poin tujuan','ul');
    H(B,'c','BAB II PEMBAHASAN',1,1);
    S.soal.forEach((q,i)=>{H(B,'h2',`2.${i+1} `+(q.j||'[Judul sub-bab]'));B.push({t:'p',x:q.t||'',i,ph:'Isi pembahasan'})});
    H(B,'c','BAB III PENUTUP',1,1);
    H(B,'h2','3.1 Kesimpulan');P(B,'kesimpulan','Kesimpulan');
    H(B,'h2','3.2 Saran');P(B,'saran','Saran');
    H(B,'c','DAFTAR PUSTAKA',1,1);P(B,'pustaka','Satu baris satu referensi','ref');
  }
  B[0].body=true;
  const restart=FM.numFrom==='isi',front=restart?0:3+(g?1:0); // sampul = hal. 1
  B.forEach(b=>b.page+=front);

  page=0;
  H(F,'c','Kata Pengantar',0,1);P(F,'pengantar','Kata pengantar');
  F.push({t:'s',x:`${S.c.kota||'[Kota]'}, ${tgl()}\n\n${S.c.nama||'[Nama]'}`,al:'r'});
  H(F,'c','Daftar Isi',0,1);
  [
    {x:'Kata Pengantar',page:restart?'':2},
    {x:'Daftar Isi',page:restart?'':3},
    ...(g?[{x:'Daftar Gambar',page:restart?'':4}]:[]),
    ...B.filter(b=>b.toc&&b.x).map(b=>({x:b.x,page:b.page}))
  ].forEach(e=>F.push({t:'toc',x:e.x,page:e.page}));
  if(g){H(F,'c','Daftar Gambar',0,1);imgs.forEach(r=>F.push(r))}
  return F.concat(B);
}
