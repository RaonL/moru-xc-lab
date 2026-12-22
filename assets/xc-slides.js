'use strict';
// Small offline PresentationML writer for a fixed MORU report. No external assets or uploads.
const XCSlides=(()=>{
  const enc=new TextEncoder();
  const px='http://schemas.openxmlformats.org/presentationml/2006/main';
  const ax='http://schemas.openxmlformats.org/drawingml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const ns='xmlns:p="'+px+'" xmlns:r="'+rel+'" xmlns:a="'+ax+'"';
  const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const esc=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const u=points=>Math.round(points*12700);
  const offset=(x,y,w,h)=>'<a:off x="'+u(x)+'" y="'+u(y)+'"/><a:ext cx="'+u(w)+'" cy="'+u(h)+'"/>';
  const color=v=>'<a:solidFill><a:srgbClr val="'+v+'"/></a:solidFill>';
  const relationships=items=>xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    items.map(([t,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+t+'" Target="'+path+'"/>').join('')+'</Relationships>';
  const group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm>'+
    offset(0,0,0,0)+'<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  const scheme={dk1:'132B45',lt1:'FFFFFF',dk2:'274B70',lt2:'EDF3F8',accent1:'185BA2',accent2:'047563',accent3:'9F5116',accent4:'4B6190',accent5:'49748B',accent6:'856648',hlink:'1552A3',folHlink:'664674'};
  const font='<a:latin typeface="Arial"/><a:ea typeface="맑은 고딕"/><a:cs typeface="Arial"/>';
  const ph='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const theme=xml+'<a:theme xmlns:a="'+ax+'" name="MORU"><a:themeElements><a:clrScheme name="MORU">'+
    Object.entries(scheme).map(([n,v])=>'<a:'+n+'><a:srgbClr val="'+v+'"/></a:'+n+'>').join('')+
    '</a:clrScheme><a:fontScheme name="MORU"><a:majorFont>'+font+'</a:majorFont><a:minorFont>'+font+'</a:minorFont></a:fontScheme>'+
    '<a:fmtScheme name="MORU"><a:fillStyleLst>'+ph.repeat(3)+'</a:fillStyleLst><a:lnStyleLst>'+
    [6350,12700,19050].map(w=>'<a:ln w="'+w+'">'+ph+'<a:prstDash val="solid"/></a:ln>').join('')+
    '</a:lnStyleLst><a:effectStyleLst>'+('<a:effectStyle><a:effectLst/></a:effectStyle>').repeat(3)+
    '</a:effectStyleLst><a:bgFillStyleLst>'+ph.repeat(3)+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
  const master=xml+'<p:sldMaster '+ns+'><p:cSld><p:bg><p:bgPr>'+color('FFFFFF')+'<a:effectLst/></p:bgPr></p:bg><p:spTree>'+group+
    '</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'+
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>';
  const layout=xml+'<p:sldLayout '+ns+' type="blank" preserve="1"><p:cSld name="MORU"><p:spTree>'+group+'</p:spTree></p:cSld>'+
    '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
  function units(str){
    return [...str].reduce((n,c)=>n+(/[^\x20-\x7e]/.test(c)?1.04:/[ilI .,:]/.test(c) ? .32 : /[MW]/.test(c) ? .94 : .64),0);
  }
  function paragraph(text,pt,ink,bold,align='l'){
    return '<a:p><a:pPr algn="'+align+'"><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft><a:buNone/></a:pPr>'+
      '<a:r><a:rPr lang="ko-KR" altLang="en-US" sz="'+Math.round(pt*100)+'" b="'+Number(!!bold)+'">'+color(ink)+font+
      '</a:rPr><a:t>'+esc(text)+'</a:t></a:r><a:endParaRPr lang="ko-KR" sz="'+Math.round(pt*100)+'"/></a:p>';
  }
  function table(model,id,x,y,w,h){
    const all=[model.cols,...model.matrix],head=34,rowH=(h-head)/(all.length-1);
    const wide=model.key==='route'?[.17,.34,.255,.235]:[.19,.245,.305,.26];
    const cols=wide.map(v=>w*v);
    const border=['L','R','T','B'].map(n=>'<a:ln'+n+' w="5300">'+color('FFFFFF')+'<a:prstDash val="solid"/></a:ln'+n+'>').join('');
    let tbl='<a:tbl><a:tblPr firstRow="1" bandRow="0"/><a:tblGrid>'+cols.map(q=>'<a:gridCol w="'+u(q)+'"/>').join('')+'</a:tblGrid>';
    all.forEach((row,r)=>{
      tbl+='<a:tr h="'+u(r?rowH:head)+'">';
      row.forEach((t,c)=>{
        const bg=r===0?'1B4772':r%2?'EAF1F8':'F6F9FC';
        const tone=r===0?'FFFFFF':c===0?'154D85':'192F46';
        const max=model.shot?12.4:14.2;
        const size=Math.max(9,Math.min(max,(cols[c]-17)/Math.max(1,units(t))));
        tbl+='<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>'+paragraph(t,size,tone,!r||!c)+'</a:txBody>'+
          '<a:tcPr marL="90000" marR="60000" marT="18000" marB="18000" anchor="ctr">'+border+color(bg)+'</a:tcPr></a:tc>';
      });
      tbl+='</a:tr>';
    });
    return '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="'+id+'" name="단계별 관측 결과"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>'+
      '<p:xfrm>'+offset(x,y,w,h)+'</p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">'+tbl+
      '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>';
  }
  function slide(r){
    const body=[group];
    let id=1;
    function label(name,str,x,y,w,h,max,ink='163652',b=false,align='l'){
      const pt=Math.min(max,w/Math.max(1,units(str)));
      body.push('<p:sp><p:nvSpPr><p:cNvPr id="'+(++id)+'" name="'+esc(name)+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'+
        '<p:spPr><a:xfrm>'+offset(x,y,w,h)+'</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr>'+
        '<p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/>'+
        paragraph(str,pt,ink,b,align)+'</p:txBody></p:sp>');
    }
    const tint=r.tone==='ready'?'01715E':r.tone==='busy'?'984611':'53667B';
    label('검증 항목','MORU     /     F5 XC      '+r.n+'     '+r.name,35,15,660,23,12,'155A9B',true);
    label('현재 상태',r.status,735,15,190,23,14,tint,true,'r');
    label('제목',r.title,35,42,890,42,27,'112E51',true);
    label('핵심 관측',r.status==='미검증'?r.goal:r.message,35,88,890,30,17,tint,true);
    const width=r.shot?548:890;
    body.push(table(r,++id,35,136,width,222));
    if(r.shot){
      const factor=Math.min(320/r.shot.width,222/r.shot.height);
      const w=r.shot.width*factor,h=r.shot.height*factor;
      body.push('<p:pic><p:nvPicPr><p:cNvPr id="'+(++id)+'" name="사용자 첨부 증적"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>'+
        '<p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm>'+
        offset(605+(320-w)/2,136+(222-h)/2,w,h)+'</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>');
    }
    const checks=r.checks.map(c=>(c.confirmed?'확인 · ':'미확인 · ')+c.text).join('     /     ');
    [['판정 기준',r.rule],['증적 범위',r.proof],['작업자 확인',checks]].forEach(([name,t],i)=>{
      label(name,name,35,375+i*34,90,27,13,'155A9B',true);
      label(name+' 내용',t,132,375+i*34,793,27,13,'253C56');
    });
    label('관측 시간',r.first?'KST    '+r.first+(r.first!==r.last?'   –   '+r.last:''):'실측 기록 없음',35,490,480,26,11,'546779');
    label('자료 출처',r.key==='ai'?'MORU-RISK    /    운영자 정책 확인 및 이벤트 대조':'MORU    /    브라우저·터미널 기록 및 XC 대조',520,490,405,26,11,'546779',false,'r');
    return xml+'<p:sld '+ns+'><p:cSld><p:spTree>'+body.join('')+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  }

  // ZIP with stored entries. The only binary parts are optional user-selected PNGs.
  const crcTable=Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);
    return c>>>0;
  });
  function zip(parts) {
    const packs=[],index=[];
    let offset=0,bytes=0;
    function fields(...values){
      const buf=new ArrayBuffer(values.reduce((v,[n])=>v+n,0));
      const view=new DataView(buf);let i=0;
      for(const [size,value] of values){
        if(size===2)view.setUint16(i,value,true);else view.setUint32(i,value,true);
        i+=size;
      }
      return new Uint8Array(buf);
    }
    for(const [name,value] of Object.entries(parts)) {
      const key=enc.encode(name),content=typeof value==='string'?enc.encode(value):value;
      let crc=-1;for(const x of content)crc=(crc>>>8)^crcTable[(crc^x)&255];
      const len=content.length;
      const common=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,~crc],[4,len],[4,len],[2,key.length],[2,0]];
      const local=fields([4,0x04034b50],...common);
      const central=fields([4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]);
      packs.push(local,key,content);index.push(central,key);
      bytes+=central.length+key.length;offset+=local.length+key.length+len;
    }
    const n=Object.keys(parts).length;
    const end=fields([4,0x06054b50],[2,0],[2,0],[2,n],[2,n],[4,bytes],[4,offset],[2,0]);
    return new Blob([...packs,...index,end],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
  }
  function build(items) {
    if(!items.length||items.length>5)throw Error('slide count');
    const parts={'_rels/.rels':relationships([['officeDocument','ppt/presentation.xml']]),
      'ppt/slideMasters/slideMaster1.xml':master,
      'ppt/slideMasters/_rels/slideMaster1.xml.rels':relationships([['slideLayout','../slideLayouts/slideLayout1.xml'],['theme','../theme/theme1.xml']]),
      'ppt/slideLayouts/slideLayout1.xml':layout,
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels':relationships([['slideMaster','../slideMasters/slideMaster1.xml']]),
      'ppt/theme/theme1.xml':theme};
    const types={'presentation.xml':'presentation.main','slideMasters/slideMaster1.xml':'slideMaster','slideLayouts/slideLayout1.xml':'slideLayout'};
    const listing=[['slideMaster','slideMasters/slideMaster1.xml']];
    const ids=items.map((r,i)=>{
      const name='slide'+(i+1)+'.xml', path='slides/'+name;
      types[path]='slide';listing.push(['slide',path]);
      const links=[['slideLayout','../slideLayouts/slideLayout1.xml']];
      if(r.shot){
        const image='media/evidence'+(i+1)+'.png';
        parts['ppt/'+image]=Uint8Array.from(atob(r.shot.src.split(',')[1]),c=>c.charCodeAt(0));
        links.push(['image','../'+image]);
      }
      parts['ppt/'+path]=slide(r);
      parts['ppt/slides/_rels/'+name+'.rels']=relationships(links);
      return '<p:sldId id="'+(256+i)+'" r:id="rId'+(2+i)+'"/>';
    }).join('');
    parts['ppt/_rels/presentation.xml.rels']=relationships(listing);
    parts['ppt/presentation.xml']=xml+'<p:presentation '+ns+'><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'+
      '<p:sldIdLst>'+ids+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';
    parts['[Content_Types].xml']=xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
      '<Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'+
      Object.entries(types).map(([path,type])=>'<Override PartName="/ppt/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.presentationml.'+type+'+xml"/>').join('')+'</Types>';
    return zip(parts);
  }
  return Object.freeze({build});
})();
