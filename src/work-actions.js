import {assess} from './fit.js';
export function registerActions(registry) {
  registry.register({name:'current_proof',description:'Read the last inspected combination on this page, including supplier revisions and evidence. Artwork bytes stay private.',effect:'read',
    inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>globalThis.currentFit?.() || {state:'unchecked'}});
  registerPublic(registry);
}
export function registerPublic(registry) {
  const numbers=names=>Object.fromEntries(names.map(n=>[n,{type:'number',minimum:0,maximum:1000}]));
  const properties=numbers(['diameter','wall','gap','width','height','bleed','artWidth','artHeight']);
  registry.register({name:'check_dimensions',description:'Calculate rectangular cut fit on a straight cylindrical label panel, from explicit measurements supplied in mm.',effect:'read',availability:'bridge',callerOrigins:['*'],inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},
    execute:p=>assess({shape:'cylinder',diameter:p.diameter,wall:p.wall,gap:p.gap},{width:p.width,height:p.height,bleed:p.bleed},{width:p.artWidth,height:p.artHeight})});
}
