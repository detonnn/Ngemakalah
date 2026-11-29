import * as D from 'docx'
import {S,LBL,FM,PAPER} from '../store.js'
import {model} from './model.js'
export async function exportDocx(){
  const A=D.AlignmentType,F=FM.font,AL={justify:A.JUSTIFIED,left:A.LEFT},cm=v=>Math.round(v*567),C=k=>S.c[k]||`[${LBL[k]}]`;
  const R=(t,o={})=>new D.TextRun({text:t,font:o.f||F,size:o.s||FM.size*2,bold:o.b});
  const P=(t,o={})=>new D.Paragraph({alignment:o.a??AL[FM.align],spacing:{line:o.l||Math.round(FM.line*240),after:o.af??FM.after*20,before:o.bf||0},pageBreakBefore:!!o.pb,indent:o.ind,children:[R(t,o)]});
  const ctr=(t,o={})=>P(t,{a:A.CENTER,b:true,l:276,...o});
  const img=async(src,mw,up)=>{const im=new Image();im.src=src;await im.decode();let w=up?mw:Math.min(mw,im.naturalWidth),h=Math.round(im.naturalHeight*w/im.naturalWidth);if(h>420){w=Math.round(w*420/h);h=420}
    const buf=new Uint8Array(await (await fetch(src)).arrayBuffer());return new D.ImageRun({data:buf,transformation:{width:w,height:h}})};
  const L=S.type=='laprak';let ch=[];const secs=[ch];
  ch.push(ctr(L?'LAPORAN PRAKTIKUM':'MAKALAH',{s:FM.size*2+4,af:240}));
  if(!L)ch.push(ctr(S.topic||'[Judul makalah]',{af:240}));
  ch.push(ctr(C('matkul').toUpperCase()),ctr('Dosen Pengampu: '+C('dosen'),{b:false}));
  if(S.useLogo&&S.logo)ch.push(new D.Paragraph({alignment:A.CENTER,spacing:{before:480,after:480},children:[await img(S.logo,Math.round(S.logoCm*37.8),1)]}));
  else ch.push(P('',{af:480}));
  ch.push(ctr('Disusun oleh:',{b:false}));
  const nb={style:D.BorderStyle.NONE,size:0,color:'FFFFFF'},bd={top:nb,bottom:nb,left:nb,right:nb};
  const cell=(t,w)=>new D.TableCell({width:{size:w,type:D.WidthType.DXA},borders:bd,children:[P(t,{a:A.LEFT,l:276,af:60})]});
  ch.push(new D.Table({alignment:A.CENTER,columnWidths:[1400,300,4200],rows:[['Nama','nama'],['Kelas','kelas'],['NIM','nim']].map(([a,k])=>new D.TableRow({children:[cell(a,1400),cell(':',300),cell(C(k),4200)]}))}));
  ch.push(P('',{af:480}));
  for(const k of ['prodi','fakultas','univ'])ch.push(ctr(C(k).toUpperCase()));
  ch.push(ctr('TAHUN '+C('tahun').toUpperCase()));
  for(const b of model()){
    if(b.body&&FM.numFrom==='isi'){ch=[];secs.push(ch)}
    if(b.t=='c')ch.push(P(b.x,{a:A.CENTER,b:true,pb:b.pb,af:200}));
    else if(b.t=='h1'||b.t=='h2')ch.push(P(b.x,{a:A.LEFT,b:true,af:80,bf:120}));
    else if(b.t=='b')ch.push(P(b.x,{a:A.LEFT,b:true,af:80}));
    else if(b.t=='r')ch.push(P(b.x,{a:A.LEFT,af:40}));
    else if(b.t=='toc'){
      const w=PAPER[FM.paper].tw[0]-cm(FM.ml)-cm(FM.mr),run=t=>new D.TextRun({text:t,font:F,size:FM.size*2})
      ch.push(new D.Paragraph({tabStops:[{type:D.TabStopType.RIGHT,position:w,leader:D.LeaderType.DOT}],
        spacing:{line:Math.round(FM.line*240),after:FM.after*20},
        children:b.page===''?[run(b.x)]:[run(b.x),new D.TextRun({children:[new D.Tab(),String(b.page)],font:F,size:FM.size*2})]}))
    }
    else if(b.t=='code'){b.x.split('\n').forEach(l=>ch.push(P(l.replace(/\t/g,'    '),{f:'Courier New',s:FM.code*2,a:A.LEFT,l:240,af:0})));ch.push(P('',{af:120}))}
    else if(b.t=='img'){ch.push(new D.Paragraph({alignment:A.CENTER,spacing:{before:120,after:60},children:[await img(b.src,380)]}));ch.push(P(`Gambar ${b.n}. ${b.cap}`,{a:A.CENTER,s:FM.size*2-2}))}
    else{
      const al=b.al=='r'?A.RIGHT:AL[FM.align],ls=b.x.split('\n').filter(l=>l.trim()||b.t=='s');
      ls.forEach(l=>ch.push(b.m=='ul'?P('•  '+l,{ind:{left:567,hanging:283}}):b.m=='ref'?P(l,{ind:{left:567,hanging:567}}):P(l,{a:al,ind:b.t=='p'&&b.k!='pengantar'?{firstLine:cm(FM.indent)}:undefined})));
    }
  }
  const pg={size:{width:PAPER[FM.paper].tw[0],height:PAPER[FM.paper].tw[1]},margin:{top:cm(FM.mt),bottom:cm(FM.mb),left:cm(FM.ml),right:cm(FM.mr)}};
  const foot=()=>new D.Footer({children:[new D.Paragraph({alignment:FM.pageNum==='br'?A.RIGHT:A.CENTER,children:[new D.TextRun({children:[D.PageNumber.CURRENT],font:F,size:FM.size*2})]})]});
  const empty=()=>new D.Footer({children:[new D.Paragraph('')]});
  const sep=FM.numFrom==='isi'&&secs.length>1;
  const sections=secs.map((c,n)=>{
    const properties={page:{...pg,...(sep&&n===1?{pageNumbers:{start:1}}:{})}};let footers;
    if(FM.pageNum==='none')footers={default:empty()};
    else if(sep)footers={default:n===0?empty():foot()};
    else{properties.titlePage=true;footers={default:foot(),first:empty()}}
    return {properties,footers,children:c};
  });
  const doc=new D.Document({sections});
  const blob=await D.Packer.toBlob(doc),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=(L?'laprak':'makalah')+'-'+(S.c.nim||'dokumen')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

