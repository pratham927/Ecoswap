import { recipeCoverage, validateUpload } from './helpers.mjs';

// The portable build carries the same filtered pairs and compound data as the API.
// Recompute the context and objective for the current recipe on every submission.
export function evaluate(snapshot, {recipe,source,alpha,max_fraction,exclude}) {
  const {ingredients}=snapshot.catalogue;
  const weights=snapshot.research.weights;
  validateUpload(recipe,ingredients);
  const {matched,unsupported,label}=recipeCoverage(recipe,ingredients);
  const coverage={partial:!!unsupported.length,label:label||'All original ingredients covered.',
    matched_count:matched.length,original_count:recipe.ingredients.length,
    matched_ids:matched.map(r=>r.id),unsupported};
  const src=matched.find(r=>r.id===source);
  if(!src)throw new Error('Choose a supported ingredient.');
  const context=matched.filter(r=>r!==src);
  function footprint(rows){
    const contributions=rows.filter(row=>Object.hasOwn(ingredients,row.id)).map(row=>{
      const item=ingredients[row.id];
      return {...row,name:item.name,kg_co2e:row.grams/1000*item.factor};
    });
    const total=contributions.reduce((sum,r)=>sum+r.kg_co2e,0);
    return {contributions,total_kg_co2e:total,per_serving_kg_co2e:total/recipe.servings};
  }
  const original=footprint(matched);
  const before=original.total_kg_co2e;
  const options=[{target:source,target_name:'Keep original',fraction:0,before,after:before,
    saved_kg_co2e:0,recipe_reduction_pct:0,change_penalty:0,objective:0,evidence_score:1,
    chemical_similarity:null,chemical_coverage:'unchanged',train_count:0,mass_ratio:1,
    recipe:coverage.partial?{...recipe,carbon_coverage:coverage}:recipe,footprint:original,
    sensitivity:{low:0,high:0}}];
  for(const pair of snapshot.candidates[source]){
    const {target,roles,train_count,context_counts,mass_ratio,note}=pair;
    if(!roles.includes(src.role)||exclude.includes(target))continue;
    let score=weights.support*pair.support_score, weight=weights.support;
    if(context.length){
      const association=context.reduce((sum,r)=>sum+(context_counts[r.id]||0)/train_count,0)/context.length;
      score+=weights.context*association;
      weight+=weights.context;
    }
    if(pair.chemical_similarity!==null){
      const w=weights.chemistry*pair.chemical_weight_reliability;
      score+=w*pair.chemical_similarity;
      weight+=w;
    }
    const evidence=weight?score/weight:0;
    for(const fraction of [.25,.5,.75,1]){
      if(fraction>Math.min(max_fraction,pair.max_fraction))continue;
      const a=ingredients[source].factor,b=mass_ratio*ingredients[target].factor;
      const k=src.grams/1000*fraction;
      const saved=k*(a-b), benefit=before?saved/before:0;
      const penalty=fraction*fraction*(1-evidence);
      const adapted=structuredClone(recipe);
      adapted.name+=' — adapted ingredient list';
      adapted.adaptation_note=note;
      if(coverage.partial)adapted.carbon_coverage=coverage;
      const rows=adapted.ingredients;
      rows.find(r=>r.id===source).grams*=1-fraction;
      const existing=rows.find(r=>r.id===target);
      const grams=src.grams*fraction*mass_ratio;
      if(existing)existing.grams+=grams;
      else rows.push({id:target,role:src.role,grams});
      adapted.ingredients=rows.filter(r=>r.id!==source||r.grams>1e-10);
      options.push({...pair,fraction,before,after:before-saved,saved_kg_co2e:saved,
        recipe_reduction_pct:benefit*100,evidence_score:evidence,change_penalty:penalty,
        objective:alpha*benefit-(1-alpha)*penalty,recipe:adapted,footprint:footprint(adapted.ingredients),
        sensitivity:{low:k*(a*.8-b*1.2),high:k*(a*1.2-b*.8)}});
    }
  }
  const eps=1e-12;
  for(const x of options){
    x.pareto=!options.some(y=>y.saved_kg_co2e>=x.saved_kg_co2e-eps && y.change_penalty<=x.change_penalty+eps &&
      (y.saved_kg_co2e>x.saved_kg_co2e+eps||y.change_penalty<x.change_penalty-eps));
  }
  options.sort((x,y)=>y.objective-x.objective||x.fraction-y.fraction||Number(x.target>y.target)-Number(x.target<y.target));
  return {recipe,original,options,coverage,message:options.length===1?'No suitable alternative found for this ingredient and settings.':null};
}
