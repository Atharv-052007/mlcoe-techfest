// Called by node tools/avenue.cjs. Keep geometry tests off the scroll path.
const fs = require("node:fs");
module.exports = function bakeSakura(THREE, streetFrame, city) {
  let seed = 27;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const frame = new THREE.Matrix4();
  const part = new THREE.Object3D();
  const up = new THREE.Vector3(0,1,0);
  const wood = [], crowns = [], blossoms = [];
  const probe = new THREE.Vector3();
  const obstacles = city.map(([elements]) => {
    const matrix = new THREE.Matrix4().fromArray(elements);
    const size = new THREE.Vector3().setFromMatrixScale(matrix);
    return { inverse: matrix.invert(), size };
  });
  function place(rows, color) {
    part.updateMatrix();
    if (rows === blossoms && obstacles.some(({inverse, size}) => {
      probe.copy(part.position).applyMatrix4(inverse);
      return Math.max((Math.abs(probe.x)-.5)*size.x, (Math.abs(probe.y)-.5)*size.y,
        (Math.abs(probe.z)-.5)*size.z) < part.scale.x * 1.02;
    })) return;
    rows.push([...part.matrix.elements, color]);
  }
  const forward = new THREE.Vector3(0,0,1);
  const local = new THREE.Vector3();
  const candidate = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const spread = new THREE.Vector3();
  function limb(a, b, radius) {
    const dir = b.clone().sub(a);
    part.position.lerpVectors(a,b,.5);
    part.scale.set(radius,dir.length(),radius);
    part.quaternion.setFromUnitVectors(up,dir.normalize());
    place(wood,0x512339);
  }
  for (const distance of [4,10,18,25,32,52,59,66,75,84,94,104,116]) {
    streetFrame(distance,frame);
    const side = distance % 2 ? 1 : -1;
    const base = new THREE.Vector3(side*4.04,.14,0).applyMatrix4(frame);
    const fork = new THREE.Vector3(side*3.64,2.46,0).applyMatrix4(frame);
    const elbow = base.clone().lerp(fork,.52);
    elbow.z += .19;
    limb(base,elbow,.21);
    limb(elbow,fork,.155);
    for(let k=0;k<4;k++) {
      const foot = base.clone().add(new THREE.Vector3(.4*Math.cos(k*1.57),0,.4*Math.sin(k*1.57)));
      limb(foot,base.clone().lerp(elbow,.31),.085);
    }
    const canopy = [];
    for(let j=0;j<5;j++) {
      const tip = new THREE.Vector3(side*(2.45+random()*1.35),3.6+random()*1.6,j*.77-1.54).applyMatrix4(frame);
      const joint = fork.clone().lerp(tip,.53);
      joint.y -= .21;
      limb(fork,joint,.104);
      limb(joint,tip,.072);
      for(const edge of [-1,1]) {
        const twig = tip.clone().add(new THREE.Vector3(.38*edge,.12,-.36*edge));
        limb(joint,twig,.037);
      }
      for(let k=0;k<10;k++) {
        part.position.copy(tip);
        part.position.x += random()*1.45-.725;
        part.position.z += random()*1.45-.725;
        const layer = random();
        part.position.y += layer*.94;
        part.rotation.set(random()*.45,random()*6,random()*.4);
        part.scale.set(.48+random()*.54,.3+random()*.42,.58+random()*.45);
        place(crowns,[0x953865,0xd56192,0xf598b5,0xffc5d9][Math.floor(layer*4)]);
        const transform = part.matrix.clone();
        canopy.push({ transform, inverse: transform.clone().invert(), normals: new THREE.Matrix3().getNormalMatrix(transform) });
      }
    }
    // Test the entire flower against neighbouring ellipsoids. Using the inverse
    // transpose gives a true tangent plane even for flattened, rotated crowns.
    const placed = [];
    for(let attempt=0;attempt<5200 && placed.length<300;attempt++) {
      const crown = canopy[attempt % canopy.length];
      const longitude = random()*Math.PI*2, y = random()*2-1;
      const r = Math.sqrt(1-y*y);
      local.set(r*Math.cos(longitude),y,r*Math.sin(longitude));
      normal.copy(local).applyMatrix3(crown.normals).normalize();
      candidate.copy(local).applyMatrix4(crown.transform).addScaledVector(normal,.008);
      const size = .078 + random()*.066;
      if (canopy.some(other => {
        if (other === crown) return false;
        local.copy(candidate).applyMatrix4(other.inverse);
        if (local.lengthSq() > 2.5) return false;
        // Distance to a supporting plane, in world units.
        const length = local.length();
        if (length <= 1) return true;
        spread.copy(local).normalize().applyMatrix3(other.normals);
        return length-1 < size*1.02*spread.length();
      })) continue;
      if(placed.some(p=>candidate.distanceToSquared(p.centre)<(p.size+size)**2)) continue;
      placed.push({centre:candidate.clone(),size});
      part.position.copy(candidate);
      part.quaternion.setFromUnitVectors(forward,normal);
      part.rotateZ(random()*Math.PI*2);
      part.scale.setScalar(size);
      place(blossoms,normal.y<-.25 ? 0xff99b9 : random()<.5 ? 0xffc4da : 0xffe6ec);
    }
  }

  // Three counts followed by 16 matrix entries and an RGB integer per instance.
  const groups = [wood, crowns, blossoms];
  const values = new Float32Array([...groups.map(g => g.length), ...groups.flat(2)]);
  fs.writeFileSync("public/sakura.bin", Buffer.from(values.buffer));
};
