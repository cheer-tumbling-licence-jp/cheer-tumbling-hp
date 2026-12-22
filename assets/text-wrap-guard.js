/* 文字落ち（1〜2文字だけの行）を防ぐ。iPhone（Safari）を含むすべてのブラウザで効く（2026-12-22）
   ページの文すべてが対象（よくある質問の答えなど、開いて見る所も含む）。文字そのものは変えない。
   ① 改行の前と文の最後の4文字を離さない ② カタカナ語を途中で折らない ③ 短い見出し・表のマスは途中で切らない
   ④ まとまりが枠に入りきらない幅では、自動でまとまりをほどく（横にはみ出さない） */
(function(){
  var SKIP='script,style,noscript,.nav-links,.team-notice-bar,.site-header';
  var ASCII=/[A-Za-z0-9,.:\/@\-]/;
  var made=[]; /* [要素, 枠] */
  function blockOf(node){
    for(var a=node.parentNode; a && a!==document.body; a=a.parentNode){
      var d=getComputedStyle(a).display; if(d!=='inline' && d!=='contents') return a;
    }
    return document.body;
  }
  function nowrapped(node,root){ for(var a=node.parentNode; a && a!==root.parentNode; a=a.parentNode){ if(a.style && a.style.whiteSpace==='nowrap') return true; } return false; }
  function mk(text,box){ var sp=document.createElement('span'); sp.style.whiteSpace='nowrap'; sp.textContent=text; made.push([sp,box]); return sp; }
  function wrapTail(tn,box){
    if(nowrapped(tn,box)) return;
    var body=tn.data.replace(/\s+$/,''), rest=tn.data.slice(body.length);
    if(body.replace(/\s/g,'').length<3) return;
    var k=Math.min(4, body.length);
    while(k<body.length && k<14 && ASCII.test(body.charAt(body.length-k-1)) && ASCII.test(body.charAt(body.length-k))) k++;
    var p=tn.parentNode;
    p.insertBefore(document.createTextNode(body.slice(0,body.length-k)), tn);
    p.insertBefore(mk(body.slice(body.length-k),box), tn);
    if(rest) p.insertBefore(document.createTextNode(rest), tn);
    p.removeChild(tn);
  }
  function wrapKatakana(tn,box){
    if(nowrapped(tn,box)) return;
    var re=/[\u30A0-\u30FF\uFF0B\u30FC]{3,10}/g, s=tn.data, m, last=0, frag=document.createDocumentFragment(), hit=false;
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
    if(total<=7 && texts.length===1 && texts[0].parentNode===box && !box.querySelector('br,*')){ box.style.whiteSpace='nowrap'; made.push([box,box.parentNode]); return; }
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
    list.forEach(function(tn){ wrapKatakana(tn,box); });
  });
  /* ④ 入りきらないまとまりをほどく（幅が変わるたびに見直す）
     まとまりのせいで枠そのものが広がる（カードが横にはみ出す）ときも、ほどく */
  function fit(){
    var boxes=[]; made.forEach(function(x){ var b=(x[0]===x[1])?x[1]:x[1]; if(boxes.indexOf(b)<0) boxes.push(b); });
    made.forEach(function(x){ x[0].style.whiteSpace=(x[0]===x[1]?'':'normal'); });
    var before=boxes.map(function(b){ return b.getBoundingClientRect().width; });
    made.forEach(function(x){ x[0].style.whiteSpace='nowrap'; });
    var grew=boxes.map(function(b,i){ var d=getComputedStyle(b).display; return d.indexOf('inline')<0 && d.indexOf('table')<0 && b.getBoundingClientRect().width>before[i]+1; });
    made.forEach(function(x){
      var el=x[0], box=x[1]; if(!box||!box.getBoundingClientRect) return;
      var off=(el===box)?'':'normal';
      if(grew[boxes.indexOf(box)]){ el.style.whiteSpace=off; return; }
      if(el===box){ if(box.scrollWidth>box.clientWidth+1) el.style.whiteSpace=off; return; }
      var cs=getComputedStyle(box), inner=box.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
      if(el.getBoundingClientRect().width>inner+1) el.style.whiteSpace=off;
    });
    var vw=document.documentElement.clientWidth;
    if(document.documentElement.scrollWidth>vw+1){
      made.forEach(function(x){ var r=x[0].getBoundingClientRect(); if(r.right>vw+1) x[0].style.whiteSpace=(x[0]===x[1]?'':'normal'); });
    }
  }
  fit(); addEventListener('resize',fit); addEventListener('load',fit);
  document.querySelectorAll('details').forEach(function(d){ d.addEventListener('toggle',fit); });
})();
