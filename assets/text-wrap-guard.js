/* 文字落ち（1〜2文字だけの行）を防ぐ。iPhone（Safari）を含むすべてのブラウザで効く（2026-12-22）
   ページの文すべてが対象（よくある質問の答えなど、開いて見る所も含む）。文字そのものは変えない。
   ① 改行の前と文の最後の4文字を離さない（切れ目は言葉の頭まで伸ばす） ② カタカナ語・英数字を途中で折らない ③ 短い見出し・表のマスは途中で切らない（短い文は文節の頭でだけ折る）
   ④ まとまりが枠に入りきらない幅では、自動でまとまりをほどく（横にはみ出さない） */
(function(){
  var SKIP='script,style,noscript,.nav-links,.team-notice-bar,.site-header';
  var ASCII=/[A-Za-z0-9,.:\/@\-]/;
  var made=[]; /* [要素, 枠, 印] */
  var KEEP=/^(H[1-6]|TH|TD|DT|BUTTON|CAPTION|FIGCAPTION|LABEL)$/; /* 見出し・表のマスなどは、行が増えても文節でまとめたままにする */
  function blockOf(node){
    for(var a=node.parentNode; a && a!==document.body; a=a.parentNode){
      var d=getComputedStyle(a).display; if(d!=='inline' && d!=='contents') return a;
    }
    return document.body;
  }
  function nowrapped(node,root){ for(var a=node.parentNode; a && a!==root.parentNode; a=a.parentNode){ if(a.style && a.style.whiteSpace==='nowrap') return true; } return false; }
  function mk(text,box){
    var sp=document.createElement('span'); sp.style.whiteSpace='nowrap'; var rec=[sp,box,'']; made.push(rec);
    /* 6文字以上のまとまりは、中の単語の切れ目（3文字以上ずつ。「お」「ご」の直後では切らない）を内側のまとまりにする。
       外側が枠に入らずほどけても、そこでしか折れない（グループ｜ディスカッション、説明｜できる） */
    var parts=(text.replace(/\s/g,'').length>=6) ? subParts(text) : [text];
    if(parts.length<2){ sp.textContent=text; return sp; }
    if(INPH) rec[2]='po'; /* 文節のまとまり（外側）。枠の行が増えすぎるときは、これだけほどく */
    parts.forEach(function(t){ var c=document.createElement('span'); c.style.whiteSpace='nowrap'; c.textContent=t; sp.appendChild(c); made.push([c,box]); });
    return sp;
  }
  var NOSTART=/[、。，．,.・：；:;？！?!）)」』】〕ー～…ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/; /* 行の頭に来られない文字 */
  function nsp(t){ return t.replace(/\s/g,'').length; }
  function subParts(text){
    var bd=segBounds(text); if(!bd) return [text];
    var m=[], cur='';
    for(var i=0;i<text.length;i++){ if(i>0 && bd[i] && nsp(cur)>=3 && !NOSTART.test(text.charAt(i)) && !/[おご]/.test(text.charAt(i-1))){ m.push(cur); cur=''; } cur+=text.charAt(i); }
    if(cur){ if(m.length && nsp(cur)<3) m[m.length-1]+=cur; else m.push(cur); }
    return m;
  }
  /* 文の最後をまとめる切れ目は、言葉の途中にしない：
     「ひらがな・記号のあと → 漢字・カタカナ・英数字」で始まる所（文節の頭）まで左に伸ばす。
     カタカナ語・英数字は頭まで含める。単語の区切り（Intl.Segmenter）が使えるブラウザでは、その区切りとも合わせる */
  var SEG=null; try{ if(window.Intl && Intl.Segmenter) SEG=new Intl.Segmenter('ja',{granularity:'word'}); }catch(e){}
  function kind(c){ if(!c) return ''; if(ASCII.test(c)) return 'A'; if(/[\u30A1-\u30FA\u30FC\uFF0B]/.test(c)) return 'K'; if(/[\u3400-\u9FFF\u3005]/.test(c)) return 'H'; if(/[\u3041-\u3096\u309D\u309E]/.test(c)) return 'h'; return 'p'; }
  function headOK(s,b,bounds){
    if(b<=0) return true;
    if(bounds && !bounds[b]) return false;
    var a=kind(s.charAt(b-1)), c=kind(s.charAt(b)), ch=s.charAt(b), pc=s.charAt(b-1);
    if(/[（「『【(]/.test(pc)) return false;
    if((pc==='ご'||pc==='お') && c==='H') return false; /* 「お申し込み」「ご案内」の間では切らない */
    if(/[\s、。，．・／\/（「『【(]/.test(s.charAt(b-1))) return c!=='p' || /[（「『【(]/.test(ch);
    if(/[（「『【(]/.test(ch)) return a!=='p';
    if((ch==='ご'||ch==='お') && kind(s.charAt(b+1))==='H') return true;
    if(c==='H' && a==='A') return false; /* 「2級」「2027年度」の数字と単位は離さない */
    if(c==='H'||c==='K'||c==='A') return a!==c;
    return false;
  }
  function wrapTail(tn,box){
    if(nowrapped(tn,box)) return;
    var body=tn.data.replace(/\s+$/,''), rest=tn.data.slice(body.length);
    if(body.replace(/\s/g,'').length<3) return;
    var len=body.length, cut=Math.max(0,len-4), bounds=null;
    bounds=segBounds(body);
    var b=cut, lim=Math.max(0,len-12);
    while(b>lim && !headOK(body,b,bounds)) b--;
    if(!headOK(body,b,bounds)){ /* 見つからないときは、カタカナ語・英数字の頭までだけ伸ばす */
      b=cut; while(b>0 && len-b<30 && kind(body.charAt(b-1))===kind(body.charAt(b)) && /[AK]/.test(kind(body.charAt(b)))) b--;
    }
    var p=tn.parentNode;
    if(b>0) p.insertBefore(document.createTextNode(body.slice(0,b)), tn);
    p.insertBefore(mk(body.slice(b),box), tn);
    if(rest) p.insertBefore(document.createTextNode(rest), tn);
    p.removeChild(tn);
  }
  function segBounds(str){ if(!SEG) return null; var o={}; try{ Array.from(SEG.segment(str)).forEach(function(x){ o[x.index]=1; }); }catch(e){ return null; } return o; }
  /* 短い文（見出し・表のマス・80文字以下の枠）は、文節の頭でだけ折れるようにまとめる */
  var INPH=false;
  function wrapPhrases(tn,box){
    if(nowrapped(tn,box)) return;
    var s=tn.data, bounds=segBounds(s), cuts=[0];
    for(var b=1;b<s.length;b++){ if(/\s/.test(s.charAt(b))||/\s/.test(s.charAt(b-1))){ if(cuts[cuts.length-1]!==b) cuts.push(b); continue; } if(headOK(s,b,bounds)) cuts.push(b); }
    cuts.push(s.length);
    if(cuts.length<=2 && s.replace(/\s/g,'').length<2) return;
    /* 2文字以下のまとまりは、となりのまとまりにつける（「講義」「第」だけが行に残らないように） */
    var ps=[]; for(var i=0;i<cuts.length-1;i++) ps.push(s.slice(cuts[i],cuts[i+1]));
    for(var j=0;j<ps.length;j++){ var ws=!/\S/.test(ps[j]); if(ws || nsp(ps[j])>=3) continue;
      if(j+1<ps.length && /\S/.test(ps[j+1])){ ps[j+1]=ps[j]+ps[j+1]; ps[j]=''; }
      else if(j>0 && /\S/.test(ps[j-1]) && !/\s$/.test(ps[j-1])){ ps[j-1]+=ps[j]; ps[j]=''; } }
    var frag=document.createDocumentFragment();
    INPH=true;
    ps.forEach(function(piece){ if(!piece) return; if(nsp(piece)>=2) frag.appendChild(mk(piece,box)); else frag.appendChild(document.createTextNode(piece)); });
    INPH=false;
    tn.parentNode.replaceChild(frag,tn);
  }
  function wrapKatakana(tn,box){
    if(nowrapped(tn,box)) return;
    /* カタカナ語・漢字の言葉（基礎指導講習会）と、数字＋単位（2級・5,500円・2027年度）を離さない */
    var re=/[\u30A1-\u30FA\u30FC\uFF0B]{2,}|[\u3400-\u9FFF\u3005]{2,}|[0-9][0-9,.]*(?:年度|[級回年月日名円分時歳階期])/g, s=tn.data, m, last=0, frag=document.createDocumentFragment(), hit=false;
    while((m=re.exec(s))){ hit=true; frag.appendChild(document.createTextNode(s.slice(last,m.index))); frag.appendChild(mk(m[0],box)); last=m.index+m[0].length; }
    if(!hit) return; frag.appendChild(document.createTextNode(s.slice(last))); tn.parentNode.replaceChild(frag,tn);
  }
  /* 横並び（flex・grid）の枠に直接書かれた文は、先にひとつの箱に包む（分けた文字が別々に並ばないように） */
  document.querySelectorAll('body *').forEach(function(el){
    if(el.closest(SKIP)) return;
    var d=getComputedStyle(el).display; if(d.indexOf('flex')<0 && d.indexOf('grid')<0) return;
    [].slice.call(el.childNodes).forEach(function(c){ if(c.nodeType===3 && /\S/.test(c.data)){ var sp=document.createElement('span'); el.insertBefore(sp,c); sp.appendChild(c); } });
  });
  /* 文の入っている枠を全部集める */
  var all=[], w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null), n;
  while((n=w.nextNode())){ if(/\S/.test(n.data) && !n.parentNode.closest(SKIP)) all.push(n); }
  var boxes=[], map=new Map();
  all.forEach(function(tn){ var b=blockOf(tn); if(!map.has(b)){ map.set(b,[]); boxes.push(b); } map.get(b).push(tn); });
  boxes.forEach(function(box){
    var texts=map.get(box);
    var total=texts.reduce(function(s,x){return s+x.data.replace(/\s/g,'').length;},0);
    if(total<2) return;
    if(total<=7 && texts.length===1 && texts[0].parentNode===box && !box.querySelector('br,*')){
      wrapPhrases(texts[0],box); /* 枠ごとほどけたときも、言葉の切れ目でだけ折れるように */
      box.style.whiteSpace='nowrap'; made.push([box,box.parentNode]); return; }
    /* 改行（br）の前と、この枠の最後の文字のかたまり */
    texts.forEach(function(tn,i){
      var nx=tn.nextSibling; while(nx && nx.nodeType===3 && !/\S/.test(nx.data)) nx=nx.nextSibling;
      var isEnd=(i===texts.length-1) || (nx && nx.nodeType===1 && nx.tagName==='BR');
      if(!isEnd){ /* 太字などの中で終わり、すぐ後ろが改行のとき */
        var up=tn.parentNode; if(up!==box && !up.nextSibling){} else if(up!==box){ var s2=up.nextSibling; while(s2 && s2.nodeType===3 && !/\S/.test(s2.data)) s2=s2.nextSibling; if(s2 && s2.tagName==='BR') isEnd=true; }
      }
      if(isEnd) wrapTail(tn,box);
    });
    var w2=document.createTreeWalker(box,NodeFilter.SHOW_TEXT,null), list=[];
    while((n=w2.nextNode())){ if(blockOf(n)===box) list.push(n); }
    var short=total<=80 || /^(H[1-6]|TH|TD|DT|DD|BUTTON|A|LI|FIGCAPTION|CAPTION|LABEL)$/.test(box.tagName);
    list.forEach(function(tn){ if(short) wrapPhrases(tn,box); else wrapKatakana(tn,box); });
  });
  /* ④ 入りきらないまとまりをほどく（幅が変わるたびに見直す）
     まとまりのせいで枠そのものが広がる（カードが横にはみ出す）ときも、ほどく */
  function fit(){
    var boxes=[]; made.forEach(function(x){ var b=(x[0]===x[1])?x[1]:x[1]; if(boxes.indexOf(b)<0) boxes.push(b); });
    made.forEach(function(x){ x[0].style.whiteSpace=(x[0]===x[1]?'':'normal'); });
    var before=boxes.map(function(b){ return b.getBoundingClientRect().width; });
    var hasPo=boxes.map(function(b){ return !KEEP.test(b.tagName) && made.some(function(x){ return x[1]===b && x[2]==='po'; }); });
    var h0=boxes.map(function(b,i){ return hasPo[i] ? b.getBoundingClientRect().height : 0; });
    made.forEach(function(x){ x[0].style.whiteSpace='nowrap'; });
    /* 文節でまとめたせいで枠の行が1行より多く増える（短い行が続く）ときは、文節の外側だけほどき、単語のまとまりは残す */
    var poOff=boxes.map(function(b,i){ if(!hasPo[i]) return false; var cs=getComputedStyle(b), lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.7; return b.getBoundingClientRect().height-h0[i] > lh*1.5; });
    made.forEach(function(x){ if(x[2]==='po' && poOff[boxes.indexOf(x[1])]) x[0].style.whiteSpace='normal'; });
    var grew=boxes.map(function(b,i){ var d=getComputedStyle(b).display; return d.indexOf('inline')<0 && d.indexOf('table')<0 && b.getBoundingClientRect().width>before[i]+1; });
    made.forEach(function(x){
      var el=x[0], box=x[1]; if(!box||!box.getBoundingClientRect) return;
      var off=(el===box)?'':'normal';
      if(x[2]==='po' && el.style.whiteSpace==='normal') return;
      var bi=boxes.indexOf(box), cs=getComputedStyle(box), pad=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight);
      if(grew[bi]){ /* 枠が広がったときは、もとの枠より長いまとまりだけほどく */
        if(el===box){ el.style.whiteSpace=off; return; }
        if(el.getBoundingClientRect().width>before[bi]-pad-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth)+1) el.style.whiteSpace=off;
        return;
      }
      if(el===box){ if(box.scrollWidth>box.clientWidth+1) el.style.whiteSpace=off; return; }
      if(el.getBoundingClientRect().width>box.clientWidth-pad+1) el.style.whiteSpace=off;
    });
    /* それでも枠が広がったままなら、その枠のまとまりを全部ほどく */
    boxes.forEach(function(b,i){ if(grew[i] && b.getBoundingClientRect().width>before[i]+1) made.forEach(function(x){ if(x[1]===b) x[0].style.whiteSpace=(x[0]===x[1]?'':'normal'); }); });
    var vw=document.documentElement.clientWidth;
    if(document.documentElement.scrollWidth>vw+1){
      made.forEach(function(x){ var r=x[0].getBoundingClientRect(); if(r.right>vw+1) x[0].style.whiteSpace=(x[0]===x[1]?'':'normal'); });
    }
  }
  fit(); addEventListener('resize',fit); addEventListener('load',fit);
  /* ウェブ用の書体があとから読み込まれて文字の幅が変わったときも、測り直す */
  if(document.fonts){ if(document.fonts.ready) document.fonts.ready.then(fit); if(document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',fit); }
  document.querySelectorAll('details').forEach(function(d){ d.addEventListener('toggle',fit); });
})();
