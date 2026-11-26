(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const SAMPLES = 60;
  const DURATION = 52;
  const PRIMARY = 5;
  const INK = [80, 90, 87];
  const palette = ['#789679', '#bc8060', '#5c9792', '#9482a6', '#ae7780', '#567f9a'];
  const clamp = p => Math.max(0, Math.min(1, p));
  const mix = (a, b, p) => a + (b - a) * p;
  const ease = (t, a, b) => { const p = clamp((t-a)/(b-a)); return p*p*(3-2*p); };
  const round = n => Number(n.toFixed(3));
  const phases = [
    [0, 'A codeword and its correction region'],
    [6.5, 'Many codewords, many regions'],
    [12, 'Return to each center'],
    [24, 'When regions overlap'],
    [29, 'Look closer'],
    [33, 'Two possible codewords'],
    [40, 'Disjoint regions, unique recovery']
  ];

  function regular(n, inner = 1, rotation = 0) {
    const count = inner === 1 ? n : n*2;
    return Array.from({length: count}, (_, i) => {
      const a = -Math.PI/2 + rotation + TAU*i/count;
      const r = i % 2 ? inner : 1;
      return [r*Math.cos(a), r*Math.sin(a)];
    });
  }

  function resample(vertices) {
    const lengths = vertices.map((p,i) => Math.hypot(p[0]-vertices[(i+1)%vertices.length][0], p[1]-vertices[(i+1)%vertices.length][1]));
    const perimeter = lengths.reduce((a,b) => a+b,0);
    return Array.from({length:SAMPLES}, (_,i) => {
      let distance = perimeter*i/SAMPLES, edge = 0;
      while (edge < lengths.length-1 && distance > lengths[edge]) distance -= lengths[edge++];
      const p = vertices[edge], q = vertices[(edge+1)%vertices.length], ratio = distance/lengths[edge];
      return [mix(p[0],q[0],ratio),mix(p[1],q[1],ratio)];
    });
  }

  const definitions = [
    ['triangle', regular(3)], ['pentagon', regular(5)],
    ['three-point star', regular(3,.20)], ['ring', regular(60), regular(60).map(p=>p.map(v=>v*.48))],
    ['hexagon', regular(6)], ['square', regular(4,1,Math.PI/4)],
    ['four-point star', regular(4,.30)], ['circle', regular(60)],
    ['rectangle', [[-.9,-.43],[.9,-.43],[.9,.43],[-.9,.43]]],
    ['five-point star', regular(5,.43)],
    ['cross', [[-.32,-1],[.32,-1],[.32,-.32],[1,-.32],[1,.32],[.32,.32],[.32,1],[-.32,1],[-.32,.32],[-1,.32],[-1,-.32],[-.32,-.32]]],
    ['six-point star', regular(6,.46)]
  ];
  const shapes = definitions.map(([name, outer, inner]) => ({name, outer:resample(outer), inner:inner ? resample(inner) : []}));
  const regions = shapes.map((shape,i) => ({
    x:80+(i%4)*160, y:80+Math.floor(i/4)*160, r:76, shape,
    color:i===9 ? '#bc8060' : palette[i%palette.length]
  }));

  function distort(points, seed) {
    return points.map(([x,y]) => {
      const a = Math.atan2(y,x);
      const r = 1 + .34*Math.sin(3*a+seed) + .14*Math.cos(5*a-seed*.7);
      return [x*r + y*.14, y*r*.88 + x*.08];
    });
  }
  function contoursPath(outer, inner = []) {
    const loop = points => points.length ? `M${points.map(p=>p.map(round).join(',')).join('L')}Z` : '';
    return loop(outer)+loop(inner);
  }
  function interpolatedPath(from, to, p) {
    const blend = (a,b) => a.map((v,i) => [mix(v[0],b[i][0],p),mix(v[1],b[i][1],p)]);
    return contoursPath(blend(from.outer,to.outer),blend(from.inner,to.inner));
  }
  const received = regions.map((c,index) => {
    const result = [];
    for (const [count,radius,offset] of [[10,.76,.15],[6,.43,.45]]) {
      for (let j=0;j<count;j++) {
        const a = TAU*j/count+offset, seed = 1+index*19+result.length;
        result.push({x:c.x+Math.cos(a)*c.r*radius, y:c.y+Math.sin(a)*c.r*radius,
          outer:distort(c.shape.outer,seed),inner:distort(c.shape.inner,seed), seed});
      }
    }
    return result;
  });

  function stateAt(seconds) {
    const t = Math.max(0,Math.min(DURATION,seconds));
    let phase = 0;
    phases.forEach(([start],i) => { if(t>=start) phase=i; });
    const phaseStart = phases[phase][0], next = phases[phase+1];
    return {t, title:phases[phase][1],
      titleOpacity:(phase ? ease(t,phaseStart,phaseStart+.3):1)*(next ? 1-ease(t,next[0]-.2,next[0]):1),
      fieldOpacity:t<40 ? 1-ease(t,23.5,24.5) : ease(t,40.3,41.3),
      overlapOpacity:ease(t,24,25)*(1-ease(t,40,41)),
      fieldZoom:mix(148/76,1,ease(t,6.5,9)),
      many:ease(t,6.5,8.5), labels:ease(t,1.6,2.4)*(1-ease(t,5.6,6.4)),
      overlapZoom:mix(1,1.6,ease(t,29,32.5)), candidates:ease(t,33.3,34.6),
      cameraFrame:ease(t,27,28)*(1-ease(t,29,30)), final:t>=40};
  }

  function glyphStateAt(regionIndex, glyphIndex, seconds) {
    const s = stateAt(seconds), c = regions[regionIndex], p = received[regionIndex][glyphIndex];
    const start = (s.final ? 42.5 : 13) + (glyphIndex%4)*1.05 + Math.floor(glyphIndex/4)*.16 + (regionIndex%3)*.16;
    const raw = clamp((s.t-start)/4.2), travel = ease(raw,0,1), morph = ease(raw,.06,.85);
    const dx = p.x-c.x, dy = p.y-c.y, bend = Math.sin(Math.PI*travel)*(1-travel)*.09;
    const x = c.x+dx*(1-travel)-dy*bend, y=c.y+dy*(1-travel)+dx*bend;
    const appearance = regionIndex===PRIMARY ? ease(s.t,1+glyphIndex*.055,2+glyphIndex*.055)*(glyphIndex<10 ? 1:s.many) : s.many;
    return {x,y,travel,morph,radius:mix(6.2,14,morph),
      opacity:(s.final ? 1 : appearance)*(1-ease(raw,.93,1)),
      path:interpolatedPath(p,c.shape,morph)};
  }

  const overlapRegions = [
    {x:240,y:240,r:112,shape:shapes[PRIMARY],color:regions[PRIMARY].color},
    {x:400,y:240,r:112,shape:shapes[9],color:regions[9].color}
  ];
  const shared = {x:315,y:267};
  const jagged = [[-1,-.45],[-.5,-.95],[-.25,-.31],[.28,-.65],[.45,-.12],[1,-.28],[.75,.45],[.1,.38],[-.12,1],[-.46,.29],[-.98,.54],[-.72,-.05]];

  function create(svg, heading) {
    function element(tag, attrs, parent=svg) {
      const node=document.createElementNS(NS,tag);
      Object.entries(attrs||{}).forEach(([key,value])=>node.setAttribute(key,String(value)));
      parent.appendChild(node);
      return node;
    }
    function set(node,attrs) {
      Object.entries(attrs).forEach(([key,value])=>{
        const next=String(value);
        if(node.getAttribute(key)!==next) node.setAttribute(key,next);
      });
    }
    function circle(c,parent) {
      return element('circle',{class:'correction-region',cx:c.x,cy:c.y,r:c.r,fill:c.color,'fill-opacity':.14,stroke:c.color,'stroke-opacity':.58,'stroke-width':1.4,'vector-effect':'non-scaling-stroke'},parent);
    }
    function codeword(c,parent,radius) {
      const group=element('g',{class:'codeword','data-shape':c.shape.name,transform:`translate(${c.x} ${c.y}) scale(${radius})`},parent);
      const d=contoursPath(c.shape.outer,c.shape.inner);
      element('path',{d,fill:'var(--stage)',stroke:'var(--stage)','stroke-width':5,'fill-rule':'evenodd','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},group);
      element('path',{d,fill:c.color,stroke:c.color,'stroke-width':1.1,'fill-rule':'evenodd','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},group);
      return group;
    }
    function receivedPath(parent) {
      return element('path',{class:'received-word',fill:'none',stroke:'#505a57','stroke-width':1.15,'stroke-linejoin':'round','fill-rule':'evenodd','vector-effect':'non-scaling-stroke'},parent);
    }

    const fieldLayer=element('g',{'data-layer':'field'});
    const camera=element('g',{},fieldLayer);
    const nodes=regions.map((c,i)=>{
      const group=element('g',{'data-region':i},camera);
      const boundary=circle(c,group);
      const glyphs=received[i].map(()=>receivedPath(group));
      const target=codeword(c,group,14);
      const rgb=c.color.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16));
      return {group,boundary,glyphs,target,rgb};
    });

    const labels=element('g',{'data-layer':'intro-labels',fill:'#606968','font-family':'Arial, sans-serif','font-size':14});
    const text=(x,y,value,anchor='middle')=>{
      const node=element('text',{x,y,'text-anchor':anchor},labels); node.textContent=value;
    };
    text(320,295,'Valid codeword'); text(320,414,'Correction region'); text(487,193,'Received word','start');
    element('path',{d:'M437,201L478,189',fill:'none',stroke:'#8d9691','stroke-width':1},labels);

    const overlapLayer=element('g',{'data-layer':'overlap',opacity:0});
    const overlapCamera=element('g',{},overlapLayer);
    overlapRegions.forEach(c=>circle(c,overlapCamera));
    const context=element('g',{},overlapCamera);
    overlapRegions.forEach((c,i)=>{
      for(let j=0;j<10;j++) {
        const a=TAU*j/10+.16, x=c.x+Math.cos(a)*84, y=c.y+Math.sin(a)*84;
        if(Math.hypot(x-overlapRegions[1-i].x,y-overlapRegions[1-i].y)<128) continue;
        const node=receivedPath(context), seed=i*20+j;
        set(node,{d:contoursPath(distort(c.shape.outer,seed),distort(c.shape.inner,seed)),transform:`translate(${x} ${y}) scale(7)`});
      }
    });
    const candidates=element('g',{'data-layer':'candidates',opacity:0},overlapCamera);
    overlapRegions.forEach(c=>{
      const dx=c.x-shared.x,dy=c.y-shared.y,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
      const sx=shared.x+ux*23,sy=shared.y+uy*23,ex=c.x-ux*28,ey=c.y-uy*28;
      element('path',{d:`M${sx},${sy}L${ex},${ey}`,fill:'none',stroke:c.color,'stroke-width':1.8,'stroke-dasharray':'4 4','stroke-linecap':'round'},candidates);
      element('path',{d:`M${ex-ux*6-uy*3},${ey-uy*6+ux*3}L${ex},${ey}L${ex-ux*6+uy*3},${ey-uy*6-ux*3}`,fill:'none',stroke:c.color,'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'},candidates);
    });
    overlapRegions.forEach(c=>codeword(c,overlapCamera,21));
    const observation=element('path',{class:'ambiguous-word',d:contoursPath(jagged),transform:`translate(${shared.x} ${shared.y}) scale(20)`,fill:'var(--stage)',stroke:'#505a57','stroke-width':1.7,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},overlapCamera);
    const cameraFrame=element('rect',{x:192,y:169,width:256,height:142,rx:8,fill:'none',stroke:'#8d9691','stroke-width':1.2,'stroke-dasharray':'5 6'},overlapLayer);

    function render(seconds) {
      const s=stateAt(seconds);
      if(heading.textContent!==s.title) heading.textContent=s.title;
      heading.style.opacity=s.titleOpacity;
      set(fieldLayer,{opacity:s.fieldOpacity});
      set(overlapLayer,{opacity:s.overlapOpacity});
      set(labels,{opacity:s.labels});
      if(s.fieldOpacity>0) {
        const z=s.final ? 1:s.fieldZoom, cx=mix(320,regions[PRIMARY].x,s.final ? 1:ease(s.t,6.5,9));
        set(camera,{transform:`translate(${cx} 240) scale(${z}) translate(-240 -240)`});
        nodes.forEach((node,i)=>{
          const alpha=i===PRIMARY ? 1:(s.final ? 1:s.many);
          set(node.group,{opacity:alpha});
          if(alpha===0) return;
          set(node.boundary,{opacity:i===PRIMARY ? ease(s.t,.25,1.25):1});
          node.glyphs.forEach((glyph,j)=>{
            const g=glyphStateAt(i,j,s.t);
            const color=`rgb(${INK.map((v,k)=>Math.round(mix(v,node.rgb[k],g.morph))).join(',')})`;
            set(glyph,{d:g.path,transform:`translate(${round(g.x)} ${round(g.y)}) scale(${round(g.radius)})`,opacity:g.opacity,stroke:color,fill:regions[i].color,'fill-opacity':g.morph});
          });
        });
      }
      if(s.overlapOpacity>0) {
        set(overlapCamera,{transform:`translate(320 240) scale(${s.overlapZoom}) translate(-320 -240)`});
        set(context,{opacity:mix(.40,.15,ease(s.t,29,32.5))});
        set(candidates,{opacity:s.candidates});
        set(cameraFrame,{opacity:s.cameraFrame});
        // The shared observation never moves or morphs toward either candidate.
        set(observation,{opacity:ease(s.t,24.6,25.7)});
      }
    }
    return {duration:DURATION,render};
  }

  window.CorrectionRegionsAnimation={create,stateAt,glyphStateAt,duration:DURATION,
    geometry:{regions,received,shapes,overlapRegions,shared,jagged},contoursPath};
})();
