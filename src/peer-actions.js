import {applyEdition} from './fit.js';
export async function readCatalogue({edition}={}) {
  const url=new URL('./catalogue.json',import.meta.url);
  const res=await fetch(url,{cache:'no-store'});
  if(!res.ok) throw new Error('Could not read the publisher catalogue.');
  return applyEdition(await res.json(),edition);
}
export function registerActions(registry) {
  registry.register({name:'read_catalogue',description:'Read the public demo catalogue, revision and dimensions in millimetres. Optionally read a named bottle sample edition.',effect:'read',availability:'bridge',callerOrigins:['*'],
    inputSchema:{type:'object',properties:{edition:{type:'string',maxLength:5}},additionalProperties:false},execute:readCatalogue});
}
