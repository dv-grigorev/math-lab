// Математическая модель и банк заданий. a, b, c лежат напротив A, B, C.
window.Triangle = (() => {
  const names = ['a', 'b', 'c'];
  const angles = ['A', 'B', 'C'];
  const bank = [
    {id:'example', type:'Три стороны', sides:['13','14','15'], given:['a','b','c'], condition:'$a=13,\u00a0 b=14,\u00a0 c=15$.', first:'Все стороны уже известны. Начнём с теоремы косинусов.'},
    {id:'asa', type:'Сторона и два угла', sides:['6','6sqrt(3)','12'], given:['c','A','B'], condition:'$c=12,\u00a0 A=30^\\circ,\u00a0 B=60^\\circ$.', first:'$C=180^\\circ-30^\\circ-60^\\circ=90^\\circ$. По теореме синусов $\\frac{a}{\\sin30^\\circ}=\\frac{b}{\\sin60^\\circ}=\\frac{12}{\\sin90^\\circ}=12$. Поэтому $a=6$, $b=6\\sqrt3$.'},
    {id:'right', type:'Две стороны и угол между ними', sides:['6','8','10'], given:['a','b','C'], condition:'$a=6,\u00a0 b=8,\u00a0 C=90^\\circ$.', first:'По теореме косинусов $c^2=6^2+8^2-2\\cdot6\\cdot8\\cos90^\\circ=100$. Поэтому $c=10$.'},
    {id:'isosceles', type:'Три стороны', sides:['5','5','6'], given:['a','b','c'], condition:'$a=5,\u00a0 b=5,\u00a0 c=6$.', first:'Все стороны известны. Так как $a=b$, углы $A$ и $B$ равны.'},
    {id:'sas', type:'Две стороны и угол между ними', sides:['3','8','7'], given:['a','b','C'], condition:'$a=3,\u00a0 b=8,\u00a0 C=60^\\circ$.', first:'$c^2=3^2+8^2-2\\cdot3\\cdot8\\cdot\\frac12=49$, откуда $c=7$.'},
    {id:'ssa', type:'Две стороны и угол напротив одной из них', sides:['7','3','5'], given:['a','b','A'], condition:'$a=7,\u00a0 b=3,\u00a0 A=120^\\circ$.', first:'По теореме косинусов $49=9+c^2-2\\cdot3c\\cos120^\\circ=9+c^2+3c$. Получаем $c^2+3c-40=0$, $(c+8)(c-5)=0$. Длина положительна, поэтому $c=5$.'},
  ];
  function rational(x, max = 100000) {
    // Цепная дробь даёт сокращённую рациональную запись небольших чисел банка.
    let y = Math.abs(x), h0 = 0, h1 = 1, k0 = 1, k1 = 0;
    for (let i=0; i<30; i++) {
      const a = Math.floor(y), h = a*h1+h0, k = a*k1+k0;
      if (k > max) return null;
      if (Math.abs(h/k-Math.abs(x)) < 1e-11) return [Math.sign(x)*h,k];
      [h0,h1,k0,k1] = [h1,h,k1,k];
      y = 1/(y-a);
      if (!Number.isFinite(y)) break;
    }
    return null;
  }
  const fraction = (n,d) => d===1 ? String(n) : `\\frac{${n}}{${d}}`;
  function exact(value) {
    const sq = rational(value*value,1000000);
    if (!sq) throw Error('Требуется явная точная запись: '+value);
    const r = TE.root(TE.num(sq[0],sq[1]));
    const sign = value < 0 ? '-' : '';
    const top = `${r.n===1 && r.r!==1 ? '' : r.n}${r.r===1 ? '' : `\\sqrt{${r.r}}`}`;
    return {tex:sign+fraction(top,r.d),input:sign+TE.text(r),irrational:r.r!==1};
  }

  const explicit = (tex,input) => ({tex,input,irrational:true});
  // Для треугольника 30°–60°–90° некоторые ответы содержат сумму корней.
  const asaExact = {
    P:explicit('18+6\\sqrt3','18+6sqrt(3)'), p:explicit('9+3\\sqrt3','9+3sqrt(3)'),
    r:explicit('3\\sqrt3-3','3sqrt(3)-3'),
    l_a:explicit('\\frac{6\\sqrt3(\\sqrt6+\\sqrt2)}{2+\\sqrt3}','6sqrt(3)*(sqrt(6)+sqrt(2))/(2+sqrt(3))'),
    l_b:explicit('4\\sqrt3','4sqrt(3)'),
    l_c:explicit('\\frac{6\\sqrt6}{1+\\sqrt3}','6sqrt(6)/(1+sqrt(3))'),
  };
  function model(task) {
    const sides = task.sides.map(TE.evalInput), [a,b,c] = sides;
    const P = a+b+c, p=P/2, S=Math.sqrt(p*(p-a)*(p-b)*(p-c));
    const cos = sides.map((x,i) => {const y=sides[(i+1)%3],z=sides[(i+2)%3];return (y*y+z*z-x*x)/(2*y*z);});
    const deg = cos.map(v=>Math.acos(Math.max(-1,Math.min(1,v)))*180/Math.PI);
    const fields = [];
    function field(key,label,value,formula,substitution,layer='',vertex=null,group='') {
      const repr = (task.id==='asa' && asaExact[key]) || exact(value);
      fields.push({key,label,value,...repr,formula,substitution,layer,vertex,group,given:task.given.includes(key)});
    }
    const t = sides.map(exact).map(x=>x.tex);
    const scalar = value=>exact(value).tex;
    const product = (x,y)=>`(${x})\\cdot(${y})`;
    names.forEach((s,i)=>field(s,s,sides[i],'\\text{Теорема синусов или косинусов}',null,'side',i,'Стороны'));
    angles.forEach((A,i)=>{
      const x=t[i], y=t[(i+1)%3],z=t[(i+2)%3], n=names[i],m=names[(i+1)%3],k=names[(i+2)%3];
      const table = [30,45,60,90,120,135,150].find(d=>Math.abs(deg[i]-d)<1e-8);
      const formula=`\\cos ${A}=\\frac{${m}^2+${k}^2-${n}^2}{2${m}${k}}`;
      const substitution=`\\frac{(${y})^2+(${z})^2-(${x})^2}{2\\cdot ${product(y,z)}}`;
      field(A,table ? A+' (°)' : `\\cos ${A}`,table || cos[i],formula,substitution,'angle',i,'Углы');
      if(table) {fields.at(-1).angleDegrees=true; fields.at(-1).angleCos=scalar(cos[i]);}
    });
    const group='Площадь, периметр и радиусы';
    field('P','P',P,'P=a+b+c',t.join('+'),'side',null,group);
    field('p','p',p,'p=\\frac P2',`\\frac{${fields.at(-1).tex}}2`,'side',null,group);
    const pTex=fields.at(-1).tex;
    field('S','S',S,'S=\\sqrt{p(p-a)(p-b)(p-c)}',`\\sqrt{(${pTex})${t.map(x=>`((${pTex})-(${x}))`).join('')}}`,'area',null,group);
    const sTex=fields.at(-1).tex;
    field('r','r',S/p,'r=\\frac Sp',`\\frac{${sTex}}{${pTex}}`,'in',null,group);
    field('R','R',a*b*c/(4*S),'R=\\frac{abc}{4S}',`\\frac{${t.map(x=>`(${x})`).join('\\cdot')}}{4\\cdot(${sTex})}`,'out',null,group);
    for (let i=0;i<3;i++) {
      const n=names[i], x=t[i];
      field('h_'+n,`h_${n}`,2*S/sides[i],`h_${n}=\\frac{2S}{${n}}`,`\\frac{2\\cdot(${sTex})}{${x}}`,'height',i,'Высоты');
    }
    for (let i=0;i<3;i++) {
      const n=names[i],m=names[(i+1)%3],k=names[(i+2)%3],x=t[i],y=t[(i+1)%3],z=t[(i+2)%3];
      const u=sides[(i+1)%3],v=sides[(i+2)%3],w=sides[i];
      field('m_'+n,`m_${n}`,Math.sqrt(2*u*u+2*v*v-w*w)/2,`m_${n}=\\frac12\\sqrt{2${m}^2+2${k}^2-${n}^2}`,`\\frac12\\sqrt{2(${y})^2+2(${z})^2-(${x})^2}`,'median',i,'Медианы');
    }
    for (let i=0;i<3;i++) {
      const n=names[i],m=names[(i+1)%3],k=names[(i+2)%3],x=t[i],y=t[(i+1)%3],z=t[(i+2)%3];
      const u=sides[(i+1)%3],v=sides[(i+2)%3],w=sides[i];
      const point=['D','E','F'][i], start=angles[(i+1)%3]+point, end=point+angles[(i+2)%3];
      const first=w*v/(u+v), second=w*u/(u+v);
      // Теорема о биссектрисе: отрезки пропорциональны прилежащим сторонам.
      const asaSegments=[['24-12\\sqrt3','12\\sqrt3-18'],['2\\sqrt3','4\\sqrt3'],['18-6\\sqrt3','6\\sqrt3-6']];
      const [firstTex,secondTex]=task.id==='asa'?asaSegments[i]:[scalar(first),scalar(second)];
      field('l_'+n,`l_${n}`,Math.sqrt(u*v-first*second),`l_${n}=\\sqrt{${m}${k}-${start}\\cdot ${end}}`,`\\sqrt{${product(y,z)}-(${firstTex})\\cdot(${secondTex})}`,'bisector',i,'Биссектрисы');
      fields.at(-1).segments={point,start,end,ratio:`\\frac{${start}}{${end}}=\\frac{${k}}{${m}}`,sum:`${start}+${end}=${n}`,
        equations:[`${start}=\\frac{${n}${k}}{${m}+${k}}=\\frac{(${x})\\cdot(${z})}{${y}+${z}}=${firstTex}`,`${end}=\\frac{${n}${m}}{${m}+${k}}=\\frac{(${x})\\cdot(${y})}{${y}+${z}}=${secondTex}`], first,second,firstTex,secondTex};
    }
    return {task,sides,cos,deg,P,p,S,fields};
  }
  function check(text,field) {
    const raw=String(text).trim();
    if(raw.endsWith('°') && !field.angleDegrees) return false;
    const input=raw.replace(/°$/,'');
    try {
      const value=TE.evalInput(input);
      if (!Number.isFinite(value)) return false;
      if (field.irrational && !/√|sqrt|корень/i.test(input)) return false;
      // A decimal literal must equal the rational answer exactly, not after rounding.
      const decimal=input.replace(/[−–—]/g,'-').replace(',','.').match(/^([+-]?\d+)\.(\d+)$/);
      if(decimal && !field.irrational) {
        const [n,d]=rational(field.value);
        const digits=decimal[2];
        const denominator=10n**BigInt(digits.length);
        const numerator=BigInt(decimal[1])*denominator+(decimal[1].startsWith('-')?-1n:1n)*BigInt(digits);
        return numerator*BigInt(d)===BigInt(n)*denominator;
      }
      return Math.abs(value-field.value)<1e-10*Math.max(1,Math.abs(field.value));
    } catch { return false; }
  }
  return {bank,model,check,exact};
})();
