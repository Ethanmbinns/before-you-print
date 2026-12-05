import {boot} from './runtime/index.js';
const details=document.querySelector('#assistant');
let started=false;
async function start(){
  if(!details.open || started)return;
  started=true;
  try {await boot('#agent-app',{originUrl:new URL('./',import.meta.url).href,sandboxWorkerUrl:new URL('./runtime/sandbox-worker.js',import.meta.url).href});document.querySelector('#agent-status').textContent='Browser runtime ready. Choose a model provider to chat.'}
  catch(e){started=false;document.querySelector('#agent-status').textContent='Assistant unavailable: '+e.message}
}
details.addEventListener('toggle',start);start();
