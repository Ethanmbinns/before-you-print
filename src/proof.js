const encoder=new TextEncoder();
export function makeProof(art,die,bottle,revisions){
  const w=595.2756,h=841.8898,k=72/25.4,x=48,y=560,dw=die.width*k,dh=die.height*k;
  if(dw>w-96||dh>460)throw new Error('The label exceeds the A4 proof area.');
  const img=Uint8Array.from(atob(art.toDataURL('image/jpeg',.97).split(',')[1]),v=>v.charCodeAt(0));
  const safe=s=>String(s).replace(/[^ -~]/g,' ').replace(/[()\\]/g,'\\$&');
  const txt=(s,x,y,size=11)=>'BT /F1 '+size+' Tf '+x+' '+y+' Td ('+safe(s)+') Tj ET\n';
  const ctl=txt('Before You Print',x,782,24)+txt('PHYSICAL FIT PROOF  /  millimetres',x,752)+txt('Print A4 at Actual Size / 100%. Disable Fit to page.',x,723)+
    txt('Trim '+die.width+' x '+die.height+' mm  |  '+bottle.name+'  |  '+die.name,x,700)+txt('Source editions: '+revisions.join(' / '),x,679)+
    'q '+dw+' 0 0 '+dh+' '+x+' '+(y-dh)+' cm /Im Do Q\n0.25 w 0 G '+x+' '+(y-dh)+' '+dw+' '+dh+' re S\n'+
    '1 w '+x+' 140 m '+(x+50*k)+' 140 l S '+x+' 136 m '+x+' 144 l S '+(x+50*k)+' 136 m '+(x+50*k)+' 144 l S\n'+
    txt('This line must measure 50 mm on paper.',x,116)+txt('Cut the trim outline and wrap it on the physical sample. Bleed is excluded.',x,90)+txt('Fit proof only. Verify adhesion, curvature and print-ready artwork with your supplier.',x,68,10);
  const parts=[],offsets=[0];let length=0;
  function add(v){const b=typeof v==='string'?encoder.encode(v):v;parts.push(b);length+=b.length}
  function obj(n,fn){offsets[n]=length;add(n+' 0 obj\n');fn();add('\nendobj\n')}
  add('%PDF-1.4\n');obj(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));obj(2,()=>add('<< /Type /Pages /Count 1 /Kids [3 0 R] >>'));
  obj(3,()=>add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /Font << /F1 4 0 R >> /XObject << /Im 5 0 R >> >> /Contents 6 0 R >>'));
  obj(4,()=>add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'));
  obj(5,()=>{add('<< /Type /XObject /Subtype /Image /Width '+art.width+' /Height '+art.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n');add(img);add('\nendstream')});
  obj(6,()=>{add('<< /Length '+encoder.encode(ctl).length+' >>\nstream\n');add(ctl);add('endstream')});
  const start=length;add('xref\n0 7\n0000000000 65535 f \n');for(const v of offsets.slice(1))add(String(v).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');return new Blob(parts,{type:'application/pdf'});
}
