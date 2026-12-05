// Product photos and placements belong to this browser. The gallery only reads
// thumbnails until a saved product is opened.
export function photoShelf(){
  const memory=new Map();
  const database=new Promise(resolve=>{
    try{
      const open=indexedDB.open('before-you-print-library',1);
      open.onupgradeneeded=()=>{for(const name of ['products','thumbnails'])open.result.createObjectStore(name,{keyPath:'id'})};
      open.onsuccess=()=>resolve(open.result);open.onerror=()=>resolve(null);open.onblocked=()=>resolve(null);
    }catch{resolve(null)}
  });
  const meta=({id,name,thumb})=>({id,name,thumb});
  async function read(store,id){
    const db=await database;if(!db)return null;
    return new Promise(resolve=>{
      const object=db.transaction(store).objectStore(store),r=id?object.get(id):object.getAll();
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);
    });
  }
  return {
    async list(){const saved=await read('thumbnails');return [...new Map([...(saved||[]),...[...memory.values()].map(meta)].map(item=>[item.id,item])).values()]},
    async get(id){return memory.get(id)||await read('products',id)},
    async remove(id){
      const db=await database;
      if(db)await new Promise((resolve,reject)=>{
        const tx=db.transaction(['products','thumbnails'],'readwrite');
        tx.objectStore('products').delete(id);tx.objectStore('thumbnails').delete(id);
        tx.oncomplete=resolve;tx.onerror=tx.onabort=reject;
      });
      memory.delete(id);
    },
    async save(record){
      memory.set(record.id,record);
      const db=await database;if(!db)return false;
      return new Promise(resolve=>{
        const tx=db.transaction(['products','thumbnails'],'readwrite');
        tx.objectStore('products').put(record);tx.objectStore('thumbnails').put(meta(record));
        tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false);
      });
    }
  };
}
