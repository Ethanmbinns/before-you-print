import * as THREE from 'three';

export function makeGarment(source) {
  source.updateMatrixWorld(true);
  const group = new THREE.Group();
  const box = new THREE.Box3();
  const pieces = [];let fabric;
  source.traverse(node => {
    if(!node.isMesh)return;
    fabric=node.material;
    const geometry = node.geometry.clone();
    // Use the resting garment. Its optional body morphs span sizes outside this mockup.
    geometry.morphAttributes={};geometry.applyMatrix4(node.matrixWorld);
    geometry.computeBoundingBox(); box.union(geometry.boundingBox);
    pieces.push(geometry);
  });
  const center=box.getCenter(new THREE.Vector3());
  const size=box.getSize(new THREE.Vector3());
  const uniforms={
    ink:{value:null}, placement:{value:new THREE.Vector4(0,.15,.78,.78)}, face:{value:1}
  };
  const cloth=new THREE.MeshStandardMaterial({color:0xe6dac3,map:fabric?.map,normalMap:fabric?.normalMap,roughness:.96,side:THREE.DoubleSide});
  cloth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 clothPos; varying vec3 clothNormal;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPos=position; clothNormal=normal;');
    shader.fragmentShader='uniform sampler2D ink; uniform vec4 placement; uniform float face; varying vec3 clothPos; varying vec3 clothNormal;\n'+shader.fragmentShader;
    // The CC0 garment includes a printed crest. Sample the unprinted reverse
    // panel at the same height there, keeping the collar, weave and seam texture.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        float crest=length((vMapUv-vec2(.576,.408))/vec2(.069,.164));
        vec4 clothTex=mix(texture2D(map,vMapUv-vec2(.4,0.)),texture2D(map,vMapUv),smoothstep(.84,1.12,crest));
        diffuseColor*=clothTex;
      #endif
      vec2 coord=(vec2(face*clothPos.x,clothPos.y)-placement.xy)/placement.zw+0.5;
      if(face*clothNormal.z>0.08 && face*clothPos.z>-0.04 && all(greaterThanEqual(coord,vec2(0.))) && all(lessThanEqual(coord,vec2(1.)))){
        vec4 pigment=texture2D(ink,coord);
        diffuseColor.rgb=mix(diffuseColor.rgb,pigment.rgb,pigment.a);
      }`);
  };
  for(const geometry of pieces){
    geometry.translate(-center.x,-center.y,-center.z);
    const scale=2.38/size.y;geometry.scale(scale,scale,scale);
    group.add(new THREE.Mesh(geometry,cloth));
  }
  let previous;
  return {group,place(style){
    cloth.color.set(style.cloth);
    if(style.image!==previous){
      uniforms.ink.value?.dispose();const t=new THREE.Texture(style.image);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;
      uniforms.ink.value=t;previous=style.image;
    }
    const w=style.scale;
    uniforms.placement.value.set(style.x,style.y,w,w*style.image.height/style.image.width);
    uniforms.face.value=style.side==='back'?-1:1;
  }};
}
