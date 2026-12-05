import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {makeGarment} from './garment.js';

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
  let mount, request = 0, custom, customArt, customSpec, active, garment;

  function render() {
    if (!mount || !mount.clientWidth || !mount.clientHeight) return;
    const w = mount.clientWidth, h = mount.clientHeight;
    renderer.setSize(w, h, false);
    const half = Math.max(1.52, 1.37 * h / w);
    camera.top = half; camera.bottom = -half;
    camera.right = half * w / h; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(render);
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
    if(id==='studio') object=measuredBottle(art,bottle,cut);
    else {
      if(!['waterbottle','avocado','shirt'].includes(id))throw Error('Unknown product.');
      if(!library.has(id))library.set(id, loader.loadAsync('./products/'+id+'.glb').then(({scene: model})=>{
        if(id==='shirt'){garment=makeGarment(model);return garment.group}
        const box=new THREE.Box3().setFromObject(model), size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3());
        const group=new THREE.Group(), scale=2.3/Math.max(size.x,size.y,size.z);
        model.position.sub(center);group.add(model);group.scale.setScalar(scale);return group;
      }).catch(e=>{library.delete(id);throw e}));
      object=await library.get(id);
    }
    if(ticket!==request)return false;
    if(id==='shirt')garment.place(placement);
    if(active!==object){pivot.clear();pivot.add(object);active=object}
    render();return true;
  }
  return {attach,show,turn(degrees){pivot.rotation.y=degrees*Math.PI/180;render()},snapshot(){render();return renderer.domElement.toDataURL('image/png')}};
}
