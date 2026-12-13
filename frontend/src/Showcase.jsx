import React, {useState, useEffect, useRef} from 'react';
import pasta from './dishes/pasta.webp?url';
import bowl from './dishes/bowl.webp?url';
import cakes from './dishes/cakes.webp?url';

// Combined-method scenarios from results/scenario_comparison.csv.
export const dishes = [
  {id:'demo_01', image:pasta, name:'Beef & tomato pasta', from:'Beef', to:'Turkey', grams:400, fraction:1, before:15.285326, saved:12.456},
  {id:'demo_08', image:bowl, name:'Chicken & chickpea bowl', from:'Chicken', to:'Tofu', grams:300, fraction:.5, before:2.473396, saved:.687},
  {id:'demo_20', image:cakes, name:'Golden pancakes', from:'Milk', to:'Almond milk', grams:300, fraction:.5, before:.959184, saved:.16185},
];
export function Arrow({angle=0}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" style={{transform:'rotate('+angle+'deg)'}} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
}
export function Mark(){
  return <svg aria-hidden="true" viewBox="0 0 44 44" width="39" height="39" fill="currentColor"><path d="M21 39C7 39 2 29 3 16c9 0 16 4 18 14C19 14 26 6 42 4c0 16-4 26-17 29 2-8 6-13 10-18-8 6-11 15-12 24zm-2-3c-1-5-5-10-11-14 4 4 7 8 11 14" fillRule="evenodd"/></svg>
}
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = v => Math.min(1, Math.max(0, v));
const ease = t => t*t*(3-2*t);
const pct = dish => dish.saved/dish.before*100;

