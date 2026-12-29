(function(){'use strict';
/* Liquid glass tabs (smoked optical glass, SDF + marching squares), adapted from zerowing.in/optic.
   Section navigation with scroll-spy. Springs drive a stretching lens; the glass casing bulges around it. */
(function(){
const CX=210,CY=140,TRACK_W=358,TRACK_H=54;
const VB_X=3,VB_Y=90,VB_W=414,VB_H=100;
const clamp=(v,lo=0,hi=1)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;

function sdCapsuleH(px,py,cx,cy,w,h){const r=Math.max(1,h*.5),hs=Math.max(0,w*.5-r),dx=Math.max(0,Math.abs(px-cx)-hs),dy=py-cy;return Math.hypot(dx,dy)-r}
function sdCircle(px,py,cx,cy,r){return Math.hypot(px-cx,py-cy)-r}
function smin(a,b,k){if(k<=.001)return a<b?a:b;const d=Math.abs(a-b);if(d>=k)return a<b?a:b;const h=(k-d)/k;return(a<b?a:b)-h*h*h*k*(1/6)}

const GRID_STEP=4,GRID_X0=12,GRID_Y0=8,GRID_COLS=99,GRID_ROWS=61,STRIDE=GRID_COLS+1,MAX_EDGES=(GRID_COLS+1)*(GRID_ROWS+1)*2;
const _field=new Float32Array((GRID_COLS+1)*(GRID_ROWS+1));
const _nextA=new Int32Array(MAX_EDGES).fill(-1),_nextB=new Int32Array(MAX_EDGES).fill(-1);
const _edgeX=new Float32Array(MAX_EDGES),_edgeY=new Float32Array(MAX_EDGES),_visited=new Uint8Array(MAX_EDGES),_activeEdges=new Int32Array(6144);
const MS_TABLE=[[],[[3,0]],[[0,1]],[[3,1]],[[1,2]],[[3,2],[1,0]],[[0,2]],[[3,2]],[[2,3]],[[2,0]],[[0,3],[2,1]],[[2,1]],[[1,3]],[[1,0]],[[0,3]],[]];

function evaluateField(fn,b){
  const ix0=Math.max(0,Math.floor((b.x0-GRID_X0)/GRID_STEP)),iy0=Math.max(0,Math.floor((b.y0-GRID_Y0)/GRID_STEP));
  const ix1=Math.min(GRID_COLS,Math.ceil((b.x1-GRID_X0)/GRID_STEP)),iy1=Math.min(GRID_ROWS,Math.ceil((b.y1-GRID_Y0)/GRID_STEP));
  for(let iy=iy0;iy<=iy1;iy++){const py=GRID_Y0+iy*GRID_STEP,ro=iy*STRIDE;for(let ix=ix0;ix<=ix1;ix++)_field[ro+ix]=fn(GRID_X0+ix*GRID_STEP,py)}
  return{ix0,iy0,ix1,iy1};
}
function traceContourPath(iso,box){
  const{ix0,iy0,ix1,iy1}=box;let ac=0;
  function addSeg(k1,x1,y1,k2,x2,y2){
    if(_nextA[k1]===-1){_activeEdges[ac++]=k1;_edgeX[k1]=x1;_edgeY[k1]=y1;_nextA[k1]=k2}else _nextB[k1]=k2;
    if(_nextA[k2]===-1){_activeEdges[ac++]=k2;_edgeX[k2]=x2;_edgeY[k2]=y2;_nextA[k2]=k1}else _nextB[k2]=k1;
  }
  for(let iy=iy0;iy<iy1;iy++){
    const row0=iy*STRIDE,row1=(iy+1)*STRIDE,py=GRID_Y0+iy*GRID_STEP;
    for(let ix=ix0;ix<ix1;ix++){
      const v0=_field[row0+ix],v1=_field[row0+ix+1],v2=_field[row1+ix+1],v3=_field[row1+ix];
      let code=0;if(v0<iso)code|=1;if(v1<iso)code|=2;if(v2<iso)code|=4;if(v3<iso)code|=8;
      if(code===0||code===15)continue;
      let segs=MS_TABLE[code];
      if(code===5||code===10){const ci=(v0+v1+v2+v3)*.25<iso;
        if(code===5)segs=ci?[[3,2],[1,0]]:[[3,0],[1,2]];else segs=ci?[[0,3],[2,1]]:[[0,1],[2,3]]}
      const px=GRID_X0+ix*GRID_STEP;
      for(let s=0;s<segs.length;s++){
        const pt=(e)=>{
          if(e===0)return[(row0+ix)*2,px+clamp((iso-v0)/(v1-v0||1e-6))*GRID_STEP,py];
          if(e===1)return[(row0+ix+1)*2+1,px+GRID_STEP,py+clamp((iso-v1)/(v2-v1||1e-6))*GRID_STEP];
          if(e===2)return[(row1+ix)*2,px+clamp((iso-v3)/(v2-v3||1e-6))*GRID_STEP,py+GRID_STEP];
          return[(row0+ix)*2+1,px,py+clamp((iso-v0)/(v3-v0||1e-6))*GRID_STEP];
        };
        const A=pt(segs[s][0]),B=pt(segs[s][1]);
        if(A[0]!==B[0])addSeg(A[0],A[1],A[2],B[0],B[1],B[2]);
      }
    }
  }
  let d='';
  for(let i=0;i<ac;i++){
    const start=_activeEdges[i];if(_visited[start])continue;
    const pts=[];let prev=-1,curr=start,guard=0;
    while(curr!==-1&&!_visited[curr]&&guard++<4096){
      _visited[curr]=1;pts.push(_edgeX[curr],_edgeY[curr]);
      const n1=_nextA[curr],n2=_nextB[curr];
      const next=n1!==prev&&n1!==-1?n1:n2!==prev?n2:-1;prev=curr;curr=next;
    }
    const n=pts.length>>1;if(n<4)continue;
    const sx=new Float32Array(n),sy=new Float32Array(n);
    for(let j=0;j<n;j++){const jp=(j-1+n)%n,jn=(j+1)%n;
      sx[j]=pts[j*2]*.66+(pts[jp*2]+pts[jn*2])*.17;sy[j]=pts[j*2+1]*.66+(pts[jp*2+1]+pts[jn*2+1])*.17}
    const sp=n>28?2:1,rx=[],ry=[];for(let j=0;j<n;j+=sp){rx.push(sx[j]);ry.push(sy[j])}
    const m=rx.length;if(m<3)continue;
    d+=`M${((rx[m-1]+rx[0])*.5).toFixed(2)},${((ry[m-1]+ry[0])*.5).toFixed(2)}`;
    for(let j=0;j<m;j++){const jn=(j+1)%m;
      d+=`Q${rx[j].toFixed(2)},${ry[j].toFixed(2)} ${((rx[j]+rx[jn])*.5).toFixed(2)},${((ry[j]+ry[jn])*.5).toFixed(2)}`}
    d+='Z';
  }
  for(let i=0;i<ac;i++){const k=_activeEdges[i];_nextA[k]=-1;_nextB[k]=-1;_visited[k]=0}
  return d;
}

class Spring{
  constructor(v,k=240,c=21){this.v=v;this.target=v;this.vel=0;this.k=k;this.c=c}
  snap(v){this.v=this.target=v;this.vel=0}
  step(dt){const n=dt>.02?2:1,h=dt/n;for(let i=0;i<n;i++){this.vel+=((this.target-this.v)*this.k-this.vel*this.c)*h;this.v+=this.vel*h}return this.v}
  settled(e=.08){return Math.abs(this.v-this.target)<e&&Math.abs(this.vel)<e*3.5}
}

/* Tabs: centres laid out inside a 316px glass track */
const TABS=[
  {label:'Home',    href:'#top',     id:'top',     w:56},
  {label:'Process', href:'#process', id:'process', w:70},
  {label:'Work',    href:'#work',    id:'work',    w:58},
  {label:'Services',href:'#services',id:'services',w:76},
  {label:'About',   href:'#about',   id:'about',   w:62},
];
(function(){let x=CX-169;TABS.forEach((t)=>{t.x=x+t.w/2;x+=t.w+4})})();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let _seq=0;

class GlassTabs extends HTMLElement{
  constructor(){
    super();this.u='gt'+(++_seq);this.attachShadow({mode:'open'});
    this.active=0;this.opa=1;this.lockUntil=0;this._raf=0;this._last=0;
    this.pos=new Spring(TABS[0].x,240,21);this.wid=new Spring(TABS[0].w,250,22);
  }
  connectedCallback(){
    const u=this.u;
    const links=TABS.map((t,i)=>`
      <a href="${t.href}" class="tab-hit" data-i="${i}" aria-label="${t.label}">
        <rect x="${t.x-t.w/2-3}" y="${CY-25}" width="${t.w+6}" height="50" fill="transparent"/>
        <text class="lbl" x="${t.x}" y="${CY+4.5}" text-anchor="middle" font-size="13" font-weight="520" fill="#8d8d94">${t.label}</text>
      </a>`).join('');
    this.shadowRoot.innerHTML=`
    <style>
      :host{display:block;width:min(414px,calc(100vw - 16px));aspect-ratio:${VB_W}/${VB_H};flex:none;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
      svg{width:100%;height:100%;display:block;overflow:visible}
      text{font-family:'Sora',system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:-.01em;pointer-events:none}
      a.tab-hit{pointer-events:all;cursor:pointer;outline:none}
      a.tab-hit:focus-visible .lbl{text-decoration:underline;text-decoration-color:#EFBF04;text-decoration-thickness:2px;text-underline-offset:5px}
    </style>
    <svg viewBox="${VB_X} ${VB_Y} ${VB_W} ${VB_H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="${u}-sh" x="-35%" y="-90%" width="170%" height="300%">
          <feDropShadow dx="0" dy="12" stdDeviation="13" flood-color="#000" flood-opacity=".6"/>
          <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".42"/>
        </filter>
        <filter id="${u}-lens" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".58"/>
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity=".4"/>
        </filter>
        <linearGradient id="${u}-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#232326" stop-opacity=".9"/><stop offset=".46" stop-color="#161618" stop-opacity=".93"/><stop offset="1" stop-color="#0d0d0f" stop-opacity=".96"/>
        </linearGradient>
        <linearGradient id="${u}-crown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".17"/><stop offset=".22" stop-color="#fff8dc" stop-opacity=".055"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${u}-bounce" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f8dc55" stop-opacity="0"/><stop offset=".76" stop-color="#f8dc55" stop-opacity="0"/><stop offset=".96" stop-color="#fff0b0" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/>
        </linearGradient>
        <linearGradient id="${u}-spec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".28" stop-color="#e6e6ea" stop-opacity=".15"/><stop offset=".72" stop-color="#9a9aa2" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/>
        </linearGradient>
        <linearGradient id="${u}-crim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff0b0" stop-opacity=".6"/><stop offset=".34" stop-color="#fff" stop-opacity=".22"/><stop offset=".68" stop-color="#f8dc55" stop-opacity=".3"/><stop offset="1" stop-color="#EFBF04" stop-opacity=".5"/>
        </linearGradient>
        <linearGradient id="${u}-ifill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a3f12" stop-opacity=".94"/><stop offset=".55" stop-color="#2d260b" stop-opacity=".96"/><stop offset="1" stop-color="#1b1706" stop-opacity=".98"/>
        </linearGradient>
        <linearGradient id="${u}-irim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#f8dc55" stop-opacity=".22"/><stop offset="1" stop-color="#EFBF04" stop-opacity=".42"/>
        </linearGradient>
        <radialGradient id="${u}-caus" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#EFBF04" stop-opacity=".55"/><stop offset=".55" stop-color="#f8dc55" stop-opacity=".16"/><stop offset="1" stop-color="#f8dc55" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${u}-clip"><path class="g-clip" d=""/></clipPath>
      </defs>
      <path class="g-body" d="" fill="url(#${u}-body)" filter="url(#${u}-sh)"/>
      <g clip-path="url(#${u}-clip)">
        <g class="ind-wrap" opacity="0">
          <ellipse class="caus" cx="${TABS[0].x}" cy="${CY}" rx="44" ry="28" fill="url(#${u}-caus)" opacity=".65"/>
          <rect class="ind" x="${TABS[0].x-TABS[0].w/2}" y="${CY-20}" width="${TABS[0].w}" height="40" rx="20" fill="url(#${u}-ifill)" stroke="url(#${u}-irim)" stroke-width="1.15" filter="url(#${u}-lens)"/>
          <line class="glint" x1="0" y1="0" x2="0" y2="0" stroke="#fff" stroke-opacity=".38" stroke-width="1.2" stroke-linecap="round"/>
        </g>
        <path class="g-crown" d="" fill="url(#${u}-crown)" pointer-events="none"/>
        <path class="g-bounce" d="" fill="url(#${u}-bounce)" pointer-events="none"/>
      </g>
      <path class="g-caustic" d="" fill="none" stroke="url(#${u}-crim)" stroke-width="1.25" stroke-opacity=".5" pointer-events="none"/>
      <path class="g-bevel" d="" fill="none" stroke="url(#${u}-spec)" stroke-width="1.15" pointer-events="none"/>
      ${links}
    </svg>`;
    this.setAttribute('role','navigation');this.setAttribute('aria-label','Sections');
    const q=(s)=>this.shadowRoot.querySelector(s);
    this.el={body:q('.g-body'),crown:q('.g-crown'),bounce:q('.g-bounce'),bevel:q('.g-bevel'),clip:q('.g-clip'),caustic:q('.g-caustic'),
      ind:q('.ind'),glint:q('.glint'),caus:q('.caus'),wrap:q('.ind-wrap')};
    this.lbls=Array.from(this.shadowRoot.querySelectorAll('.lbl'));
    this.links=Array.from(this.shadowRoot.querySelectorAll('a.tab-hit'));
    this.links.forEach((a)=>a.addEventListener('click',()=>{
      const i=Number(a.dataset.i);this.lockUntil=performance.now()+1100;this.select(i)}));

    this._spy=()=>{
      if(this._spyRaf)return;
      this._spyRaf=requestAnimationFrame(()=>{
        this._spyRaf=0;
        if(performance.now()<this.lockUntil)return;
        const line=innerHeight*.4;let idx=0;
        TABS.forEach((t,i)=>{if(!i)return;const s=document.getElementById(t.id);if(s&&s.getBoundingClientRect().top<=line)idx=i});
        if(idx!==this.active)this.select(idx);
      });
    };
    addEventListener('scroll',this._spy,{passive:true});addEventListener('resize',this._spy);
    this.links[0].setAttribute('aria-current','location');this.step(.016);this._spy();
  }
  disconnectedCallback(){
    cancelAnimationFrame(this._raf);this._raf=0;
    removeEventListener('scroll',this._spy);removeEventListener('resize',this._spy);
  }
  select(i){
    this.active=i;
    if(i>=0){
      const t=TABS[i];this.pos.target=t.x;this.wid.target=t.w;
      if(reduce.matches){this.pos.snap(t.x);this.wid.snap(t.w)}
      this.links.forEach((a,k)=>k===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    }else this.links.forEach((a)=>a.removeAttribute('aria-current'));
    this.kick();
  }
  kick(){if(!this._raf){this._last=performance.now();this._raf=requestAnimationFrame((n)=>this.loop(n))}}
  loop(now){
    this._raf=0;const dt=Math.min(.033,Math.max(.001,(now-this._last)/1000));this._last=now;
    if(this.step(dt))this._raf=requestAnimationFrame((n)=>this.loop(n));
  }
  step(dt){
    const px=this.pos.step(dt),iw=this.wid.step(dt),speed=Math.abs(this.pos.vel);
    const tgtOp=this.active>=0?1:0;
    this.opa+=(tgtOp-this.opa)*Math.min(1,dt*(reduce.matches?60:9));
    if(Math.abs(tgtOp-this.opa)<.004)this.opa=tgtOp;

    const stretchW=clamp(speed*.045,0,26),squashH=clamp(speed*.0085,0,5.5);
    const curW=iw+stretchW,curH=40-squashH,e=this.el;
    e.wrap.setAttribute('opacity',this.opa.toFixed(3));
    e.ind.setAttribute('x',(px-curW/2).toFixed(2));e.ind.setAttribute('y',(CY-curH/2).toFixed(2));
    e.ind.setAttribute('width',curW.toFixed(2));e.ind.setAttribute('height',curH.toFixed(2));e.ind.setAttribute('rx',(curH/2).toFixed(2));
    const gy=(CY-curH/2+3.5).toFixed(2);
    e.glint.setAttribute('x1',(px-curW*.26).toFixed(2));e.glint.setAttribute('x2',(px+curW*.26).toFixed(2));
    e.glint.setAttribute('y1',gy);e.glint.setAttribute('y2',gy);
    e.caus.setAttribute('cx',px.toFixed(1));e.caus.setAttribute('rx',(42+stretchW*.9).toFixed(1));
    e.caus.setAttribute('opacity',clamp(.45+speed*.0014,.45,.98).toFixed(3));

    const bulge=2.6+clamp(speed*.011,0,6.2);
    const sdf=(x,y)=>smin(sdCapsuleH(x,y,CX,CY,TRACK_W,TRACK_H),sdCircle(x,y,px,CY,25+bulge),26);
    const box=evaluateField(sdf,{x0:CX-TRACK_W/2-26,x1:CX+TRACK_W/2+26,y0:CY-50,y1:CY+50});
    const bodyD=traceContourPath(0,box),inD=traceContourPath(-1.8,box);
    e.body.setAttribute('d',bodyD);e.crown.setAttribute('d',bodyD);e.bounce.setAttribute('d',bodyD);
    e.bevel.setAttribute('d',bodyD);e.clip.setAttribute('d',bodyD);e.caustic.setAttribute('d',inD);

    this.lbls.forEach((el,i)=>{
      const hot=this.active>=0&&clamp(1-Math.abs(px-TABS[i].x)/46)>.5&&this.opa>.5;
      el.setAttribute('fill',hot?'#ffffff':'#9b9ba3');el.setAttribute('font-weight',hot?'600':'520');
    });
    return !this.pos.settled()||!this.wid.settled()||this.opa!==tgtOp;
  }
}
customElements.define('glass-tabs',GlassTabs);
})();
})();
