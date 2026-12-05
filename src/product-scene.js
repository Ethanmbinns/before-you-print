import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {makeGarment} from './garment.js';
import {catalogueModel} from './catalogue-models.js';
import {productById} from './product-library.js';

function printableModel(source,id){
  const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3());
  const shifted=new THREE.Group(),group=new THREE.Group();
  shifted.add(source);shifted.position.copy(box.getCenter(new THREE.Vector3())).negate();
  group.add(shifted);group.scale.setScalar(2.28/Math.max(size.x,size.y,size.z));
  const inv={value:new THREE.Matrix4()},map={value:null},area={value:new THREE.Vector4()},side={value:1};
  let previous;
  source.traverse(mesh=>{
    if(!mesh.isMesh||(!mesh.userData.printable&&!['flask','avocado'].includes(id)))return;
    const decorate=base=>{
      const mat=base.clone();
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{printInverse:inv,printMap:map,printArea:area,printSide:side});
        shader.vertexShader='uniform mat4 printInverse; varying vec3 printPoint;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nprintPoint=(printInverse*modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='uniform sampler2D printMap; uniform vec4 printArea; uniform float printSide; varying vec3 printPoint;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec2 uvPrint=(vec2(printSide*printPoint.x,printPoint.y)-printArea.xy)/printArea.zw+.5;
          vec3 surface=normalize(cross(dFdx(printPoint),dFdy(printPoint)));
          if(printSide*surface.z>.12 && all(greaterThanEqual(uvPrint,vec2(0.))) && all(lessThanEqual(uvPrint,vec2(1.)))){
            vec4 pigment=texture2D(printMap,uvPrint);
            diffuseColor.rgb=mix(diffuseColor.rgb,pigment.rgb,pigment.a);
          }`);
      };return mat;
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(decorate):decorate(mesh.material);
  });
  return {group,rotate(r){inv.value.makeRotationY(-r)},place(style){
    if(previous!==style.image){map.value?.dispose();const t=new THREE.Texture(style.image);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;map.value=t;previous=style.image}
    const product=productById.get(id),width=product.width*style.scale/.84;
    area.value.set(style.x,(product.y||0)+style.y-.23,width,width*style.image.height/style.image.width);
    side.value=style.side==='back'?-1:1;
  }};
}

export function makeScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .99;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Rotatable 3D product');
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const environment = new THREE.PMREMGenerator(renderer);
  const lightMap = environment.fromScene(room, .04);
  scene.environment = lightMap.texture;
  scene.environmentIntensity = .74;
  room.dispose(); environment.dispose();
  const fill = new THREE.HemisphereLight(0xfff9eb, 0x82765f, .65);
  const key = new THREE.DirectionalLight(0xfff3dc, 1.65);
  key.position.set(-3, 5, 5);
  scene.add(fill, key);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  camera.position.set(0, 1.15, 7); camera.lookAt(0, 0, 0);
  const pivot = new THREE.Group();
  scene.add(pivot);
  const loader = new GLTFLoader(), library = new Map();
  let mount, request = 0, custom, customArt, customSpec, active, printable;

  function render(edge) {
    if (!mount || !mount.clientWidth || !mount.clientHeight) return;
    const w = edge || mount.clientWidth, h = edge || mount.clientHeight;
    renderer.setSize(w, h, false);
    const half = Math.max(1.52, 1.37 * h / w);
    camera.top = half; camera.bottom = -half;
    camera.right = half * w / h; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(()=>render());
  function attach(target) {
    if (mount !== target) {
      resize.disconnect(); mount = target;
      target.replaceChildren(renderer.domElement); resize.observe(target);
    }
    render();
  }
  function measuredBottle(art, b, d) {
    const radius = (b?.diameter || 45) / 2, wall = b?.wall || 48;
    const spec = [radius, wall, d?.width, d?.height].join('|');
    if (custom && customSpec === spec && customArt === art) return custom;
    if (custom) {
      custom.traverse(node => {
        node.geometry?.dispose();
        if (node.material) { node.material.map?.dispose(); node.material.dispose(); }
      });
    }
    customSpec = spec; customArt = art;
    const group = new THREE.Group();
    const body = new THREE.LatheGeometry([[0,0],[radius*.83,0],[radius*.97,1.2],[radius,2.8],[radius,wall+2],[radius*.97,wall+4],[radius*.85,wall+7],[radius*.60,wall+11],[radius*.47,wall+13],[radius*.47,wall+16],[0,wall+16]].map(([x,y])=>new THREE.Vector2(x,y)),96);
    group.add(new THREE.Mesh(body, new THREE.MeshPhysicalMaterial({ color:0x995328, roughness:.23, metalness:.12, clearcoat:1 })));
    const capHeight = 12;
    const capGeo = new THREE.CylinderGeometry(radius*.53, radius*.53, capHeight, 96);
    const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({color:0x252a24, roughness:.38, metalness:.45}));
    cap.position.y=wall+19;group.add(cap);
    const ridges = new THREE.InstancedMesh(new THREE.BoxGeometry(.33,capHeight*.89,.37),new THREE.MeshStandardMaterial({color:0x3f433b,roughness:.44}),72);
    const transform = new THREE.Object3D();
    for(let i=0;i<72;i++){const a=i*2*Math.PI/72;transform.position.set(radius*.53*Math.sin(a),cap.position.y,radius*.53*Math.cos(a));transform.rotation.y=a;transform.updateMatrix();ridges.setMatrixAt(i,transform.matrix)}
    group.add(ridges);
    const texture=new THREE.CanvasTexture(art);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const radians=Math.min(2*Math.PI,(d?.width||110)/radius), height=d?.height||52;
    const wrap = new THREE.CylinderGeometry(radius+.13,radius+.13,height,128,1,true,-radians/2,radians);
    const label=new THREE.Mesh(wrap,new THREE.MeshStandardMaterial({map:texture,roughness:.82,side:THREE.DoubleSide}));
    label.position.y=2+height/2;group.add(label);
    const scale=2.32/(wall+25);group.scale.setScalar(scale);group.position.y=-1.16;
    custom=group;return group;
  }
  async function show(id, art, bottle, cut, placement) {
    const ticket=++request;
    let object;
    let surface;
    if(id==='proof') object=measuredBottle(art,bottle,cut);
    else {
      if(!productById.has(id)||id==='camera')throw Error('Unknown model.');
      if(!library.has(id))library.set(id,(async()=>{
        const file={shirt:'shirt',flask:'waterbottle',avocado:'avocado'}[id];
        const model=file?(await loader.loadAsync('./products/'+file+'.glb')).scene:catalogueModel(id);
        return id==='shirt'?makeGarment(model):printableModel(model,id);
      })().catch(e=>{library.delete(id);throw e}));
      surface=await library.get(id);object=surface.group;
    }
    if(ticket!==request)return false;
    printable=surface;surface?.place(placement);surface?.rotate?.(pivot.rotation.y);
    if(active!==object){pivot.clear();pivot.add(object);active=object}
    render();return true;
  }
  function rotate(degrees){pivot.rotation.y=degrees*Math.PI/180;printable?.rotate?.(pivot.rotation.y)}
  return {attach,show,turn(degrees){rotate(degrees);render()},snapshot(){render();return renderer.domElement.toDataURL('image/png')},
    sheet(edge=480){
      const image=document.createElement('canvas');image.width=edge*5;image.height=edge*3;
      const ctx=image.getContext('2d'),angle=THREE.MathUtils.radToDeg(pivot.rotation.y);
      try{for(let i=0;i<15;i++){rotate(i*24);render(edge);ctx.drawImage(renderer.domElement,i%5*edge,Math.floor(i/5)*edge,edge,edge)}}
      finally{rotate(angle);render()}
      return image;
    }};
}