export function Showcase({navigate, start}) {
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState(0);
  const [pause,setPause] = useState(false);
  const [manual,setManual] = useState(false);
  const scene=useRef(null), image=useRef(null), number=useRef(null), bar=useRef(null), next=useRef(null);
  const dish=dishes[active];
  const pick = index => {
    setActive((index+dishes.length)%dishes.length);
    setManual(true);
  };
  useEffect(()=>{
    if (phase || pause || manual || !motion()) return;
    const timer=setTimeout(()=>{ if(!document.hidden && scrollY<10) setActive((active+1)%dishes.length) },11000);
    return ()=>clearTimeout(timer);
  },[active,phase,pause,manual]);
  useEffect(()=>{
    const stage=scene.current, card=stage.firstElementChild;
    let frame;
    function draw(){
      frame=null;
      const distance=stage.offsetHeight-card.offsetHeight;
      const t=clamp(-stage.getBoundingClientRect().top/Math.max(distance,1));
      const move=motion()?ease(clamp(t/.64)):Number(t>.36);
      const out=motion()?clamp(t/.26):move;
      const enter=motion()?clamp((t-.36)/.25):move;
      const count=motion()?ease(clamp((t-.52)/.38)):move;
      stage.style.setProperty('--move',move);
      stage.style.setProperty('--out',out);
      stage.style.setProperty('--enter',enter);
      stage.style.setProperty('--progress',t);
      number.current.textContent=(pct(dish)*count).toFixed(1);
      bar.current.style.transform='scaleX('+(1-count*dish.saved/dish.before)+')';
      setPhase(t>.36 ? 1 : 0);
    }
    function request(){ if(!frame)frame=requestAnimationFrame(draw) }
    draw();
    window.addEventListener('scroll',request,{passive:true});
    window.addEventListener('resize',request);
    return ()=>{cancelAnimationFrame(frame); window.removeEventListener('scroll',request);window.removeEventListener('resize',request)};
  },[dish]);
  function goToSwap(){
    const stage=scene.current;
    window.scrollTo({top:stage.offsetTop+stage.offsetHeight-stage.firstElementChild.offsetHeight,behavior:motion()?'smooth':'instant'});
  }
  function parallax(e){
    if(!motion() || pause || e.pointerType!=='mouse') return;
    image.current.style.setProperty('--x',(e.clientX/innerWidth-.5)*23+'px');
    image.current.style.setProperty('--y',(e.clientY/innerHeight-.5)*19+'px');
  }
  return <main id="main" className={'showcase'+(pause?' still':'')}>
    <div className="sequence" ref={scene}>
      <section className="stage" aria-label="Featured recipe" onPointerMove={parallax}>
        <div className="atmosphere" aria-hidden="true">{Array.from({length:35},(_,i)=><i key={i} style={{left:(i*37%99)+'%',top:(i*67%97)+'%',animationDelay:-(i%13)+'s',animationDuration:9+i%6+'s'}}/>)}</div>
        <div className="opening" inert={!!phase}>
          <div className="kicker"><i/>Computational gastronomy</div>
          <h1><span><b>Big flavour.</b></span><span><b>Lighter</b></span><span><em>footprint.</em></span></h1>
          <p>Discover ingredient swaps that cut your recipe’s carbon footprint while keeping flavour in mind.</p>
          <div className="actions"><button className="primary" onClick={()=>start(dish)}>Start swapping <Arrow angle={-45}/></button>
          <button className="watch" onClick={goToSwap}><span><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2 14 8 4 14z"/></svg></span>See it in action</button></div>
        </div>
        <div className="orbit" aria-hidden="true">
          <div className="depth" ref={image}>
            <div className="drift">{dishes.map((item,i)=><img src={item.image} key={item.id} alt="" fetchPriority={i===0?'high':'low'} className={i===active?'plated':''}/>)}</div>
          </div>
        </div>
        <button className="callout" inert={!!phase} onClick={goToSwap} aria-label={'See the estimated '+pct(dish).toFixed(1)+'% reduction'}>
          <svg viewBox="0 0 92 54" aria-hidden="true"><path d="M5 5 54 5 87 49"/><circle cx="87" cy="49" r="4"/></svg>
          <span key={dish.id}><Arrow angle={90}/>{pct(dish).toFixed(1)}% CO₂e</span>
        </button>
        <div className="comparison" inert={!phase}>
          <div className="kicker"><i/> {dish.name}</div>
          <h2>{dish.from} <Arrow/> <em>{dish.to}</em></h2>
          <p>Replace {dish.grams*dish.fraction} g of {dish.from.toLowerCase()} with {dish.to.toLowerCase()} for four servings. Here’s how the estimated footprint changes.</p>
          <div className="big-stat"><span ref={number}>0.0</span>% <small>less CO₂e</small></div>
          <div className="meter">Original <strong>{dish.before.toFixed(3)} kg CO₂e</strong><i/></div>
          <div className="meter after">With {dish.to.toLowerCase()} <strong>{(dish.before-dish.saved).toFixed(3)} kg CO₂e</strong><i><b ref={bar}/></i></div>
          <button className="primary" onClick={()=>start(dish)}>Try this recipe <Arrow angle={-45}/></button>
        </div>
        <div className="rail">
          <button className="scroll-cue" onClick={()=>phase?next.current.scrollIntoView({behavior:motion()?'smooth':'instant'}):goToSwap()}><Arrow angle={90}/>{phase?'More recipes':'Scroll to explore'}</button>
          <div className="picker">
            <span className="counter">0{active+1} <i><b style={{transform:'translateX('+active*100+'%)'}}/></i> 03</span>
            <span className="dish-name" key={active}>{dish.name}</span>
            <button aria-label="Previous dish" onClick={()=>pick(active-1)}><Arrow angle={180}/></button>
            <button aria-label="Next dish" onClick={()=>pick(active+1)}><Arrow/></button>
            <button className="playback" aria-label={pause?'Resume motion':'Pause motion'} onClick={()=>{setPause(!pause);setManual(false)}}>{pause?<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2 14 8 4 14z"/></svg>:<svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2"><path d="M5 2v12M11 2v12"/></svg>}</button>
          </div>
        </div>
      </section>
    </div>
    <section className="menu-show" ref={next}>
      <div className="kicker"><i/>Swap studio</div>
      <h2>Pick your <em>plate.</em></h2>
      <div className="plates">{dishes.map((item,i)=><button key={item.id} onClick={()=>start(item)}>
        <img src={item.image} alt=""/><span>0{i+1} / {item.fraction*100}% replacement</span>
        <strong>{item.name}</strong><span>{item.from} → {item.to} <Arrow angle={-45}/></span></button>)}</div>
      <div className="menu-end"><p>Explore 24 recipes or import your own ingredient list.</p><button className="primary" onClick={()=>navigate('/studio')}>Open Swap Studio <Arrow angle={-45}/></button></div>
    </section>
    <section className="closing"><div className="kicker"><i/>Behind the swap</div><h2>What makes a<br/> <em>good swap?</em></h2>
      <p>EcoSwap checks cooking roles, observed substitutions and shared flavour compounds, then compares the emissions of different replacement amounts.</p>
      <div className="actions"><button className="primary" onClick={()=>navigate('/how-it-works')}>How it works <Arrow angle={-45}/></button><button className="watch" onClick={()=>navigate('/research')}>View research <Arrow angle={-45}/></button></div>
    </section>
  </main>
}
