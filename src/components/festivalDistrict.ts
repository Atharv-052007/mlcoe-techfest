import { textureCanvas } from "./textureCanvas";
import { mountainRange } from "./mountainRange";
import { sakuraFlowerGeometry } from "./sakuraFlower";
import * as THREE from "three";
import { streetFrame } from "./streetRoute";
import type { streetLighting } from "./streetLighting";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticDrawRanges } from "./staticDrawRanges";

// These opaque instances are baked in street order. Cull neighbouring groups
// together and keep one draw call per material. Never compact from a previous
// frame's output: scrolling backwards must restore the original transforms.
export function staticStreetGroups(mesh: THREE.InstancedMesh, groupSize: number, range: number, batchSize = groupSize) {
  const matrices = mesh.instanceMatrix.array.slice();
  const colors = mesh.instanceColor?.array.slice();
  const matrix = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const groups: { start: number; end: number; bounds: THREE.Sphere; distanceBounds: THREE.Sphere; visible: boolean }[] = [];
  mesh.computeBoundingSphere();
  const attributes = [mesh.instanceMatrix, mesh.instanceColor].filter(a => a !== null);
  for (const attribute of attributes) attribute.setUsage(THREE.DynamicDrawUsage);
  for (let start = 0; start < mesh.count; start += groupSize) {
    const end = Math.min(mesh.count, start + groupSize);
    // Smaller batches fit a portrait camera more closely. Preserve the original
    // distance cutoff for the whole group so distant details never pop early.
    const distanceBounds = new THREE.Sphere();
    for (let from = start; from < end; from += batchSize) {
      const to = Math.min(from + batchSize, end);
      const bounds = batchSize === groupSize ? distanceBounds : new THREE.Sphere();
      for (let i = from; i < to; i++) {
        mesh.getMatrixAt(i, matrix);
        sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(matrix);
        distanceBounds.union(sphere);
        if (bounds !== distanceBounds) bounds.union(sphere);
      }
      groups.push({ start: from, end: to, bounds, distanceBounds, visible: true });
    }
  }
  const distanceSphere = new THREE.Sphere();
  return (frustum: THREE.Frustum, eye: THREE.Vector3, includeAll = false) => {
    // Hidden summit detail needs no compaction until it reappears.
    if (!mesh.visible && !includeAll) return;
    let firstChange = Infinity;
    let count = 0;
    for (const group of groups) {
      distanceSphere.copy(group.distanceBounds).applyMatrix4(mesh.matrixWorld);
      const visible = includeAll || (distanceSphere.center.distanceToSquared(eye) <= (range + distanceSphere.radius) ** 2
        && frustum.intersectsSphere(group.bounds === group.distanceBounds
          ? distanceSphere : sphere.copy(group.bounds).applyMatrix4(mesh.matrixWorld)));
      if (visible !== group.visible && firstChange === Infinity) firstChange = count;
      group.visible = visible;
      if (!visible) continue;
      const {start,end} = group;
      if (count >= firstChange) {
        mesh.instanceMatrix.array.set(matrices.subarray(start * 16, end * 16), count * 16);
        if (colors) mesh.instanceColor!.array.set(colors.subarray(start * 3, end * 3), count * 3);
      }
      count += end - start;
    }
    mesh.count = count;
    // The visible prefix is already on the GPU. Dropping only trailing
    // instances changes the draw count without requiring a buffer upload.
    if (firstChange >= count) return;
    for (const attribute of attributes) {
      attribute.addUpdateRange(firstChange * attribute.itemSize, (count-firstChange) * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  };
}

export function festivalDistrict(scene: THREE.Scene, panels: THREE.MeshBasicMaterial[], lighting: ReturnType<typeof streetLighting>, mobile: boolean) {
  const district = new THREE.Group();
  scene.add(district);
  // A fixed seed keeps the neighbourhood identical on return visits.
  let seed = 27;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const frame = new THREE.Matrix4();
  const part = new THREE.Object3D();
  const tint = new THREE.Color();
  function batch(geometry: THREE.BufferGeometry, capacity: number, lit = false) {
    const mesh = new THREE.InstancedMesh(geometry, lit ? new THREE.MeshLambertMaterial() : new THREE.MeshBasicMaterial(), capacity);
    mesh.count = 0;
    district.add(mesh);
    return mesh;
  }
  function place(mesh: THREE.InstancedMesh, color: number) {
    part.updateMatrix();
    mesh.setMatrixAt(mesh.count, part.matrix);
    mesh.setColorAt(mesh.count++, tint.setHex(color));
  }

  const wood = batch(new THREE.CylinderGeometry(.65,1,1,7), 480, true);
  const canopy = new THREE.IcosahedronGeometry(1,2);
  // The untextured canopy has no UV seams. Share identical positions and
  // smooth normals across faces instead of shading 540 vertices per crown.
  if (mobile) canopy.deleteAttribute("uv");
  const crowns = batch(mobile ? mergeVertices(canopy, 1e-7) : canopy, 720, true);
  wood.castShadow = crowns.castShadow = true;
  lighting.shade(wood);
  // Keep a little translucent pink in the canopy on the shaded side.
  crowns.material.color.setRGB(1.14, 1.13, 1.24);
  if (crowns.material instanceof THREE.MeshLambertMaterial) crowns.material.emissive.setHex(0x672040);
  lighting.shade(crowns);
  // A notched five-petal silhouette with an apricot centre, shared by all trees.
  const blossoms = batch(sakuraFlowerGeometry(), 3900);
  blossoms.material.vertexColors = true;
  blossoms.material.side = THREE.DoubleSide;
  // Baked in tools/sakura.cjs against the street and neighbouring crowns.
  const treeGroups: ReturnType<typeof staticStreetGroups>[] = [];
  const controller = new AbortController();
  async function readTrees(cache: RequestCache) {
    const response = await fetch("/sakura.bin", { signal: controller.signal, cache });
    if (!response.ok) throw new Error(response.statusText);
    const values = new Float32Array(await response.arrayBuffer());
    if (values.length < 3 || values.length !== 3 + 17 * (values[0]+values[1]+values[2])) {
      throw new Error("Incomplete sakura data");
    }
    return values;
  }
  const treesReady = readTrees("default").catch(() => {
    controller.signal.throwIfAborted();
    return readTrees("reload");
  }).then(values => {
    if (controller.signal.aborted) return;
    const trees = [wood, crowns, blossoms];
    const counts = values.subarray(0, trees.length);
    if (trees.some((mesh,i) => !Number.isInteger(counts[i]) || counts[i] < 0 || counts[i] > mesh.instanceMatrix.count)
      || values.length !== trees.length + 17 * counts.reduce((a,b) => a+b,0)) {
      throw new Error("Unexpected sakura geometry");
    }
    let offset = trees.length;
    trees.forEach((mesh,i) => {
      for (let j=0; j<counts[i]; j++, offset+=17) {
        mesh.setMatrixAt(j,frame.fromArray(values,offset));
        mesh.setColorAt(j,tint.setHex(values[offset+16]));
      }
      mesh.count = counts[i];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      // Keep the tree silhouette through the fog, but skip tiny distant flowers.
      treeGroups.push(staticStreetGroups(mesh, [26, 25, 64][i], i===2 ? 42 : 92, mobile ? [26, 5, 16][i] : undefined));
    });
    lighting.shadow.needsUpdate = true;
  }).catch(error => {
    if (!controller.signal.aborted) console.warn("Tree geometry unavailable", error);
  });

  const petalCount = 105;
  const petals = batch(new THREE.SphereGeometry(1,5,3), petalCount);
  const seeds = Array.from({length:petalCount},()=>[random(),random(),random()]);
  const petalFrames = seeds.map(() => new THREE.Matrix4());
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let petalDistance = NaN;
  for(let i=0;i<seeds.length;i++) place(petals,i%3 ? 0xffb5ce : 0xffe3e7);
  petals.frustumCulled = false;

  const ridges = [mountainRange(0), mountainRange(1)];
  district.add(...ridges);
  const cullRidges = mobile ? ridges.map(ridge => staticDrawRanges(ridge)) : [];
  // Distant apartment blocks use a shared window texture on all four sides.
  const facade = textureCanvas();
  facade.width = 128;
  facade.height = 512;
  const ctx = facade.getContext("2d")!;
  ctx.fillStyle = "#373552";
  ctx.fillRect(0,0,128,512);
  for(let floor=0;floor<16;floor++) {
    const y=floor*32;
    ctx.fillStyle="#22203e";
    ctx.fillRect(0,y,128,4);
    for(let bay=0;bay<5;bay++) {
      const x=bay*24+8;
      ctx.fillStyle=["#ffcb86","#ffdfad","#181932","#9397cb","#282641"][Math.floor(random()*5)];
      ctx.fillRect(x,y+9,15,15);
      ctx.fillStyle="#27273d";
      ctx.fillRect(x+7,y+9,1,15);
      ctx.fillRect(x-2,y+24,19,2);
    }
  }
  const facadeMap = new THREE.CanvasTexture(facade);
  facadeMap.colorSpace = THREE.SRGBColorSpace;
  const towers = batch(new THREE.BoxGeometry(),360);
  towers.material.map = facadeMap;
  const rooftop = batch(new THREE.BoxGeometry(),1500);
  part.rotation.set(0,0,0);
  for(let i=0;i<330;i++) {
    const x = (i%18)*9.7-76+random()*1.5, z = -Math.floor(i/18)*9.5+20+random()*2;
    if ((x>-27 && x<40 && z>-122) || Math.hypot(x-13,z+138)<35) continue;
    const h = 14+random()**2*28, w=4+random()*4;
    part.position.set(x,h/2,z);
    part.scale.set(w,h,5);
    place(towers,[0xb9bdfa,0xafa7db,0xffe5c9][i%3]);
    part.position.set(x,h,z);
    part.scale.set(w+.3,.48,5.35);
    place(rooftop,0x353455);
    part.position.set(x-.4,h+.96,z+.4);
    part.scale.set(w*.5,1.65,2.7);
    place(rooftop,0x20223a);
    if(i%3===0) {
      part.position.set(x,h+3,z);
      part.scale.set(.14,3,.14);
      place(rooftop,0x272135);
      part.position.y=h+4.6;
      part.scale.setScalar(.32);
      place(rooftop,0xff6264);
    }
  }

  // Diffuse pools of reflected colour taper away from the shopfronts.
  const glints = batch(new THREE.PlaneGeometry(), 64);
  const reflection = textureCanvas();
  reflection.width = reflection.height = 128;
  const pen = reflection.getContext("2d")!;
  const wash = pen.createRadialGradient(64,64,0,64,64,64);
  wash.addColorStop(0,"#ffffffff");
  wash.addColorStop(.45,"#ffffff70");
  wash.addColorStop(1,"#ffffff00");
  pen.fillStyle = wash;
  pen.fillRect(0,0,128,128);
  const reflectionMap = new THREE.CanvasTexture(reflection);
  glints.material.map = reflectionMap;
  glints.material.transparent = true;
  glints.material.depthWrite = false;
  glints.material.blending = THREE.AdditiveBlending;
  for(let row=0;row<17;row++) {
    if(row===6 || row===7) continue;
    for(const side of [-1,1]) {
      const neon = [0xff315e,0x4694ff,0xffac39,0xb649ff][(row*3+(side===1?2:0))%4];
      for(const sign of [false,true]) {
        streetFrame(row*7-1-(sign?2.9:0),frame);
        part.position.set(side*3.48,.045,0).applyMatrix4(frame);
        part.quaternion.setFromRotationMatrix(frame);
        part.rotateX(-Math.PI/2);
        part.scale.set(sign?6:4,sign?2.8:5,1);
        place(glints,sign ? neon : 0xff8133);
      }
    }
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(35.8,3.3),
    new THREE.MeshBasicMaterial({color:0x100824,transparent:true,opacity:.58,depthWrite:false}));
  const bridge = streetFrame(44.5,new THREE.Matrix4());
  shadow.quaternion.setFromRotationMatrix(bridge);
  shadow.rotateX(-Math.PI/2);
  shadow.renderOrder = 2;
  district.add(shadow);
  const daylight = [new THREE.Color(0xffc1ad),new THREE.Color(0xb786a2)];
  const moonlight = [new THREE.Color(0x958cca),new THREE.Color(0x53467e)];
  return {
    treesReady,
    cull(frustum: THREE.Frustum, eye: THREE.Vector3) {
      for (const cull of cullRidges) cull(frustum);
      // Off-camera canopies must also cast into the cached shadow map.
      treeGroups.forEach((cull, i) => cull(frustum, eye, i < 2 && lighting.shadow.needsUpdate));
    },
    update(t:number, distance:number, night:number, rise:number) {
      shadow.position.set((distance-34)*2.1,.06,5.6).applyMatrix4(bridge);
      shadow.material.opacity = .58 * THREE.MathUtils.smoothstep(distance, 20, 25)
        * (1 - THREE.MathUtils.smoothstep(distance, 41, 45));
      shadow.visible = shadow.material.opacity > 0;
      glints.material.opacity = .035 + night*.16;
      blossoms.material.color.setRGB(1-night*.18,1-night*.29,1-night*.1);
      panels.forEach((panel,i)=>{
        const lit = THREE.MathUtils.smoothstep(night,.07+i*.13,.32+i*.13);
        panel.color.setScalar(.83+lit*(.62+.15*Math.sin(t*4+i*2)));
      });
      ridges.forEach((r,i)=>r.material.color.lerpColors(daylight[i],moonlight[i],night));
      petals.visible = rise < .38;
      if(!petals.visible) return;
      if (distance !== petalDistance) {
        seeds.forEach((seed,i)=>streetFrame(distance+1+seed[2]*22,petalFrames[i]));
        petalDistance = distance;
      }
      seeds.forEach(([a,b,c],i)=>{
        part.position.set((a-.5)*8+Math.sin(t+b*20),6*(1-(b+t*.21)%1),0).applyMatrix4(petalFrames[i]);
        part.rotation.set(t*3+b*7,a*8,t*2+c*5);
        part.scale.set(.054,.012,.028);
        part.updateMatrix();
        petals.setMatrixAt(i,part.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      controller.abort();
      facadeMap.dispose();
      reflectionMap.dispose();
      scene.remove(district);
      for(const child of district.children) {
        if(child instanceof THREE.InstancedMesh) child.dispose();
        if(child instanceof THREE.Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      }
    }
  };
}
