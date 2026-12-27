import * as T from './three.module.min.js';

export const colors = [
  ['Jade','#42c8ad'], ['Coral','#fb806c'], ['Sky','#63b5fe'], ['Lilac','#b799ff'],
  ['Amber','#ffb23e'], ['Rose','#f27ea0'], ['Mint','#84dbc0'], ['Pearl','#f4e6c9'],
  ['Iris','#939aff'], ['Fern','#97c966'], ['Peach','#ffa783'], ['Azure','#349cd8']
];
const names = 'Finch Moon Willow Fox Comet Star Dawn Swan Cloud Wren Mist Lake Lark Lotus Feather Rain Pine Dove River Owl Echo Sun Bloom Sparrow'.split(' ');

export const hats = ['Halo', 'Crown', 'Cat', 'Bloom'];

export function cleanName(value) {
  if (typeof value !== 'string') return '';
  const name = value.normalize('NFC').replace(/[<>\p{Cc}\p{Cf}]/gu,'').replace(/\s+/gu,' ').trim();
  return name.length <= 20 && /[\p{L}\p{N}\p{So}]/u.test(name) ? name : '';
}

export function profile(id, choices = {}) {
  let seed = 0;
  for (const char of id) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  const cloak = Number.isInteger(choices.cloak) && colors[choices.cloak] ? choices.cloak : seed % colors.length;
  const [shade, color] = colors[cloak];
  const hat = hats.includes(choices.hat) ? choices.hat : 'Halo';
  const alias = names[Math.floor(seed / colors.length) % names.length];
  const name = cleanName(choices.name) || shade + ' ' + alias + ' ' + (10 + (seed >>> 12) % 90);
  return { cloak, color, name, hat };
}

export function traveler(look) {
  const { name, color, hat } = look;
  const body = new T.Group();
  const fabric = new T.MeshStandardMaterial({color, roughness: .8});
  const gold = new T.MeshBasicMaterial({color: 0xffdc8d});
  const dark = new T.MeshStandardMaterial({color: 0x0b2230});
  function part(shape, material, x, y, z) {
    const mesh = new T.Mesh(shape, material);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  }
  const sphere = new T.SphereGeometry(1, 20, 14);
  const oval = (material, x, y, z, w, h, d) => {
    const mesh = part(sphere, material, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  };
  oval(new T.MeshBasicMaterial({color:0x00111c, transparent:true, opacity:.32, depthWrite:false}),
    0, .024, 0, .48, .01, .36);
  const feet = [];
  for (const side of [-1, 1]) {
    feet.push(oval(dark, .13 * side, .11, -.04, .105, .11, .16));
    oval(fabric, .295 * side, .86, 0, .1, .3, .13).rotation.z = side * .22;
    oval(gold, .35 * side, .63, -.025, .078, .09, .08);
    oval(gold, .09 * side, 1.44, -.341, .024, .048, .02);
  }
  part(new T.CylinderGeometry(.22, .34, .84, 24), fabric, 0, .69, 0);
  part(new T.CylinderGeometry(.34, .35, .05, 24), gold, 0, .28, 0);
  oval(dark, 0, 1.1, 0, .34, .116, .32);
  oval(gold, 0, 1.15, 0, .34, .045, .32);
  oval(fabric, 0, 1.48, 0, .35, .37, .32);
  oval(dark, 0, 1.45, -.248, .262, .232, .10);
  part(new T.OctahedronGeometry(.084), gold, 0, .91, -.26).scale.y = 1.45;
  part(new T.OctahedronGeometry(.11), gold, 0, 1.44, .318).scale.set(1, 1.5, .25);
  part(new T.TorusGeometry(.155, .018, 8, 28), gold, 0, 1.44, .30);
  if (hat === 'Crown') {
    part(new T.CylinderGeometry(.256,.222,.115,24),gold,0,1.795,0);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, x=.21*Math.sin(a), z=.21*Math.cos(a);
      part(new T.ConeGeometry(.093,.18,5),gold,x,1.91,z);
      oval(fabric,x,2,z,.037,.037,.037);
    }
  } else if (hat === 'Cat') {
    for (const side of [-1,1]) {
      const ear = part(new T.ConeGeometry(.158,.36,4),fabric,side*.239,1.79,0);
      ear.rotation.z = -side*.32;
      const inset = part(new T.ConeGeometry(.081,.205,4),gold,side*.249,1.803,-.064);
      inset.rotation.z = ear.rotation.z;
      inset.scale.z = .55;
    }
  } else if (hat === 'Bloom') {
    const petals = new T.MeshStandardMaterial({color:0xffe2da});
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      oval(petals,.20+.1*Math.sin(a),1.745+.1*Math.cos(a),-.191,.059,.097,.05).rotation.z=-a;
    }
    oval(gold,.20,1.745,-.23,.078,.078,.055);
  } else {
    part(new T.TorusGeometry(.263, .018, 8, 32), gold, 0, 1.93, 0).rotation.x = Math.PI / 2;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const c = canvas.getContext('2d');
  c.font = 'bold 36px Arial';
  const w = Math.min(506, Math.ceil(c.measureText(name).width) + 60);
  c.fillStyle = '#081e2cee';
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect((512-w)/2, 8, w, 80, 40);
  c.fill();
  c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#fff5da';
  c.fillText(name, 256, 60, 446);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const tag = new T.Sprite(new T.SpriteMaterial({map, depthWrite:false}));
  tag.position.y = 2.27;
  body.add(tag);

  const target = new T.Vector3();
  let heading = 0, step = 0;
  return {
    body, target, look, tag,
    get heading() { return heading; },
    move(p, jump) {
      target.set(p.x, 0, p.z);
      heading = p.yaw;
      if (jump || body.position.distanceTo(target) > 4) {
        body.position.copy(target);
        body.rotation.y = heading;
      }
    },
    frame(camera, dt) {
      const range = Math.hypot(camera.position.x - body.position.x, camera.position.z - body.position.z);
      body.visible = range > .82;
      const size = Math.max(1.6, Math.min(4.5, range * .11));
      tag.scale.set(size, size * 96/512, 1);
      const distance = body.position.distanceTo(target);
      const delta = heading - body.rotation.y;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const fraction = 1 - Math.exp(-dt * 13);
      if (distance < .006 && Math.abs(turn) < .006 && feet[0].position.z === -.04) return false;
      if (distance < .006) body.position.copy(target);
      else body.position.lerp(target, fraction);
      body.rotation.y += Math.abs(turn) < .006 ? turn : turn * fraction;
      step += distance * fraction * 6;
      const stride = distance < .02 ? 0 : Math.sin(step) * .12;
      feet[0].position.z = -.04 + stride;
      feet[1].position.z = -.04 - stride;
      return true;
    },
    dispose() {
      body.removeFromParent();
      const assets = new Set([map]);
      body.traverse(obj => {
        if (obj.isMesh) assets.add(obj.geometry);
        if (obj.material) assets.add(obj.material);
      });
      assets.forEach(asset => asset.dispose());
    }
  };
}
