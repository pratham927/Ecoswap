import React, {useEffect, useRef, useState} from 'react';
import {api} from './api.js';
import {makeDraft, normalizeUpload, recipeCoverage, changeIngredient, changeSource, ingredientComparison} from './helpers.mjs';
import {Arrow, Mark, dishes} from './Showcase.jsx';
import foods from './dishes/ingredients.webp?url';
import savory from './dishes/savory.webp?url';
import dairy from './dishes/dairy.webp?url';
import './studio.css';

const portions=[0,.25,.5,.75,1];
const foodIds='beef turkey tofu chicken chickpeas kidney_beans lentils black_bean milk almond_milk butter olive_oil lamb pork cheddar cream'.split(' ');
const gram=n=>Number(n.toPrecision(7))+' g';
const kg=n=>(n>0&&n<.0005?'<0.001':n.toFixed(3))+' kg';
const pct=n=>n*100+'%';
const iconPaths={
  expand:'m6 9 6 6 6-6', close:'m6 6 12 12M6 18 18 6',
  upload:'M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5',
  settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6h4V4zM13 14v6h4v-6z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  check:'m4 12 5 5L20 6',data:'M4 20V9m8 11V4m8 16v-7'
};
function Icon({name}) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name]}/></svg>;
}
function Art({id}) {
  const feature=dishes.find(x=>x.id===id);
  if(feature)return <img className="food-art" src={feature.image} alt=""/>;
  const code=id?.startsWith('demo_')?Number(id.slice(5)):id;
  const sheet=[
    [foods,4,foodIds],
    [savory,4,[2,3,4,5,6,7,9,10,11,12,13,14,15,16,17,18]],
    [dairy,3,[19,21,22,23,24,'parmesan','soy_milk','margarine','coconut_milk']]
  ].find(([, ,list])=>list.includes(code));
  if(!sheet)return <span className="food-art monogram" aria-hidden="true"><Mark/></span>;
  const [image,n,list]=sheet, pos=list.indexOf(code);
  return <span className="food-art sprite" aria-hidden="true" style={{backgroundImage:'url('+image+')',backgroundSize:n*100+'%',backgroundPosition:(pos%n)*100/(n-1)+'% '+Math.floor(pos/n)*100/(n-1)+'%'}}/>;
}
function Sheet({title,close,children}) {
  const ref=useRef(null);
  useEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    dialog.querySelector('input[type=search]')?.focus();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className="studio-sheet" aria-labelledby="sheet-title" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div><header><h2 id="sheet-title">{title}</h2><button className="round" onClick={close} aria-label="Close"><Icon name="close"/></button></header>
      {children}
    </div>
  </dialog>
}
function Choices({items,selected,onPick,placeholder}) {
  const [term,setTerm]=useState('');
  const visible=items.filter(item=>(item.name+' '+(item.keywords||'')).toLowerCase().includes(term.trim().toLowerCase()));
  return <>
    {placeholder&&<input type="search" value={term} onChange={e=>setTerm(e.target.value)} placeholder={placeholder} aria-label={placeholder}/>}
    <div className="pick-list">{visible.map(item=><button key={item.id} aria-pressed={item.id===selected} onClick={()=>onPick(item)}>
      <Art id={item.id}/><span>{item.name}<small>{item.description}</small></span>{item.id===selected?<Icon name="check"/>:<Arrow/>}
    </button>)}{!visible.length&&<p>No matches. Try another ingredient or dish.</p>}</div>
  </>
}
function Ticker({value}) {
  const ref=useRef(null),last=useRef(0);
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){last.current=value;return}
    const start=performance.now(),from=last.current;
    let frame;
    function update(now){
      const t=Math.max(0,Math.min(1,(now-start)/570));
      last.current=from+(value-from)*(1-(1-t)**3);
      ref.current.textContent=last.current.toFixed(1);
      if(t<1)frame=requestAnimationFrame(update);
    }
    update(start);
    return ()=>cancelAnimationFrame(frame);
  },[value]);
  return <span ref={ref}>{value.toFixed(1)}</span>
}
function Impact({option,partial,servings}){
  const {before,after,recipe_reduction_pct:reduction,saved_kg_co2e:saved}=option;
  return <section className="live-impact" aria-label="Estimated carbon footprint">
    <div className="dial">
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <circle cx="55" cy="55" r="50"/><circle cx="55" cy="55" r="50" pathLength="100" strokeDasharray="100" strokeDashoffset={100-reduction}/>
      </svg>
      <div><b><Ticker value={reduction}/>%</b><span>less CO₂e</span></div>
    </div>
    <div className="readings">
      <h3>{partial?'Matched ingredients only':'Estimated footprint'}</h3>
      {[['Original',before],['After swap',after]].map(([label,value])=><div className="carbon-row" key={label}>{label}<b>{kg(value)} CO₂e</b><i><span style={{transform:'scaleX('+(before?value/before:0)+')'}}/></i></div>)}
      <p aria-live="polite">{kg(saved)} CO₂e saved · {kg(saved/servings)} per serving</p>
    </div>
  </section>
}
function Settings({draft,apply,ingredients}){
  const [temp,setTemp]=useState(draft);
  const [filter,setFilter]=useState('');
  const source=temp.recipe.ingredients.find(r=>r.id===temp.source);
  const info=ingredients[temp.source];
  const roles=[...new Set([source.role,...info.roles])];
  return <form className="customize" onSubmit={e=>{e.preventDefault();apply(temp)}}>
    <div className="double">
      <label>{info.name} (g)<input type="number" required min="0.001" max="100000" step="any" value={source.grams} onChange={e=>setTemp(changeIngredient(temp,'grams',e.target.value===''?'':Number(e.target.value)))}/></label>
      <label>Cooking role<select value={source.role} onChange={e=>setTemp(changeIngredient(temp,'role',e.target.value))}>{roles.map(role=><option key={role}>{role}</option>)}</select></label>
    </div>
    <p>Weigh the ingredient in this state — {info.food_state}.</p>
    <label htmlFor="carbon">Carbon priority <output>{Math.round(temp.alpha*100)}%</output></label>
    <input type="range" id="carbon" min="0" max="1" step=".05" value={temp.alpha} onChange={e=>setTemp({...temp,alpha:Number(e.target.value)})}/>
    <div className="scale-label"><span>Less change</span><span>Lower emissions</span></div>
    <label>Maximum replacement<select value={temp.max_fraction} onChange={e=>setTemp({...temp,max_fraction:Number(e.target.value)})}>
      {portions.map(f=><option key={f} value={f}>{pct(f)}</option>)}
    </select></label>
    <details><summary>Exclude alternatives ({temp.exclude.length})</summary>
      <p>Exclusions apply to suggestions only. Check the original recipe for allergens.</p>
      <input type="search" aria-label="Find ingredients to exclude" placeholder="Find ingredients" value={filter} onChange={e=>setFilter(e.target.value)}/>
      <div className="checks">{Object.entries(ingredients).filter(([,i])=>i.name.toLowerCase().includes(filter.toLowerCase())).map(([id,item])=><label key={id}><input type="checkbox" checked={temp.exclude.includes(id)} onChange={e=>setTemp({...temp,exclude:e.target.checked?[...temp.exclude,id]:temp.exclude.filter(v=>v!==id)})}/>{item.name}</label>)}</div>
    </details>
    <button className="bright" type="submit">Apply preferences <Icon name="check"/></button>
  </form>
}
function saveJson(value, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const format = (value, digits = 3) => Number(value).toLocaleString('en', { maximumFractionDigits: digits, minimumFractionDigits: digits });

const sheetTitles={browse:'Choose a recipe',source:'What would you like to replace?',target:'Choose a replacement',settings:'Swap preferences',upload:'Import a recipe',recipe:'Your recipe',evidence:'Swap analysis'};
export default function Studio({catalogue,saved,onSave}){
  const {ingredients,recipes}=catalogue;
  const [draft,setDraft]=useState(()=>saved?.draft||makeDraft(recipes.find(r=>r.id===saved?.preset)||recipes[0]));
  const [response,setResponse]=useState(null);
  const [selection,setSelection]=useState(saved?.selection||null);
  const [panel,setPanel]=useState('');
  const [uploadError,setUploadError]=useState('');
  const [retry,setRetry]=useState(0);
  const {recipe,source}=draft;
  const info=Object.hasOwn(ingredients,source)?ingredients[source]:null;
  const row=recipe.ingredients.find(r=>r.id===source);
  const {matched,unsupported,label}=recipeCoverage(recipe,ingredients);
  const current=response?.draft===draft?response:null;
  const result=current?.result;
  const options=result?.options||[];
  const recommended=options[0];
  const candidates=options.filter(o=>o.fraction>0);
  const targets=Array.from(new Set(candidates.map(o=>o.target))).map(id=>candidates.find(o=>o.target===id));
  const target=selection?.target||targets[0]?.target;
  const choices=candidates.filter(o=>o.target===target);
  const chosen=selection?.fraction??recommended?.fraction;
  const best=options.find(o=>o.fraction===chosen&&(!chosen||o.target===target))||recommended;
  const original=recipes.find(r=>r.id===recipe.id);
  const index=recipes.indexOf(original);
  const pickRecipe=item=>change(makeDraft(item));
  const close=()=>setPanel('');
  function change(next){
    setSelection(null);
    setDraft(next);
    close();
  }
  function pickTarget(option){
    const matching=options.find(o=>o.target===option.id&&o.fraction===best.fraction);
    setSelection({target:option.id,fraction:matching?.fraction??option.fraction});
    close();
  }
  useEffect(()=>{onSave({draft,selection})},[draft,selection,onSave]);
  useEffect(()=>{
    if(!source)return;
    const controller=new AbortController();
    api('options',{body:draft,signal:controller.signal})
      .then(result=>{if(!controller.signal.aborted)setResponse({draft,result})})
      .catch(err=>{if(!controller.signal.aborted)setResponse({draft,error:err.message})});
    return ()=>controller.abort();
  },[draft,retry,source]);
  async function upload(e){
    const file=e.target.files[0]; e.target.value='';
    if(!file)return;
    try{
      if(file.size>256*1024)throw new Error('Choose a JSON file under 256 KB.');
      const item=normalizeUpload(JSON.parse(await file.text()),ingredients,catalogue.aliases);
      change(makeDraft({...item,id:'custom-upload'},ingredients));
    }catch(error){setUploadError(error instanceof SyntaxError?'The file must contain valid JSON.':error.message)}
  }
  const remaining=best&&row?row.grams*(1-best.fraction):0;
  const added=best&&row?row.grams*best.fraction*best.mass_ratio:0;
  const hasSwaps=targets.length>0;
  const noMatch=!matched.length;
  const title=recipe.name;
  const partial=unsupported.length>0;
  return <div className="lab">
    <div className="lab-heading">
      <h1>Swap <em>Studio</em></h1>
      <div className="lab-actions">
        <button className="subtle" onClick={()=>{setUploadError('');setPanel('upload')}}><Icon name="upload"/>Import recipe</button>
        <button className="outline" onClick={()=>setPanel('browse')}><Icon name="book"/>Browse recipes</button>
      </div>
    </div>
    <div className="lab-layout">
      <section className="dish-stage" aria-label="Selected recipe">
        <div className="plate-top">
          <div className="micro">{index<0?'Your upload':'Recipe '+String(index+1).padStart(2,'0')+' / '+recipes.length}</div>
          <div>
            {[-1,1].map(d=><button className="round" key={d} aria-label={d===1?'Next recipe':'Previous recipe'} onClick={()=>pickRecipe(recipes[((index<0&&d<0?0:index)+d+recipes.length)%recipes.length])}><Arrow angle={d===1?0:180}/></button>)}
          </div>
        </div>
        <div className="plate-space" key={recipe.id}>
          <div className="plate-orbit"/><div className="floating-food"><Art id={original?recipe.id:source}/></div>
        </div>
        <div className="plate-caption" key={title}>
          <button className="dish-title" onClick={()=>setPanel('browse')}>{title}<Icon name="expand"/></button>
          <p>{recipe.servings} servings <i/> {recipe.ingredients.length} ingredients</p>
        </div>
      </section>
      <section className="swap-controls" aria-label="Ingredient swap">
        <div className="control-top"><h2>Choose your swap</h2>
          {info&&<button className="subtle" onClick={()=>setPanel('settings')}><Icon name="settings"/>Preferences</button>}
        </div>
        {partial&&<div className="partial" role="status"><strong>{matched.length} of {recipe.ingredients.length} ingredients matched.</strong> {noMatch?'Import another recipe to calculate a swap.':'Estimates cover matched ingredients only.'}
          <details><summary>Unmatched ingredients</summary>{unsupported.map(x=>x.id+' ('+gram(x.grams)+')').join(', ')}. These stay in the recipe with unknown emissions.</details></div>}
        {info&&<div className="swap-pair">
          <button onClick={()=>setPanel('source')} aria-label={'Replace '+info.name+' · select ingredient'}>
            <Art key={source} id={source}/><span><small>Replace · {gram(row.grams)}</small>{info.name}</span><Icon name="expand"/>
          </button>
          <div className="flow"><Arrow/></div>
          <button disabled={!hasSwaps} onClick={()=>setPanel('target')} aria-label="Choose replacement">
            {target&&<Art key={target} id={target}/>}<span><small>With</small>{target?ingredients[target].name:current?'No swap':'Finding…'}</span>{hasSwaps&&<Icon name="expand"/>}
          </button>
        </div>}
        {info&&!current&&<div className="lab-wait" role="status">Comparing ingredient swaps…</div>}
        {current?.error&&<div role="alert">{current.error} <button className="outline" onClick={()=>{setResponse(null);setRetry(n=>n+1)}}>Retry</button></div>}
        {best&&<>
          {hasSwaps?<div className="portions">
            <div className="control-top"><h3>Amount to replace</h3>
              {best===recommended?<span className="recommend"><Icon name="check"/>Recommended</span>:<button className="suggest" onClick={()=>setSelection(null)}><Icon name="reset"/>Use suggested swap</button>}
            </div>
            <div className="steps" role="group" aria-label="Percentage to replace" style={{'--step':best.fraction*4}}>
              {portions.map(f=><button key={f} disabled={f>0&&!choices.some(o=>o.fraction===f)} aria-pressed={best.fraction===f} onClick={()=>setSelection({target,fraction:f})}>{pct(f)}</button>)}
            </div>
            <p className="mix" aria-live="polite"><span key={target+best.fraction}>{best.fraction===0?'Keep all '+gram(row.grams)+' of '+info.name.toLowerCase():<>
              {remaining>0?<>Keep <b>{gram(remaining)} {info.name.toLowerCase()}</b> · Add </>:<>Replace all <b>{gram(row.grams)} {info.name.toLowerCase()}</b> with </>}<b>{gram(added)} {ingredients[target].name.toLowerCase()}</b>
            </>}</span></p>
            {choices.length<4&&<p className="limit">This swap is capped at {pct(Math.max(...choices.map(c=>c.fraction)))} by {draft.max_fraction<=Math.max(...choices.map(c=>c.fraction))?'your preferences':'the recipe rules'}.</p>}
          </div>:<div className="partial">{draft.max_fraction===0?'Raise the replacement limit in Preferences to see alternatives.':'No suitable alternative for this ingredient. Try another ingredient or change your preferences.'}</div>}
          <Impact option={best} partial={partial} servings={recipe.servings}/>
          <div className="lab-bottom">
            <button className="subtle" onClick={()=>setPanel('evidence')}><Icon name="data"/>View analysis</button>
            <button className="bright" onClick={()=>setPanel('recipe')}>View recipe <Arrow angle={-45}/></button>
          </div>
        </>}
      </section>
    </div>
    {panel&&<Sheet title={sheetTitles[panel]} close={close}>
      {panel==='browse'&&<Choices selected={recipe.id} placeholder="Search by dish or ingredient" items={recipes.map(r=>({...r,keywords:r.ingredients.map(x=>ingredients[x.id].name).join(' '),description:r.servings+' servings · '+r.ingredients.length+' ingredients'}))} onPick={pickRecipe}/>}
      {panel==='source'&&<Choices selected={source} items={matched.map(r=>({id:r.id,name:ingredients[r.id].name,description:gram(r.grams)+' · '+kg(r.grams*ingredients[r.id].factor/1000)+' CO₂e'}))} onPick={item=>item.id===source?close():change(changeSource(draft,item.id))}/>}
      {panel==='target'&&<><p>Alternatives for {info.name.toLowerCase()}, ranked by your preferences. Each estimate uses the amount shown.</p>
        <Choices selected={target} items={targets.map(o=>{
          const shown=options.find(x=>x.target===o.target&&x.fraction===best.fraction)||o;
          return {id:o.target,name:o.target_name,fraction:shown.fraction,description:(shown===recommended?'Recommended · ':'')+pct(shown.fraction)+' swap · '+shown.recipe_reduction_pct.toFixed(1)+'% less CO₂e'}
        })} onPick={pickTarget}/></>}
      {panel==='settings'&&<Settings draft={draft} apply={change} ingredients={ingredients}/>}
      {panel==='upload'&&<>
        <p>Choose a JSON file with a recipe name, servings and an ingredient list. Each ingredient needs an ID, grams and cooking role. You can start with the example below.</p>
        <label className="file-zone">Choose recipe JSON<input type="file" accept=".json,application/json" onChange={upload}/></label>
        {uploadError&&<p role="alert">{uploadError}</p>}
        <button className="subtle" onClick={()=>saveJson(recipes[0],'ecoswap-recipe-template.json')}><Icon name="download"/>Example recipe</button>
        <button className="subtle" onClick={()=>saveJson(ingredients,'ecoswap-ingredient-ids.json')}><Icon name="download"/>Ingredient IDs</button>
      </>}
      {panel==='recipe'&&best&&<>
        <h3>{title}</h3><p>{recipe.servings} servings · {kg(best.footprint.per_serving_kg_co2e)} CO₂e per serving</p>
        {partial&&<p>{label} Unmatched ingredients stay unchanged.</p>}
        <button className="bright" onClick={()=>saveJson(best.recipe,'adapted-recipe.json')}><Icon name="download"/>Download recipe JSON</button>
<div className="table-scroll"><table><caption className="sr-only">Original and adapted ingredient quantities in grams</caption><thead><tr><th>Ingredient</th><th>Original</th><th>Adapted</th></tr></thead><tbody>{ingredientComparison(result.recipe, best.recipe, catalogue.ingredients).map(row => <tr key={row.id} className={row.before !== row.after ? 'changed' : ''}><th scope="row">{row.name}<small>{row.state || 'Unsupported — preserved, excluded from carbon estimates'}</small></th><td>{gram(row.before)}</td><td>{gram(row.after)}</td></tr>)}</tbody></table></div>

        <p>Dish images are illustrative. Only the ingredients above enter the recipe.</p>
      </>}
      {panel==='evidence'&&best&&<>
        <h3>{title}</h3><p>{best.fraction?best.note:'The current selection keeps the original quantities.'}</p>
        <p>Per serving · {kg(result.original.per_serving_kg_co2e)} → {kg(best.footprint.per_serving_kg_co2e)} CO₂e</p>
        <details className="evidence" open><summary>Why this suggestion?</summary><p>{best.train_count} observed training substitutions. Evidence score: {best.evidence_score.toFixed(3)}.</p><p>Compound overlap: {best.chemical_similarity === null ? 'Not available' : `${best.chemical_similarity.toFixed(3)} Jaccard`}. Coverage: {best.chemical_coverage}.</p><p>The evidence score is not a taste probability. Savings under an illustrative ±20% factor stress test: {format(best.sensitivity.low)}–{format(best.sensitivity.high)} kg CO₂e. This is not a confidence interval.</p></details>
          <details className="evidence"><summary>Original carbon contributions</summary>{result.coverage?.partial && <p>{result.coverage.label}</p>}<div className="contributions">{[...result.original.contributions].sort((a, b) => b.kg_co2e - a.kg_co2e).map(row => <div key={row.id}><span>{row.name}</span><div className="contribution-track"><i style={{ width: `${row.kg_co2e / (result.original.total_kg_co2e||1) * 100}%` }} /></div><span>{format(row.kg_co2e)} kg</span></div>)}</div></details>
          <details className="evidence"><summary>All options & Pareto frontier</summary>{result.coverage?.partial && <p>{result.coverage.label}</p>}<div className="table-scroll"><table><thead><tr><th>Alternative</th><th>Replace</th><th>Reduction</th><th>Objective</th><th>Pareto</th></tr></thead><tbody>{result.options.map(option => <tr key={`${option.target}-${option.fraction}`}><th>{option.target_name}</th><td>{option.fraction * 100}%</td><td>{option.recipe_reduction_pct.toFixed(1)}%</td><td>{option.objective.toFixed(3)}</td><td>{option.pareto ? 'Yes' : 'No'}</td></tr>)}</tbody></table></div></details>

        <p>Estimates use French average ingredient factors. The adaptations still need taste testing.</p>
      </>}
    </Sheet>}
  </div>
}
