import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, apiUrl } from './api.js';
import { routes, routeFromPath } from './helpers.mjs';
import { Showcase, Mark, Arrow, dishes } from './Showcase.jsx';
import './styles.css';
import './showcase.css';
import Studio from './Studio.jsx';

function Leaf({ className = '' }) {
  return <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M8 26C7 11 21 6 33 8c1 16-7 25-20 22M10 31l17-17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>;
}
function Link({ to, navigate, children, className = '', ...props }) {
  return <a href={standalone?'#'+to:to} className={className} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); navigate(to);
  }} {...props}>{children}</a>;
}
const standalone = location.protocol === 'file:';
const currentPath = () => routeFromPath(standalone ? location.hash.slice(1) || '/' : location.pathname);
function Header({ page, navigate }) {
  const [open, setOpen] = useState(false);
  const [scrolled,setScrolled] = useState(false);
  useEffect(()=>{
    const check = ()=>setScrolled(window.scrollY>25);
    check();
    window.addEventListener('scroll',check,{passive:true});
    return ()=>window.removeEventListener('scroll',check);
  },[]);
  const go = path => {setOpen(false); navigate(path)};
  return <header className={'mast '+(page==='/'?'floating ':'')+(scrolled||open?'solid':'')} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <Link to="/" navigate={go} className="brand" aria-label="EcoSwap home"><Mark/>EcoSwap</Link>
    <nav id="main-navigation" className={open?'links expanded':'links'} aria-label="Main navigation">
      {['/', '/how-it-works', '/research'].map(path => <Link key={path} to={path} navigate={go} aria-current={page === path ? 'page' : undefined}>{routes[path]}</Link>)}
    </nav>
    <Link to="/studio" navigate={go} className="open-studio" aria-current={page==='/studio'?'page':undefined}>Swap Studio <Arrow angle={-45}/></Link>
    <button className="hamburger" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="main-navigation" onClick={()=>setOpen(!open)}><i/><i/></button>
  </header>;
}
function Footer({navigate}) {
  return <footer className="footer"><Link to="/" navigate={navigate} className="brand"><Mark/>EcoSwap</Link><p>Computational gastronomy · IIIT Delhi</p><Link to="/how-it-works" navigate={navigate}>Methods & sources</Link></footer>
}
function PageIntro({ eyebrow, title, children }) {
  return <div className="page-intro"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{children}</p></div>;
}
function Loading({ label = 'Loading the recipe studio' }) {
  return <div className="loading-state" role="status"><span className="spinner" /><h2>{label}</h2><p>The free recipe service may need about a minute to wake up.</p></div>;
}
function ErrorBox({ message, retry }) {
  return <div className="error-box" role="alert"><strong>We couldn’t complete that.</strong><p>{message}</p>{retry && <button className="button green" onClick={retry}>Try again</button>}</div>;
}
const format = (value, digits = 3) => Number(value).toLocaleString('en', { maximumFractionDigits: digits, minimumFractionDigits: digits });

