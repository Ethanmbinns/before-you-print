export function connectLibrary(shelf,openUpload){
  const byId=id=>document.getElementById(id),grid=byId('product-grid'),search=byId('product-search');
  let category='All products',personal=[];
  function filter(){
    const term=search.value.trim().toLowerCase();
    let count=0;
    for(const tile of grid.querySelectorAll('.product-tile')){
      const matches=(category==='All products'||tile.dataset.category===category)&&(tile.dataset.name+' '+tile.dataset.category.toLowerCase()).includes(term);
      tile.hidden=!matches;if(matches)count++;
    }
    byId('category-title').textContent=category;byId('product-count').textContent=count+' '+(count===1?'product':'products');
    byId('library-empty').hidden=count!==0;
    for(const b of document.querySelectorAll('[data-category-filter]'))b.setAttribute('aria-pressed',String(category===b.dataset.categoryFilter));
  }
  function personalTile(item){
    const a=document.createElement('a');a.className='product-tile';a.href='#studio/'+item.id;a.dataset.category='My products';a.dataset.name=item.name.toLowerCase();a.dataset.personal='true';
    const photo=document.createElement('div');photo.className='tile-image tone-linen custom-thumb';
    const img=new Image();img.src=item.thumb;img.alt='';photo.append(img);
    const title=document.createElement('div');title.className='tile-name';
    const name=document.createElement('strong');name.textContent=item.name;
    const arrow=document.createElement('span');arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');title.append(name,arrow);
    const type=document.createElement('small');type.textContent='My products';a.append(photo,title,type);return a;
  }
  async function refresh(){
    personal=await shelf.list();
    for(const a of grid.querySelectorAll('[data-personal]'))a.remove();
    grid.prepend(...personal.slice().reverse().map(personalTile));filter();
  }
  search.oninput=filter;
  for(const b of document.querySelectorAll('[data-category-filter]'))b.onclick=()=>{category=b.dataset.categoryFilter;filter()};
  byId('clear-search').onclick=()=>{category='All products';search.value='';filter()};
  for(const b of document.querySelectorAll('[data-add-photos]'))b.onclick=openUpload;
  refresh();return {refresh,reset(){category='All products';search.value='';filter()}};
}

export function connectWalkthrough(){
  const $=id=>document.getElementById(id),panel=$('walk-panel'),launch=$('launch-walk');
  const steps=[
    ['Choose a product','Browse the library or use Add product photos for an item of your own. We’ll use the canvas tote for this walkthrough.','#product-grid','#product-studio'],
    ['Add your artwork','The sample design is ready to try. Upload your own image or use the label from the fit workbench.','#print-tools','#studio/tote'],
    ['Check the placement','Adjust the print size or position. Drag the product or use the rotation slider to check the other side. On photos, drag the four corners of the artwork.','#placement-tools','#studio/tote'],
    ['Export the mockup','Download the current view, the complete contact sheet or all fifteen PNGs. Library products are ready to export immediately.','#export-tools','#studio/tote'],
    ['Try your own photos','Give the product a name and add numbered photos with the front first. In its editor, position your artwork on the front photo, then choose Generate 15 aligned views. Your saved item appears in My products.','[data-add-photos]','#product-studio'],
    ['Check a bottle label','For measured packaging, choose a bottle and printer’s cut, then check label fit. You control when the app reads each supplier’s catalogue.','#inspect','#workbench']
  ];
  let index=0,returnTo,highlight;
  function close(){
    panel.hidden=true;highlight?.classList.remove('walk-target');document.body.classList.remove('walking');
    if(returnTo!==location.hash)location.hash=returnTo||'#product-studio';
    launch.focus({preventScroll:true});
  }
  function render(){
    const [title,body,selector,route]=steps[index];
    highlight?.classList.remove('walk-target');if(location.hash!==route)location.hash=route;
    $('walk-step').textContent='Walkthrough · '+(index+1)+' of '+steps.length;
    $('walk-title').textContent=title;$('walk-body').textContent=body;$('walk-prev').disabled=index===0;
    $('walk-next').textContent=index===steps.length-1?'Finish':'Next';
    requestAnimationFrame(()=>{if(panel.hidden)return;highlight=document.querySelector(selector);highlight?.classList.add('walk-target');highlight?.scrollIntoView({block:index===0?'start':'center',behavior:'instant'})});
  }
  launch.onclick=()=>{if(!panel.hidden){close();return}returnTo=location.hash;index=0;panel.hidden=false;document.body.classList.add('walking');render();$('walk-next').focus({preventScroll:true})};
  $('walk-close').onclick=close;$('walk-prev').onclick=()=>{if(index>0){index--;render()}};
  $('walk-next').onclick=()=>{if(index===steps.length-1){close();return}index++;render()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&!document.querySelector('dialog[open]'))close()});
}
