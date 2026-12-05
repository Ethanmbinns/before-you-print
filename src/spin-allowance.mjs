import {get, put, BlobPreconditionFailedError} from '@vercel/blob';
import {randomUUID} from 'node:crypto';

// Keep headroom below the provider's $10 setting for calls made during setup,
// delayed billing and rounding. The rolling period spans a whole billing month.
const ceiling = 700;
const period = 32 * 86400000;
const pathname = 'spin-allowance.json';
export const holds = {turntable:150, 'align-turntable':50, illustrate:150, 'print-art':150, review:50};

export function makeAllowance(storage, now = Date.now) {
  let writeCheck;
  async function current() {
    const {value,etag} = await storage.read();
    if (!etag || value.version !== 1 || !Array.isArray(value.entries)) throw Error('Invalid allowance');
    const entries = value.entries;
    if (!entries.every(e => typeof e.id === 'string' && Number.isSafeInteger(e.at) && Number.isSafeInteger(e.cents) && e.cents > 0)) throw Error('Invalid reservation');
    return {etag, entries:entries.filter(e => e.at >= now() - period)};
  }
  const total = entries => entries.reduce((n,e) => n+e.cents,0);
  async function change(update) {
    for (let attempt=0; attempt<5; attempt++) {
      const {entries,etag} = await current();
      if (!update(entries)) return false;
      if (await storage.replace(etag,{version:1,entries})) return true;
    }
    throw Error('Allowance busy');
  }
  return {
    async status() {
      try {
        // Verify the deployment has conditional write access before offering
        // generation. Share this first health check between simultaneous guests.
        writeCheck ??= change(()=>true);
        await writeCheck;
        return ceiling-total((await current()).entries) >= holds.turntable+holds['align-turntable'] ? 'ready' : 'limited';
      } catch { writeCheck=undefined; return 'unavailable'; }
    },
    async reserve(operation) {
      const cents = holds[operation], id = randomUUID();
      if (!cents) throw Error('Unpriced operation');
      // Leave room for one alignment when admitting a new image edit.
      const needed = operation==='turntable' ? cents+holds['align-turntable'] : cents;
      const saved = await change(entries => {
        if (total(entries)+needed > ceiling) return false;
        entries.push({id, at:now(), cents}); return true;
      });
      return saved ? id : null;
    },
    async settle(id,cents) {
      await change(entries => {
        const entry=entries.find(e=>e.id===id);
        if (!entry || !Number.isSafeInteger(cents) || cents < 1 || cents === entry.cents) return false;
        entry.cents=cents; return true;
      });
    }
  };
}

export const guestAllowance = makeAllowance({
  async read() {
    const file=await get(pathname,{access:'private',useCache:false});
    if (file?.statusCode!==200) throw Error('Allowance unavailable');
    return {etag:file.blob.etag, value:await new Response(file.stream).json()};
  },
  async replace(etag,value) {
    try {
      await put(pathname,JSON.stringify(value),{access:'private', ifMatch:etag, contentType:'application/json', addRandomSuffix:false});
      return true;
    } catch (error) {
      if(error instanceof BlobPreconditionFailedError) return false;
      throw error;
    }
  }
});

export function meteredRequest(allowance,operation,fetcher) {
  return async (url,options) => {
    let id;
    try { id=await allowance.reserve(operation); }
    catch { return Response.json({error:{code:'spin_allowance_unavailable'}},{status:503}); }
    if(!id) return Response.json({error:{code:'spin_allowance_reached'}},{status:429});
    const response=await fetcher(url,options);
    if(response.ok) {
      try {
        const {usage}=await response.clone().json();
        if(Number.isSafeInteger(usage?.input_tokens) && usage.input_tokens>=0 && Number.isSafeInteger(usage?.output_tokens) && usage.output_tokens>0) {
          // Bound all inputs at the uncached image rate and round up with a
          // margin. Unknown usage, failed requests and failed writes keep the hold.
          const image=url.includes('/images/'), inputRate=image?8:2.5,outputRate=image?30:15;
          const cents=1+Math.ceil(1.25*(usage.input_tokens*inputRate+usage.output_tokens*outputRate)/10000);
          await allowance.settle(id,cents);
        }
      } catch { /* Keep the original reservation. */ }
    }
    return response;
  };
}