function Count({value, digits=1}){
  const ref=useRef(null);
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const start=performance.now();
    let frame;
    function tick(now){
      const t=Math.min(1, Math.max(0,(now-start)/950));
      ref.current.textContent=format(value*(1-(1-t)**4),digits);
      if(t<1) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[value,digits]);
  return <span ref={ref}>{format(value,digits)}</span>
}
function About({ navigate }) {
  return <>
    <PageIntro eyebrow="How it works" title={<>Inside <em>EcoSwap.</em></>}>What happens to a recipe’s carbon footprint when you change just one ingredient?</PageIntro>
    <div className="about-feature"><img src={dishes[1].image} alt="Illustration of chicken and chickpeas on rice" /><div><p className="eyebrow">A little context</p><h2>It starts with<br />what’s on your plate.</h2><p>Ingredients have different production footprints. EcoSwap combines mapped emissions data with evidence of substitutions people have used, then compares possible replacement amounts.</p><p>You choose the dish and how much change you’re comfortable with. The tool shows its estimates and the evidence behind each suggestion.</p><Link to="/studio" navigate={navigate} className="button green">Try the Swap Studio</Link></div></div>
    <section className="method-section"><div><p className="eyebrow">From recipe to possibility</p><h2>How a swap<br /><em>takes shape.</em></h2></div><div className="method-list"><article><h3>Choose your starting point</h3><p>Pick an example recipe or import your own ingredient list. Match quantities to the mapped food state: raw meat, cooked grains, and so on.</p></article><article><h3>Explore supported alternatives</h3><p>We look for substitutions observed in the GISMo training data, then filter by food family, cooking role, exclusions, and lower estimated emissions.</p></article><article><h3>Decide how much to change</h3><p>Compare 25%, 50%, 75%, or full replacement where the rules permit. A “keep original” option lets the system suggest no change.</p></article><article><h3>See the difference</h3><p>Compare carbon estimates, inspect the evidence, and download the adapted ingredient list. Cooking instructions and sensory equivalence still need kitchen testing.</p></article></div></section>
    <section className="sources-section"><p className="eyebrow">Open about our ingredients</p><h2>The data behind the dish.</h2><div className="source-grid"><article><h3>AGRIBALYSE</h3><p>French-average carbon factors mapped to specific food products and states.</p><a href="https://data.ademe.fr/datasets/agribalyse-31-synthese" target="_blank" rel="noreferrer">Explore the source</a></article><article><h3>GISMo</h3><p>Observed ingredient substitutions, used for training support and recipe context.</p><a href="https://github.com/facebookresearch/gismo" target="_blank" rel="noreferrer">Explore the source</a></article><article><h3>FlavorGraph</h3><p>Available flavour-compound profiles, with missing or sparse coverage made explicit.</p><a href="https://github.com/lamypark/FlavorGraph" target="_blank" rel="noreferrer">Explore the source</a></article></div></section>
    <aside className="honesty-note"><Leaf /><div><h3>A research tool, with room to learn.</h3><p>Lower carbon does not automatically mean identical taste, better nutrition, or suitability for an allergy. The mappings and cooking rules need expert review; the physical taste pilot has not yet been conducted. This project is for academic, noncommercial use.</p></div></aside>
    <p className="small-note">AI-generated dish illustrations include decorative garnishes. Calculations use the listed recipe ingredients.</p>
  </>;
}
function DataTable({ rows }) {
  if (!rows?.length) return <p>No results available.</p>;
  const keys = Object.keys(rows[0]);
  return <div className="table-scroll"><table><thead><tr>{keys.map(key => <th key={key}>{key.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{keys.map(key => <td key={key}>{typeof row[key] === 'number' ? Number.isInteger(row[key]) ? row[key].toLocaleString() : row[key].toFixed(4) : String(row[key] ?? '—')}</td>)}</tr>)}</tbody></table></div>;
}
function Research({ data }) {
  const { summary, weights, manifest, mapping } = data;
  return <>
    <PageIntro eyebrow="Research" title={<>Testing the <em>model.</em></>}>Compare prediction accuracy and estimated emissions across the study recipes.</PageIntro>
    <div className="metrics">{[[manifest.catalogue_ingredients,'Mapped ingredients'],[summary.audit.evaluated_test_records,'Test examples'],[24,'Recipe scenarios']].map(([n,label])=><div key={label}><strong><Count value={n} digits={0}/></strong>{label}</div>)}</div>
    <section className="research-section"><h2>Recovering observed substitutions</h2><p>{summary.audit.evaluated_test_records.toLocaleString()} mapped test examples from {summary.audit.original_gismo_test_records.toLocaleString()} original GISMo test records. Targets outside the permitted candidate set count as misses.</p><DataTable rows={summary.benchmark} /><p className="small-note">Feasible-target metrics only include cases whose answer is in the candidate set. Recovery of an observed substitute is not a sensory evaluation. The simple frequency baseline performs better on top-1 recovery.</p></section>
    <section className="research-section"><h2>Carbon estimates across the scenarios</h2><p>These authored examples illustrate the model’s behaviour. They are not a representative sample of recipes or measured real-world savings.</p><DataTable rows={summary.scenarios} /></section>
    <section className="research-section"><h2>How the model weighs evidence</h2><div className="weight-row">{Object.entries(weights).map(([key, value]) => <div key={key}><strong>{Math.round(value * 100)}%</strong><span>{key === 'support' ? 'Training support' : key === 'context' ? 'Recipe context' : 'Compound overlap'}</span></div>)}</div><p>These base weights are manually chosen so flavour-compound evidence influences recommendations when profiles are available. Compound weight is reduced for sparse profiles; missing terms are omitted and available weights are normalized. The optimizer trades estimated whole-recipe carbon reduction against a declared change penalty; it is not a prediction of flavour preservation.</p><details className="evidence"><summary>Ingredient mappings</summary><DataTable rows={mapping} /></details><details className="evidence"><summary>Source manifest & coverage</summary><pre>{JSON.stringify(manifest, null, 2)}</pre></details></section>
    <section className="pilot-section"><div><p className="eyebrow">The next step is in the kitchen</p><h2>A taste pilot.<br /><em>Not a taste promise.</em></h2><p>The protocol is ready; the physical pilot is pending. Blind flavour-similarity and liking ratings should be collected separately.</p></div><div className="download-list"><a download="taste_pilot_protocol.md" href={apiUrl('download/taste_pilot_protocol.md')}>Taste pilot protocol <span>MD</span></a><a download="taste_ratings_template.csv" href={apiUrl('download/taste_ratings_template.csv')}>Rating sheet <span>CSV</span></a><a download="REPORT.md" href={apiUrl('download/REPORT.md')}>Full research report <span>MD</span></a></div></section>
    <details className="photo-credits"><summary>Download the computational results</summary><div className="download-list">{['benchmark_metrics.csv', 'scenario_comparison.csv', 'pareto_options.csv', 'weight_sensitivity.csv'].map(name => <a key={name} download={name} href={apiUrl(`download/${name}`)}>{name.replaceAll('_', ' ')} <span>CSV</span></a>)}</div></details>
  </>;
}

function App() {
  const [page, setPage] = useState(() => currentPath());
  const [catalogue, setCatalogue] = useState(null);
  const [research, setResearch] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const pageRef = useRef(null);
  function navigate(path) {
    if(path!==page) {
      history.pushState({}, '', standalone?'#'+path:path);
      setPage(path);
    }
    window.scrollTo(0,0);
  }
  function start(dish) {
    setSaved({preset:dish.id});
    navigate('/studio');
  }
  useEffect(() => { const back = () => { setPage(currentPath()); window.scrollTo(0, 0); }; window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back); }, []);
  useEffect(() => { document.title = `${routes[page] || 'Page not found'} · EcoSwap`; setError(''); pageRef.current?.focus({ preventScroll: true }); }, [page]);
  useEffect(() => {
    if (!((page === '/studio' && !catalogue) || (page === '/research' && !research))) return;
    const controller = new AbortController(); setError('');
    api(page === '/studio' ? 'catalogue' : 'research', { signal: controller.signal }).then(data => { if (page === '/studio') setCatalogue(data); else setResearch(data); }).catch(caught => { if (caught.name !== 'AbortError') setError(caught.name === 'TimeoutError' ? 'The recipe service took too long to respond. Please retry.' : caught.message); });
    return () => controller.abort();
  }, [page, retry, catalogue, research]);
  return <><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById("main")?.focus()}}>Skip to content</a><Header page={page} navigate={navigate} />{page === '/' ? <><Showcase navigate={navigate} start={start}/><Footer navigate={navigate}/></> : <><main id="main" key={page} className={page==='/studio'&&catalogue?'studio-shell':'page-shell'} ref={pageRef} tabIndex="-1">
    {page === '/studio' ? catalogue ? <Studio catalogue={catalogue} saved={saved} onSave={setSaved} /> : error ? <ErrorBox message={error} retry={() => setRetry(retry + 1)} /> : <Loading /> : page === '/how-it-works' ? <About navigate={navigate} /> : page === '/research' ? research ? <Research data={research} /> : error ? <ErrorBox message={error} retry={() => setRetry(retry + 1)} /> : <Loading label="Opening the research" /> : <PageIntro eyebrow="Page not found" title="Let’s get back to the table."><Link to="/" navigate={navigate}>Go home</Link></PageIntro>}
    </main><Footer navigate={navigate} /></>}</>;
}

createRoot(document.getElementById('root')).render(<App />);

