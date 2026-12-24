(() => {
  'use strict';
  const M = MathLab, $ = id => document.getElementById(id);
  const pages = [
    ['collatz','↗','Collatz','Collatz Lab','Iterate the 3n + 1 rule and inspect the trajectory of any positive integer.','A finite trajectory reaching 1 verifies only that starting value. The general conjecture remains open.'],
    ['cuboid','◇','Perfect cuboid','Perfect Cuboid Finder','Search for integer edge lengths whose face diagonals and space diagonal are all integers.','The search checks a bounded range of distinct positive edges. Equal edges cannot have an integer face diagonal. A finite search cannot rule out larger solutions.'],
    ['goldbach','⊕','Goldbach','Goldbach Explorer','Find every unordered prime pair that adds up to a chosen even integer.','The strong Goldbach conjecture states that every even integer greater than 2 is a sum of two primes. Checking examples does not prove it.'],
    ['twins','Ⅱ','Twin primes','Twin Prime Explorer','Find prime pairs separated by two up to a chosen bound.','The twin prime conjecture predicts infinitely many such pairs. A finite search cannot establish infinitude.'],
    ['odd','∑','Odd perfect numbers','Odd Perfect Number Search','Compare odd integers with the sum of their proper divisors.','An odd perfect number would equal the sum of its proper divisors. No such number is known. This search checks only the selected range.'],
    ['straus','÷','Erdős–Straus','Erdős–Straus Explorer','Find three unit fractions whose sum is 4/n.','The Erdős–Straus conjecture proposes a solution for every integer n ≥ 2. Finding a decomposition verifies the selected case only.'],
    ['unit','⌗','Unit distances','Unit Distance Lab','Arrange points and maximize the number of pairs separated by exactly one unit.','This explorer restricts points to a 21 × 21 integer grid with five grid steps per unit. Its heuristic search does not establish the optimum over the plane.'],
    ['distinct','⋮','Distinct distances','Distinct Distance Lab','Arrange points to minimize the number of different distances between them.','The grid restriction and heuristic limit this experiment. A best result here is not a proof of the global minimum in the plane.']
  ];
  let page = 'collatz', result = null, token = 0, points = initialPoints();
  function initialPoints() { return Array.from({length:16}, (_,i) => [(i % 4)*5, Math.floor(i/4)*5]); }
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function metrics(items) { $('metrics').innerHTML = items.map(([k,v]) => `<div class="metric"><small>${escape(k)}</small><strong>${escape(v)}</strong></div>`).join(''); }
  function status(s) { $('status').textContent = s; }
  function field(id,label,value,type='number',extra='') { return `<label>${label}<input id="${id}" type="${type}" value="${value}" ${extra}></label>`; }
  function button(id,label,secondary=false) { return `<button id="${id}" class="${secondary?'secondary':'primary'}">${label}</button>`; }
  function bind(id, fn) { $(id).addEventListener('click', () => { try { fn(); } catch(e) { status(e.message + (result ? " Previous results remain available for export." : "")); } }); }
  function integer(id,min,max) { const s = $(id).value.trim(); if (!/^\d+$/.test(s)) throw Error('Enter a whole number.'); const n=Number(s); if (!Number.isSafeInteger(n)||n<min||n>max) throw Error(`Enter a number from ${min} to ${max}.`); return n; }
  function canvas(draw) {
    $('visual').innerHTML = '<canvas aria-label="Experiment visualization"></canvas>';
    const c = $('visual').querySelector('canvas');
    const render = () => { const w=c.clientWidth, h=c.clientHeight, d=window.devicePixelRatio||1; if(!w||!h)return; c.width=w*d; c.height=h*d; const ctx=c.getContext('2d'); ctx.scale(d,d); draw(ctx,w,h,c); };
    c.redraw=render; render(); return c;
  }
  function logValue(s) { const t=String(s); return t.length-1+Math.log10(Number(t.slice(0,15))/10**(Math.min(15,t.length)-1)); }
  let stopPlayback = () => {};
  function plot(values, progress) {
    const ys=values.map(logValue), max=Math.max(1,...ys);
    return canvas((ctx,w,h) => {
      const left=52,right=w-18,top=20,bottom=h-35;
      ctx.font='11px system-ui'; ctx.fillStyle='#9daec2'; ctx.strokeStyle='#293748';
      for(let i=0;i<=4;i++){ const y=bottom-(bottom-top)*i/4; ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(`10^${(max*i/4).toFixed(1)}`,3,y+4); }
      ctx.strokeStyle='#73dfc4';ctx.lineWidth=2;ctx.beginPath();
      const end=progress ? progress() : ys.length-1;
      for(let i=0;i<=end;i++){
        const x=left+(right-left)*i/Math.max(1,ys.length-1),y=bottom-(bottom-top)*ys[i]/max;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
      const x=left+(right-left)*end/Math.max(1,ys.length-1),y=bottom-(bottom-top)*ys[end]/max;
      ctx.fillStyle='#73dfc4';ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#9daec2';ctx.fillText('Step 0',left,h-10);ctx.fillText(`Step ${values.length-1}`,Math.max(left,right-65),h-10);
    });
  }
  function listPlayback() {
    stopPlayback();document.querySelector('.playback')?.remove();
    const rows=Array.from($('visual').querySelectorAll('.result-row'));
    if(!rows.length)return;
    const controls=document.createElement('div');controls.className='playback';
    controls.innerHTML='<div class="playback-buttons"><button id="play" class="primary" type="button">Play</button>'+
      '<button id="forward" class="secondary" type="button">Next pair</button>'+
      '<button id="rewind" class="secondary" type="button">Reset</button>'+
      '<label>Speed <select id="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>'+
      '<label class="timeline">Pairs shown <input id="position" type="range" min="0" max="'+rows.length+'" value="'+rows.length+'"></label>'+
      '<div id="current-value" class="current-value"></div>';
    $('visual').after(controls);
    let position=rows.length,playing=false,frame=0,last=0,carry=0;
    const sync=()=>{
      rows.forEach((row,i)=>{row.hidden=i>=position;});
      $('position').value=String(position);$('current-value').textContent=position+' of '+rows.length+' pairs shown';
      $('play').textContent=playing?'Pause':'Play';$('forward').disabled=position===rows.length;
    };
    const pause=()=>{playing=false;cancelAnimationFrame(frame);last=0;carry=0;};
    stopPlayback=()=>{pause();stopPlayback=()=>{};};
    const move=n=>{pause();position=Math.max(0,Math.min(rows.length,n));sync();};
    const tick=now=>{
      if(!playing)return;
      if(!last)last=now;
      carry+=(now-last)*8*Number($('speed').value)/1000;last=now;
      const advance=Math.floor(carry);
      if(advance>0){carry-=advance;position=Math.min(rows.length,position+advance);if(position===rows.length)pause();sync();}
      if(playing)frame=requestAnimationFrame(tick);
    };
    $('play').addEventListener('click',()=>{
      if(playing){pause();sync();return;}
      if(position===rows.length)position=0;
      playing=true;sync();frame=requestAnimationFrame(tick);
    });
    $('forward').addEventListener('click',()=>move(position+1));
    $('rewind').addEventListener('click',()=>move(0));
    $('position').addEventListener('input',()=>move(Number($('position').value)));
    sync();
  }
  function runCollatz() {
    const s=$('start').value.trim(); if(!/^\d{1,100}$/.test(s)||BigInt(s)<1n) throw Error('Enter a positive integer of up to 100 digits.');
    const r=M.collatz(s); stopPlayback(); document.querySelector('.playback')?.remove(); result={experiment:page,start:s,stepLimit:10000,...r};
    metrics([['Steps',r.steps],['Peak value',r.peak],['Reached 1',r.reachedOne?'Yes':'Step limit']]);
    let position=r.steps, playing=false, frame=0, last=0, carry=0;
    const chart=plot(r.values,()=>position);
    const controls=document.createElement('div');
    controls.className='playback';
    controls.innerHTML='<div class="playback-buttons"><button id="play" class="primary" type="button">Play</button>'+
      '<button id="back" class="secondary" type="button" aria-label="Previous step">← Step</button>'+
      '<button id="forward" class="secondary" type="button" aria-label="Next step">Step →</button>'+
      '<button id="rewind" class="secondary" type="button">Reset</button>'+
      '<label>Speed <select id="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>'+
      '<label class="timeline">Sequence position <input id="position" type="range" min="0" max="'+r.steps+'" value="'+position+'"></label>'+
      '<div id="current-value" class="current-value"></div>';
    $('visual').after(controls);
    const sync=()=>{
      $('position').value=String(position);
      $('current-value').textContent='Step '+position+' of '+r.steps+' · Value '+r.values[position];
      $('play').textContent=playing?'Pause':'Play';
      $('back').disabled=position===0;
      $('forward').disabled=position===r.steps;
      $('play').disabled=r.steps===0;
      chart.redraw();
    };
    const pause=()=>{playing=false;cancelAnimationFrame(frame);last=0;carry=0;};
    stopPlayback=()=>{pause();stopPlayback=()=>{};};
    const tick=now=>{
      if(!playing)return;
      if(!last)last=now;
      carry+=(now-last)*12*Number($('speed').value)/1000;last=now;
      const advance=Math.floor(carry);
      if(advance>0){carry-=advance;position=Math.min(r.steps,position+advance);if(position===r.steps)pause();sync();}
      if(playing)frame=requestAnimationFrame(tick);
    };
    $('play').addEventListener('click',()=>{
      if(playing){pause();sync();return;}
      if(position===r.steps)position=0;
      playing=true;sync();frame=requestAnimationFrame(tick);
    });
    const move=p=>{pause();position=Math.max(0,Math.min(r.steps,p));sync();};
    $('back').addEventListener('click',()=>move(position-1));
    $('forward').addEventListener('click',()=>move(position+1));
    $('rewind').addEventListener('click',()=>move(0));
    $('position').addEventListener('input',()=>move(Number($('position').value)));
    sync();
    status('Play the trajectory or move through individual steps. The vertical scale is logarithmic.');
  }
  function collatzPage() {
    $('panel-title').textContent='Sequence trajectory';
    $('controls').innerHTML=field('start','Starting integer','27','text','inputmode="numeric"')+button('run','Run sequence');
    bind('run',runCollatz); runCollatz();
  }
  function goldbachPage() {
    $('panel-title').textContent='Prime pairs';
    $('controls').innerHTML=field('even','Even integer','100','number','min="4" max="1000000" step="2"')+button('run','Find pairs');
    const run=()=>{ const n=integer('even',4,1000000); if(n%2)throw Error('Enter an even integer.'); const pairs=M.goldbach(n,M.primeSieve(n)); result={experiment:page,n,pairs};
      metrics([['Even integer',n],['Prime pairs',pairs.length],['First pair',pairs.length?pairs[0].join(' + '):'None']]);
      $('visual').innerHTML='<div class="result-list">'+pairs.slice(0,500).map(([a,b],i)=>`<div class="result-row"><span>Pair ${i+1}</span><strong>${a} + ${b} = ${n}</strong></div>`).join('')+'</div>';
      listPlayback();
      status(`Found ${pairs.length} unordered pairs. ${pairs.length>500?'Showing the first 500; export includes all.':'Each pair is listed once.'}`);
    }; bind('run',run); run();
  }
  function numberTheoryPage() {
    const kind = page;
    const straus = kind === 'straus', twins = kind === 'twins';
    $('panel-title').textContent = straus ? 'Unit fraction decomposition' : twins ? 'Twin prime pairs' : 'Divisor sum search';
    $('controls').innerHTML = field('bound', straus ? 'Integer n' : 'Upper bound',
      straus ? '35' : '10000', 'number', 'min="2" max="' + (straus ? 5000 : 1000000) + '"') + button('run','Run search');
    const run = () => {
      const n = integer('bound', 2, straus ? 5000 : 1000000);
      if (twins) {
        const pairs = M.twinPrimes(n);
        result = { experiment: page, upperBound: n, pairs };
        metrics([['Upper bound',n],['Twin pairs',pairs.length],['Last pair',pairs.length ? pairs[pairs.length-1].join(', ') : 'None']]);
        $('visual').innerHTML = '<div class="result-list">' + pairs.slice(0,500).map(([a,b],i) =>
          '<div class="result-row"><span>Pair '+(i+1)+'</span><strong>'+a+', '+b+'</strong></div>').join('') + '</div>';
        listPlayback();
        status(pairs.length ? 'Showing up to 500 pairs. Export includes all pairs.' : 'No twin prime pairs within this bound.');
      } else if (straus) {
        const triple = M.erdosStraus(n);
        result = { experiment: page, n, denominators: triple };
        metrics([['Integer',n],['Solution',triple ? 'Found' : 'None found'],['Terms',triple ? 3 : 0]]);
        $('visual').innerHTML = '<div class="fraction-result">' + (triple ? '4 / '+n+' = '+triple.map(d=>'1 / '+d).join(' + ') : 'No decomposition found.') + '</div>';
        status('Search uses integer arithmetic and ordered denominators a ≤ b ≤ c.');
      } else {
        const r = M.oddPerfectSearch(n);
        result = { experiment: page, upperBound: n, ...r };
        metrics([['Odd integers checked',r.checked],['Perfect numbers',r.matches.length],['Smallest gap',r.closest.length ? r.closest[0].gap : '—']]);
        $('visual').innerHTML = '<div class="result-list">' + r.closest.map(v =>
          '<div class="result-row"><span>n = '+v.n+'</span><strong>Sum '+v.properDivisorSum+' · gap '+v.gap+'</strong></div>').join('') + '</div>';
        status(r.checked ? 'Closest divisor sums by absolute gap, for odd integers from 3 through the bound.' : 'No odd integers from 3 through this bound.');
      }
    };
    bind('run',run); run();
  }
  function boxDraw() {
    canvas((ctx,w,h)=>{
      const scale=Math.min(w/340,h/250), ox=w/2-105*scale, oy=h/2+62*scale;
      const p=[[0,0],[150,0],[205,-42],[55,-42],[0,-100],[150,-100],[205,-142],[55,-142]].map(([x,y])=>[ox+x*scale,oy+y*scale]);
      ctx.strokeStyle='#73dfc4';ctx.lineWidth=2;
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(...p[a]);ctx.lineTo(...p[b]);ctx.stroke();});
      ctx.setLineDash([5,5]);ctx.strokeStyle='#8aaeff';ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[6]);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#9daec2';ctx.font='12px system-ui';ctx.fillText('Schematic box',ox,Math.min(h-8,oy+24));
    });
  }
  function cuboidPage() {
    $('panel-title').textContent='Bounded integer search';
    $('controls').innerHTML=field('bound','Maximum edge','150','number','min="3" max="500"')+button('run','Start search')+button('stop','Stop',true);
    metrics([['Maximum edge','—'],['Face matches','—'],['Perfect cuboids','—']]);boxDraw();status('Choose a maximum edge up to 500 and start the search.');
    bind('stop',()=>{if(!result || result.complete){status('No search is running.');return;} token++;status('Search stopped. Export contains the completed portion.');});
    bind('run',()=>{
      const max=integer('bound',3,500), current=++token, gen=M.cuboidSearch(max);
      result={experiment:page,max,throughA:0,checkedAfterFaceFilter:0,faceMatches:0,matches:[],complete:false};
      const tick=()=>{if(current!==token)return; let next; const until=performance.now()+20;
        do { next=gen.next(); if(next.done)break; const v=next.value; result.throughA=v.a;result.checkedAfterFaceFilter=v.checkedAfterFaceFilter;result.faceMatches=v.faceMatches;result.matches.push(...v.matches); } while(performance.now()<until);
        result.complete=next.done;metrics([['Maximum edge',max],['Face matches',result.faceMatches],['Perfect cuboids',result.matches.length]]);
        status(next.done?`Search complete. ${result.checkedAfterFaceFilter} triples passed the first face filter.`:`Searching… smallest edge ${result.throughA} of ${max}.`);
        if(!next.done)setTimeout(tick,0);
      };tick();
    });
  }
  function geometryPage() {
    const unit=page==='unit'; $('panel-title').textContent=unit?'Point arrangement':'Distance minimization';
    $('controls').innerHTML=field('seed','Random seed','42','number','min="0" max="4294967295"')+field('iterations','Iterations','2000','number','min="1" max="20000"')+button('run','Optimize')+button('reset','Reset grid',true);
    function update() {
      const g=M.geometry(points);result={experiment:page,gridStepsPerUnit:5,points:points.map(p=>[...p]),distinctDistances:g.distinct,unitPairs:g.unitEdges.length};
      metrics([['Points',points.length],['Unit pairs',g.unitEdges.length],['Distinct distances',g.distinct]]);
      const c=canvas((ctx,w,h,el)=>{
        const size=Math.min(w-42,h-34), x0=(w-size)/2,y0=(h-size)/2, step=size/20;
        el.grid={x0,y0,step};ctx.strokeStyle='#253447';ctx.lineWidth=1;
        for(let i=0;i<=20;i++){ctx.beginPath();ctx.moveTo(x0+i*step,y0);ctx.lineTo(x0+i*step,y0+size);ctx.moveTo(x0,y0+i*step);ctx.lineTo(x0+size,y0+i*step);ctx.stroke();}
        ctx.strokeStyle='#477e80';ctx.lineWidth=1.5;
        g.unitEdges.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(x0+points[a][0]*step,y0+size-points[a][1]*step);ctx.lineTo(x0+points[b][0]*step,y0+size-points[b][1]*step);ctx.stroke();});
        points.forEach(([x,y],i)=>{ctx.fillStyle='#73dfc4';ctx.beginPath();ctx.arc(x0+x*step,y0+size-y*step,4.5,0,2*Math.PI);ctx.fill();ctx.fillStyle='#9daec2';ctx.font='10px system-ui';ctx.fillText(String(i+1),x0+x*step+5,y0+size-y*step-5);});
      });
      c.addEventListener('click',e=>{const r=c.getBoundingClientRect(),{x0,y0,step}=c.grid;const x=Math.round((e.clientX-r.left-x0)/step),y=20-Math.round((e.clientY-r.top-y0)/step);if(x<0||x>20||y<0||y>20)return;
        const index=points.findIndex(p=>p[0]===x&&p[1]===y);if(index>=0){if(points.length>2)points.splice(index,1);}else if(points.length<40)points.push([x,y]);update();status('Click an empty grid position to add a point, or an existing point to remove it.');});
    }
    bind('run',()=>{const seed=integer('seed',0,4294967295),iterations=integer('iterations',1,20000),startingPoints=points.map(p=>[...p]);points=M.optimize(points,unit?'unit':'distinct',iterations,seed);update();result.optimization={seed,iterations,startingPoints};status(`Optimization finished with seed ${seed} and ${iterations} iterations.`);});
    bind('reset',()=>{points=initialPoints();update();status('Grid reset. Click positions to edit points.');});
    update();status('Click an empty grid position to add a point, or an existing point to remove it.');
  }
  function select(id) {
    stopPlayback();document.querySelector('.playback')?.remove();token++;page=id;result=null;const p=pages.find(p=>p[0]===id);
    document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.id===id);b.setAttribute('aria-current',b.dataset.id===id?'page':'false');});
    $('crumb').textContent=p[2];$('category').textContent='OPEN PROBLEM / '+p[2].toUpperCase();$('title').textContent=p[3];$('description').textContent=p[4];$('note').textContent=p[5];
    if(id==='collatz')collatzPage();else if(id==='goldbach')goldbachPage();else if(id==='cuboid')cuboidPage();else if(['twins','odd','straus'].includes(id))numberTheoryPage();else geometryPage();
  }
  $('navigation').innerHTML=pages.map(([id,icon,label])=>`<button data-id="${id}"><span class="nav-icon">${icon}</span>${label}</button>`).join('');
  document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>select(b.dataset.id)));
  $('export').addEventListener('click',()=>{if(!result){status('Run an experiment before exporting.');return;}const blob=new Blob([JSON.stringify(result,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`math-lab-${page}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  window.addEventListener('resize',()=>{const c=$('visual').querySelector('canvas');if(c&&c.redraw)c.redraw();});
  select('collatz');
})();
