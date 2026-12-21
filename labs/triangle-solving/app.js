(() => {
  const $=id=>document.getElementById(id);
  const {bank,model,check,exact}=Triangle;
  const tasks=bank.map(model), example=tasks[0];
  const validTabs=['theory','example','practice'];
  const validLayers=['angle','height','median','bisector','in','out'];
  const state={tab:validTabs.includes(Lab.urlState.get('tab','theory'))?Lab.urlState.get('tab','theory'):'theory',
    task:Math.max(1,tasks.findIndex(m=>m.task.id===Lab.urlState.get('task','asa'))),
    layers:new Set(Lab.urlState.get('layers','angle').split(',').filter(x=>validLayers.includes(x))),
    step:0, answers:{}, focus:null};
  const math=tex=>`$${tex}$`;
  const formula=tex=>`<div class="formula">${math(tex)}</div>`;
  const answerTex=f=>f.tex+(f.angleDegrees?'^\\circ':'');
  const current=()=>state.tab==='practice'?tasks[state.task]:example;
  function renderMath(el) { renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false}); }
  function controls() {
    document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===state.tab);b.setAttribute('aria-pressed',b.dataset.tab===state.tab);});
    document.querySelectorAll('[data-layer]').forEach(b=>{b.classList.toggle('active',state.layers.has(b.dataset.layer));b.setAttribute('aria-pressed',state.layers.has(b.dataset.layer));});
    Lab.urlState.set({tab:state.tab,task:tasks[state.task].task.id,layers:[...state.layers].join(',')});
  }
  function diagram() {
    const m=current(), [a,b,c]=m.sides;
    const x=(b*b+c*c-a*a)/(2*c), y=2*m.S/c;
    const pts=[[0,0],[c,0],[x,y]];
    const [A,B,C]=pts;
    const inCenter=[(a*A[0]+b*B[0]+c*C[0])/m.P,(a*A[1]+b*B[1]+c*C[1])/m.P];
    const outCenter=[c/2,(b*b-c*x)/(2*y)];
    const r=m.S/m.p, R=a*b*c/(4*m.S);
    const add=(p,q)=>[p[0]+q[0],p[1]+q[1]], sub=(p,q)=>[p[0]-q[0],p[1]-q[1]],mul=(p,k)=>[p[0]*k,p[1]*k];
    const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
    const midd=(p,q)=>mul(add(p,q),.5);
    const norm=p=>mul(p,1/Math.hypot(...p));
    const feet=pts.map((p,i)=>{const q=pts[(i+1)%3],d=sub(pts[(i+2)%3],q);return add(q,mul(d,dot(sub(p,q),d)/dot(d,d)));});
    const bis=pts.map((p,i)=>{const q=pts[(i+1)%3],z=pts[(i+2)%3],u=m.sides[(i+1)%3],v=m.sides[(i+2)%3];return mul(add(mul(q,u),mul(z,v)),1/(u+v));});
    // В формуле деления стороны вес вершины Q равен длине противоположной ей стороны.
    const layers=new Set(state.layers);
    if(state.focus && validLayers.includes(state.focus.layer)) layers.add(state.focus.layer);
    const bounds=[...pts];
    if(layers.has('height')) bounds.push(...feet);
    if(layers.has('out')) bounds.push([outCenter[0]-R,outCenter[1]-R],[outCenter[0]+R,outCenter[1]+R]);
    const minX=Math.min(...bounds.map(p=>p[0])),maxX=Math.max(...bounds.map(p=>p[0]));
    const minY=Math.min(...bounds.map(p=>p[1])),maxY=Math.max(...bounds.map(p=>p[1]));
    const scale=Math.min(380/(maxX-minX),255/(maxY-minY));
    const screen=p=>[240+(p[0]-(minX+maxX)/2)*scale,175-(p[1]-(minY+maxY)/2)*scale];
    const pos=p=>screen(p).join(',');
    const line=(p,q,color,width=2,dash='')=>{const [x1,y1]=screen(p),[x2,y2]=screen(q);return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash?'stroke-dasharray="'+dash+'"':''} stroke-linecap="round"/>`;};
    const circle=(p,r,color,fill='none',w=1.8)=>{const [cx,cy]=screen(p);return `<circle cx="${cx}" cy="${cy}" r="${r*scale}" stroke="${color}" stroke-width="${w}" fill="${fill}"/>`;};
    const label=(p,s,dx=0,dy=0)=>{const [x,y]=screen(p);return `<text x="${x+dx}" y="${y+dy}" text-anchor="middle" dominant-baseline="middle">${s}</text>`;};
    const colored={angle:'#d97706',height:'#d97706',median:'#2563eb',bisector:'#a855f7',in:'#169870',out:'#64748b'};
    const focus=(l,i)=>state.focus?.layer===l&&(state.focus.vertex===null||state.focus.vertex===i);
    const center=mul(add(add(A,B),C),1/3);
    let svg='';
    if(layers.has('out')) svg+=circle(outCenter,R,colored.out,'none',focus('out',null)?3:1.6)+circle(outCenter,3/scale,colored.out,colored.out)+line(outCenter,A,colored.out,2,'5 4')+label(outCenter,'O',9,-10);
    svg+=`<polygon points="${pts.map(pos).join(' ')}" fill="${state.focus?.layer==='area'?'#fbbf2455':'#3b82f60a'}" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>`;
    if(layers.has('in')) svg+=circle(inCenter,r,colored.in,'none',focus('in',null)?3:1.8)+circle(inCenter,3/scale,colored.in,colored.in)+label(inCenter,'I',9,-10)+line(inCenter,[inCenter[0],0],colored.in,2,'5 4');
    const features={height:feet,median:pts.map((p,i)=>midd(pts[(i+1)%3],pts[(i+2)%3])),bisector:bis};
    for(const [type,ends] of Object.entries(features)) if(layers.has(type)) pts.forEach((p,i)=>{
      if(type==='height') {const q=pts[(i+1)%3],z=pts[(i+2)%3];if(dot(sub(ends[i],q),sub(ends[i],z))>0) svg+=line(ends[i],dot(sub(ends[i],q),sub(ends[i],q))<dot(sub(ends[i],z),sub(ends[i],z))?q:z,colored.height,1.3,'4 4');}
      svg+=line(p,ends[i],colored[type],focus(type,i)?3.8:1.7,type==='height'?'6 4':'');
      svg+=circle(ends[i],2.5/scale,colored[type],colored[type]);
    });
    if(layers.has('bisector')) bis.forEach((p,i)=>{
      const direction=norm(sub(p,center));
      svg+=label(p,['D','E','F'][i],direction[0]*32,-direction[1]*32);
    });
    const angleGroups=[];
    pts.forEach((p,i)=>{
      const q=pts[(i+1)%3],z=pts[(i+2)%3], mid=midd(q,z), outside=norm(sub(mid,center));
      if(focus('side',i)) svg+=line(q,z,'#2563eb',3.8);
      svg+=label(mid,['a','b','c'][i],outside[0]*15,-outside[1]*15);
      const direction=norm(sub(p,center));svg+=label(p,['A','B','C'][i],direction[0]*17,-direction[1]*17);
      if(layers.has('angle')) {
        const directionQ=norm(sub(q,p)), directionZ=norm(sub(z,p));
        const arcR=Math.min(32/scale,Math.hypot(...sub(q,p))*.25,Math.hypot(...sub(z,p))*.25);
        const width=focus('angle',i)?3:1.6;
        if(Math.abs(m.deg[i]-90)<1e-8) {
          const radius=arcR*.55;
          const u=add(p,mul(directionQ,radius)),v=add(p,mul(directionZ,radius));
          const corner=add(u,mul(directionZ,radius));
          svg+=`<path data-angle="${i}" d="M ${pos(u)} L ${pos(corner)} L ${pos(v)}" fill="none" stroke="${colored.angle}" stroke-width="${width}"/>`;
        } else {
          let group=angleGroups.findIndex(angle=>Math.abs(angle-m.deg[i])<1e-8);
          if(group===-1) {angleGroups.push(m.deg[i]);group=angleGroups.length-1;}
          const count=group+1;
          for(let j=0;j<count;j++) {
            const radius=arcR*(1-.23*(count-1-j));
            const u=add(p,mul(directionQ,radius)),v=add(p,mul(directionZ,radius));
            svg+=`<path data-angle="${i}" d="M ${pos(u)} A ${radius*scale} ${radius*scale} 0 0 0 ${pos(v)}" fill="none" stroke="${colored.angle}" stroke-width="${width}"/>`;
          }
        }
      }
    });
    $('diagram').innerHTML=svg;
  }
  const theory=[
    ['Обозначения и сумма углов','Стороны $a=BC$, $b=CA$, $c=AB$ лежат напротив углов $A$, $B$, $C$.', 'A+B+C=180^\\circ'],
    ['Теорема синусов','Если известна сторона и угол напротив неё, можно связать их с другими сторонами и углами.', '\\frac a{\\sin A}=\\frac b{\\sin B}=\\frac c{\\sin C}=2R'],
    ['Теорема косинусов','По двум сторонам и углу между ними найдём третью сторону. По трём сторонам найдём косинусы углов. Для нетабличного угла косинуса достаточно: на отрезке от 0° до 180° он однозначно задаёт угол.','a^2=b^2+c^2-2bc\\cos A','\\cos A=\\frac{b^2+c^2-a^2}{2bc}'],
    ['Какие три элемента известны?','Три стороны — применяем теорему косинусов. Сторона и два угла — сначала находим третий угол, затем применяем теорему синусов. Две стороны и угол между ними — теорема косинусов. Две стороны и угол напротив одной из них — теорема синусов или косинусов. В последнем случае возможны два, одно или ни одного решения: нужно проверить оба варианта, положительность сторон и сумму углов.'],
    ['Площадь','Выбираем формулу по известным величинам. $p$ — полупериметр.', 'P=a+b+c,\\quad p=\\frac P2','S=\\frac12 ah_a','S=\\frac12 bc\\sin A','S=\\sqrt{p(p-a)(p-b)(p-c)}','S=pr,\\quad S=\\frac{abc}{4R}'],
    ['Радиусы окружностей','Радиус вписанной окружности — расстояние от центра до любой стороны. Радиус описанной — расстояние от центра до любой вершины.', 'r=\\frac Sp,\\quad R=\\frac{abc}{4S}','R=\\frac{a}{2\\sin A}'],
    ['Высоты','Высоту опускаем перпендикулярно на прямую, содержащую сторону. В тупоугольном треугольнике некоторые высоты выходят за пределы треугольника.','h_a=\\frac{2S}{a},\\quad h_b=\\frac{2S}{b},\\quad h_c=\\frac{2S}{c}'],
    ['Медианы','Медиана соединяет вершину с серединой противоположной стороны. Остальные две формулы получаются перестановкой букв.','m_a=\\frac12\\sqrt{2b^2+2c^2-a^2}'],
    ['Биссектрисы','Пусть $AD$ — биссектриса угла $A$, $D$ лежит на стороне $BC$. По теореме о биссектрисе она делит противоположную сторону пропорционально прилежащим сторонам. Сначала найдём отрезки $BD$ и $DC$, затем длину биссектрисы. Для других вершин рассуждение аналогично.','\\frac{BD}{DC}=\\frac{AB}{AC}=\\frac cb','BD+DC=a','BD=\\frac{ac}{b+c},\\quad DC=\\frac{ab}{b+c}','l_a=AD=\\sqrt{bc-BD\\cdot DC}'],
  ];
  function bisectorTheoryDiagram() {
    return `<svg class="bisector-theory-diagram" viewBox="0 0 310 212" role="img" aria-label="Треугольник ABC, биссектриса AD делит сторону BC на отрезки BD и DC. Стороны AB равна c, AC равна b.">
      <path d="M 115 30 L 30 160 L 270 160 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 30 160 H 134.24" stroke="var(--accent)" stroke-width="3"/>
      <path d="M 134.24 160 H 270" stroke="var(--warm)" stroke-width="3"/>
      <path d="M 115 30 L 134.24 160" stroke="var(--target)" stroke-width="3"/>
      <path d="M 102.96 48.41 A 22 22 0 0 0 118.22 51.76 M 118.22 51.76 A 22 22 0 0 0 131.85 44.13" fill="none" stroke="var(--target)" stroke-width="1.7"/>
      <circle cx="134.24" cy="160" r="3" fill="currentColor"/>
      <g fill="currentColor" text-anchor="middle">
        <text x="115" y="17">A</text><text x="20" y="175">B</text><text x="280" y="175">C</text><text x="134.24" y="177">D</text>
        <text x="59" y="88" font-style="italic">c</text><text x="207" y="88" font-style="italic">b</text>
        <text x="82" y="198" fill="var(--accent)">BD</text><text x="203" y="198" fill="var(--warm)">DC</text>
        <text x="140" y="100" fill="var(--target)">AD</text>
      </g>
    </svg>`;
  }
  function theoryHtml() {
    return `<h2>Теория</h2><p>Выберите формулу, которая использует уже известные элементы.</p><div class="formula-list">${theory.map(([title,desc,...forms],i)=>`<details ${i===0?'open':''}><summary>${title}</summary><p>${desc}</p>${title==='Биссектрисы'?bisectorTheoryDiagram():''}${forms.map(formula).join('')}</details>`).join('')}</div><h2 style="margin-top:24px">Задания</h2><div class="btn-row"><button class="btn primary" data-go="example">К подробному разбору</button><button class="btn" data-go="practice">К практике</button></div>`;
  }
  const exampleIntermediate={
    A:'\\frac{196+225-169}{420}=\\frac{252}{420}',
    B:'\\frac{225+169-196}{390}=\\frac{198}{390}',
    C:'\\frac{169+196-225}{364}=\\frac{140}{364}',
    S:'\\sqrt{21\\cdot8\\cdot7\\cdot6}=\\sqrt{7056}',
    R:'\\frac{2730}{336}',
    h_a:'\\frac{168}{13}', h_b:'\\frac{168}{14}', h_c:'\\frac{168}{15}',
    m_a:'\\frac12\\sqrt{392+450-169}=\\frac{\\sqrt{673}}2',
    m_b:'\\frac12\\sqrt{450+338-196}=\\frac{\\sqrt{592}}2',
    m_c:'\\frac12\\sqrt{338+392-225}=\\frac{\\sqrt{505}}2',
    l_a:'\\sqrt{210-\\frac{35490}{841}}=\\sqrt{\\frac{141120}{841}}',
    l_b:'\\sqrt{195-\\frac{195}{4}}=\\sqrt{\\frac{585}{4}}',
    l_c:'\\sqrt{182-\\frac{4550}{81}}=\\sqrt{\\frac{10192}{81}}',
  };
  function stepsFor(m) {
    const steps=[{title:'Восстановим стороны',html:m.task.first,layer:'side',vertex:null,group:'Стороны'}];
    for(const f of m.fields.filter(f=>!['Стороны'].includes(f.group))) {
      const description=f.group==='Углы' ? `Подставим длины сторон в теорему косинусов.${f.angleDegrees?' Узнаём табличное значение.':' Получаем точный косинус угла.'}`:f.group==='Высоты'?'Выразим высоту из формулы площади.':f.group==='Медианы'?'Подставим три стороны в формулу медианы.':f.group==='Биссектрисы'?`Обозначим точку пересечения биссектрисы с противоположной стороной буквой ${math(f.segments.point)}. Найдём отрезки по теореме о биссектрисе.`:'Подставим ранее найденные величины.';
      const intermediate = m.task.id==='example' ? exampleIntermediate[f.key] : null;
      const result = f.angleDegrees ? `\\cos ${f.key}=${f.angleCos},\\qquad ${f.key}=${answerTex(f)}` : `${f.label}=${f.tex}`;
      // Отдельные строки сохраняют читаемость даже на телефоне.
      const segmentCalculations=f.segments?[f.segments.ratio,f.segments.sum,...f.segments.equations]:[];
      const calculations=[...segmentCalculations,f.formula, `=${f.substitution}`, ...(intermediate ? [`=${intermediate}`] : []), result];
      steps.push({title:math(f.label),html:`${description}${calculations.map(formula).join('')}`,layer:f.layer,vertex:f.vertex,group:f.group,key:f.key});
    }
    return steps;
  }
  function stepsHtml(m) {
    const steps=stepsFor(m);
    return `<ol class="steps">${steps.slice(0,state.step+1).map((s,i)=>`<li class="${i===state.step?'active':''}"><strong>${s.title}</strong><div>${s.html}</div></li>`).join('')}</ol><div class="btn-row"><button class="btn" id="previous-step" ${state.step===0?'disabled':''}>← Предыдущий шаг</button>${state.step<steps.length-1?'<button class="btn primary" id="next-step">Следующий шаг →</button>':''}<button class="btn" id="all-steps">Все шаги</button></div>`;
  }
  function answerBlock(m,group) {
    const fields=m.fields.filter(f=>f.group===group);
    const rows=fields.map(f=>f.given?`<div class="answer-item given"><span>${math(f.label)}</span><strong>${math(answerTex(f))}</strong><span>дано</span></div>`:`<div class="answer-item" data-field="${f.key}"><label for="input-${f.key}">${math(f.label)}</label><input id="input-${f.key}" data-answer="${f.key}" autocomplete="off" spellcheck="false" aria-label="${f.key}" placeholder="Ответ"><span class="result" aria-live="polite"></span></div>`).join('');
    const tools=fields.some(f=>!f.given)?`<div class="answer-tools" aria-label="Действия блока ${group}"><button class="btn symbol" data-symbol="√" aria-label="Вставить корень">√</button><button class="btn symbol" data-symbol="−" aria-label="Вставить минус">−</button><button class="btn symbol" data-symbol="/" aria-label="Вставить знак дроби">/</button><button class="btn primary" data-action="check">Проверить ответы</button><button class="btn" data-action="hint">Подсказка</button><button class="btn" data-action="reveal" aria-expanded="false">Показать решение</button></div><div class="hint-box" hidden></div><div class="group-solution" hidden></div>`:'';
    return `<section class="answer-block" data-group="${group}"><h3>${group}</h3><div class="answer-grid">${rows}</div>${tools}</section>`;
  }
  function tableHtml(m) {
    const groups=[...new Set(m.fields.map(f=>f.group))];
    return `<p class="hint">Вводите точные значения: например, <code>3/5</code>, <code>2sqrt(3)</code> или <code>√(7)/2</code>. Для нетабличных углов найдите указанный косинус.</p><progress class="progress" id="progress" max="${m.fields.filter(f=>!f.given).length}"></progress><p id="progress-text" class="hint" aria-live="polite"></p>${groups.map(group=>answerBlock(m,group)).join('')}`;
  }
  function updateAnswers() {
    if(state.tab!=='practice')return;
    const m=current(), data=state.answers[m.task.id]||{};
    let count=0;
    for(const f of m.fields.filter(f=>!f.given)) {
      const row=document.querySelector(`[data-field="${f.key}"]`), entry=data[f.key];
      if(!row)continue;
      row.classList.toggle('correct',entry?.status==='correct');row.classList.toggle('wrong',entry?.status==='wrong');
      row.querySelector('.result').textContent=entry?.status==='correct'?'✓':entry?.status==='wrong'?'✗':'';
      if(entry?.status==='correct')count++;
    }
    const max=m.fields.filter(f=>!f.given).length;$('progress').value=count;$('progress-text').textContent=`Верных ответов: ${count} из ${max}`;
  }
  function sideHint(id) {
    if(id==='asa') return 'теорему синусов. Сначала найдите третий угол по сумме углов.';
    if(id==='ssa') return 'теорему косинусов для известного угла и решите квадратное уравнение для третьей стороны. Проверьте знак корней.';
    return 'теорему косинусов для угла между двумя известными сторонами.';
  }
  function showHint(block,field) {
    const el=block.querySelector('.hint-box');el.hidden=false;
    el.innerHTML=`Для ${math(field.label)} используйте ${field.group==='Стороны'?sideHint(current().task.id):field.segments?`${formula(field.segments.ratio)}${formula(field.segments.sum)}${formula(field.formula)}`:formula(field.formula)}${field.angleDegrees?'<p>Сравните косинус с табличными значениями.</p>':''}`;
    renderMath(el);
    state.focus=field;diagram();
  }
  function groupAction(button,block) {
    const m=current(), group=block.dataset.group;
    const fields=m.fields.filter(f=>f.group===group&&!f.given);
    const data=state.answers[m.task.id]||{};
    const field=fields.find(f=>f.key===focusedKeys[group])||fields.find(f=>data[f.key]?.status!=='correct')||fields[0];
    if(button.dataset.symbol) {
      const input=$('input-'+field.key);input.focus();
      input.setRangeText(button.dataset.symbol,input.selectionStart,input.selectionEnd,'end');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    } else if(button.dataset.action==='check') {
      fields.forEach(f=>checkEntry(f.key));updateAnswers();
    } else if(button.dataset.action==='hint') {
      showHint(block,field);
    } else if(button.dataset.action==='reveal') {
      const solution=block.querySelector('.group-solution');
      solution.hidden=!solution.hidden;
      button.textContent=solution.hidden?'Показать решение':'Скрыть решение';
      button.setAttribute('aria-expanded',String(!solution.hidden));
      if(!solution.hidden) {
        const steps=stepsFor(m).filter(s=>s.group===group&&(!s.key||fields.some(f=>f.key===s.key)));
        solution.innerHTML=`<ol class="steps">${steps.map(s=>`<li><strong>${s.title}</strong><div>${s.html}</div></li>`).join('')}</ol>`;
        renderMath(solution);state.focus=field;diagram();
      }
    }
  }
  function update() {
    controls(); const m=current();
    if(state.tab==='theory') {
      $('content').innerHTML=theoryHtml();
    } else if(state.tab==='example') {
      $('content').innerHTML=`<h2>Подробный разбор</h2><p>Дано: ${m.task.condition} Найдите все остальные элементы.</p>${stepsHtml(m)}<div class="btn-row"><button class="btn primary" data-go="practice">К практике</button></div>`;
    } else {
      $('content').innerHTML=`<h2>Задания</h2><nav class="task-nav" aria-label="Номер задания">${tasks.slice(1).map((t,i)=>`<button class="chip ${state.task===i+1?'active':''}" aria-pressed="${state.task===i+1}" data-task="${i+1}">${i+1}</button>`).join('')}</nav><p class="hint">${m.task.type}</p><p class="question">Дано: ${m.task.condition} Найдите остальные элементы.</p>${tableHtml(m)}`;
      const data=state.answers[m.task.id]||{};
      document.querySelectorAll('[data-answer]').forEach(input=>input.value=data[input.dataset.answer]?.text||'');updateAnswers();
    }
    renderMath($('content'));diagram();
  }
  function setStep(n) {
    const steps=stepsFor(current());state.step=Math.max(0,Math.min(n,steps.length-1));state.focus=steps[state.step];update();
    document.querySelector('.steps li.active')?.scrollIntoView({block:'nearest'});
  }
  function switchTab(tab) {state.tab=tab;state.step=0;state.focus=tab==='example'?stepsFor(example)[0]:null;focusedKeys={};update();}
  function checkEntry(key) {
    const m=current(), f=m.fields.find(f=>f.key===key), data=state.answers[m.task.id] ||= {};
    const text=data[key]?.text||''; if(!text.trim())return;
    data[key]={text,status:check(text,f)?'correct':'wrong'};
  }
  let focusedKeys={};
  document.addEventListener('focusin',e=>{if(e.target.dataset.answer){const field=current().fields.find(f=>f.key===e.target.dataset.answer);focusedKeys[field.group]=field.key;state.focus=field;diagram();}});
  document.addEventListener('input',e=>{
    const key=e.target.dataset.answer;
    if(key) {const data=state.answers[current().task.id] ||= {};data[key]={text:e.target.value,status:''};updateAnswers();}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.answer){e.preventDefault();checkEntry(e.target.dataset.answer);updateAnswers();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.tab||b.dataset.go) {switchTab(b.dataset.tab||b.dataset.go);return;}
    if(b.dataset.layer) {const layer=b.dataset.layer;if(state.focus?.layer===layer)state.focus=null;state.layers.has(layer)?state.layers.delete(layer):state.layers.add(layer);controls();diagram();return;}
    if(b.dataset.task){state.task=Number(b.dataset.task);state.step=0;state.focus=null;focusedKeys={};update();return;}
    const block=b.closest('[data-group]');
    if(block&&(b.dataset.action||b.dataset.symbol)){groupAction(b,block);return;}
    switch(b.id) {
      case 'reset':state.answers={};state.step=0;state.focus=null;state.layers=new Set(['angle']);focusedKeys={};update();break;
      case 'copy':Lab.copyLink(b);break;
      case 'previous-step':setStep(state.step-1);break;
      case 'next-step':setStep(state.step+1);break;
      case 'all-steps':setStep(stepsFor(current()).length-1);break;

    }
  });
  if(state.tab==='example')state.focus=stepsFor(example)[0];update();
})();
