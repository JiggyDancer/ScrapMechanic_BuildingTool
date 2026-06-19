// Data Library
const MAT_LIBRARY = {
   "Standard Blocks": [
      { name: "Metal 1", uuid: "06049a11-0a64-4a47-bc85-50e50fc30a41", color: "#aaaaaa", size: [1,1,1] },
      { name: "Wood 1", uuid: "a6c6ce99-ec3a-4dd3-a003-883307775ba0", color: "#df7f00", size: [1,1,1] },
      { name: "Concrete 1", uuid: "6c459ed8-028a-4089-bc8d-ee3d517db36d", color: "#7f8c8d", size: [1,1,1] }
   ],
   "Pipes & Plumbing": [
      { name: "Pipe Short", uuid: "1a8fb1d6-8480-4ecb-99f2-08bc3eef2509", color: "#5a5a5a", size: [1, 1, 1], type: "pipe_straight" },
      { name: "Pipe Long", uuid: "467554f6-7b24-4db2-be74-fbbd68800067", color: "#5a5a5a", size: [1, 3, 1], type: "pipe_straight" },
      { name: "Pipe Bend", uuid: "f6526e82-e3d1-4171-aa3b-824f2b5a1cfd", color: "#5a5a5a", size: [1, 1, 1], type: "pipe_corner" },
      { name: "Pipe T-Junction", uuid: "c41ce2b9-6202-4fc4-8d48-316886e3f364", color: "#5a5a5a", size: [1, 1, 1], type: "pipe_t" },
      { name: "Pipe Cross", uuid: "44719ba1-19d2-430c-ab57-3f309a4d8d1e", color: "#5a5a5a", size: [1, 1, 1], type: "pipe_cross" }
   ],
   "Interactive & Mechanical": [
      { name: "Bearing", uuid: "df953d8c-4578-43aa-ae5e-43b2222ff4ed", color: "#4f4f4f", size: [1, 1, 1], type: "bearing" },
      { name: "Small Wheel", uuid: "0e2f5b40-27c9-4ba6-86c5-23c2a0d922bc", color: "#222222", size: [3, 1, 3], type: "wheel" }, 
      { name: "Large Wheel", uuid: "1c69c6ba-b83c-4cb0-a8d8-212d26f6ebaa", color: "#222222", size: [5, 2, 5], type: "wheel" }, 
      { name: "Offroad Suspension", uuid: "f1c243bc-4b07-4e2b-bbd7-133a8b44ed0e", color: "#d62828", size: [1, 3, 1], type: "piston" },
      { name: "Sport Suspension", uuid: "3edb2dfd-2dbb-4f7f-85f2-9bcfe0cd17e7", color: "#e63946", size: [1, 2, 1], type: "piston" },
      { name: "Piston", uuid: "c8d10b75-188b-491c-bfa8-b21a87756e07", color: "#00b4d8", size: [1, 2, 1], type: "piston" },
      { name: "Driver Seat", uuid: "eeb2bd4a-950c-45d4-897b-9ba752db2b70", color: "#29332e", size: [3, 4, 3], type: "seat" },
      { name: "Gas Engine", uuid: "44a0e363-22dc-47cc-9878-ebf16dc19dc2", color: "#ff9f1c", size: [3, 3, 3], type: "engine" },
      { name: "Controller", uuid: "5c345339-ff74-4b53-b09e-71c1bd3de795", color: "#1c6da6", size: [1, 2, 1], type: "controller" },
      { name: "Logic Gate", uuid: "9f0f56e8-2c31-4d83-996c-d00a9b296c3f", color: "#fb8500", size: [1, 1, 1], type: "flat" },
      { name: "Switch", uuid: "1e8d93f6-49f2-49da-a2f0-15cc9bf8226e", color: "#ffd166", size: [1, 1, 1], type: "flat" }
   ]
};

let activeMaterial = MAT_LIBRARY["Standard Blocks"][0];
let editMode = "place"; 
let blockIdCounter = 0; 
const blockMap = new Map(); 
let manualQuat = new THREE.Quaternion();

// Generates high-fidelity visual representations of in-game parts
function createPartMesh(mat, isGhost = false) {
   const group = new THREE.Group();
   const sz = mat.size || [1,1,1];
   const localPivotY = (sz[1] / 2) - 0.5; 

   // Hitbox Setup
   let hitboxGeo, hitboxOffset;
   if (mat.type === "bearing") {
      hitboxGeo = new THREE.BoxGeometry(sz[0], 0.2, sz[2]);
      hitboxOffset = -0.4; 
   } else {
      hitboxGeo = new THREE.BoxGeometry(sz[0], sz[1], sz[2]);
      hitboxOffset = localPivotY;
   }

   const hitbox = new THREE.Mesh(hitboxGeo, new THREE.MeshBasicMaterial({ visible: false }));
   hitbox.position.y = hitboxOffset; 
   hitbox.userData = { isHitbox: true, type: mat.type };
   group.add(hitbox);

   const matColor = parseInt(mat.color.replace("#", "0x"));
   const primaryMat = isGhost ? 
      new THREE.MeshBasicMaterial({ color: matColor, transparent: true, opacity: 0.6 }) : 
      new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.7, metalness: 0.2 });
   
   const metalMat = isGhost ? 
      new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.6 }) : 
      new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.4, metalness: 0.8 });

   if (mat.type === "bearing") {
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.15, 16), metalMat);
      outer.position.y = -0.425; 
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16), primaryMat);
      inner.position.y = -0.4; 
      group.add(outer); group.add(inner);
   } 
   else if (mat.type && mat.type.startsWith("pipe")) {
      const radius = 0.25; 
      const pipeGroup = new THREE.Group();

      if (mat.type === "pipe_straight") {
         const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, sz[1], 16), primaryMat);
         pipeGroup.add(mesh);
      }
      else if (mat.type === "pipe_corner") {
         // Create a 90 degree bend
         const b1 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.5, 16), primaryMat);
         b1.position.y = -0.25;
         const b2 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.5, 16), primaryMat);
         b2.rotation.z = Math.PI / 2;
         b2.position.x = 0.25;
         b2.position.y = -0.5;
         const joint = new THREE.Mesh(new THREE.SphereGeometry(radius + 0.02, 16, 16), primaryMat);
         joint.position.y = -0.5;
         pipeGroup.add(b1); pipeGroup.add(b2); pipeGroup.add(joint);
      }
      else if (mat.type === "pipe_t") {
         // Long cross-bar + stem
         const b1 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 16), primaryMat);
         b1.rotation.z = Math.PI / 2;
         const b2 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.5, 16), primaryMat);
         b2.position.y = -0.25;
         const joint = new THREE.Mesh(new THREE.SphereGeometry(radius + 0.02, 16, 16), primaryMat);
         pipeGroup.add(b1); pipeGroup.add(b2); pipeGroup.add(joint);
      }
      else if (mat.type === "pipe_cross") {
         // Two intersecting cylinders
         const b1 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 16), primaryMat);
         const b2 = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 16), primaryMat);
         b2.rotation.z = Math.PI / 2;
         const joint = new THREE.Mesh(new THREE.SphereGeometry(radius + 0.02, 16, 16), primaryMat);
         pipeGroup.add(b1); pipeGroup.add(b2); pipeGroup.add(joint);
      }
      
      pipeGroup.position.y = localPivotY;
      group.add(pipeGroup);
   }
   else if (mat.type === "wheel") {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(sz[0]/2, sz[0]/2, sz[1] - 0.1, 24), primaryMat);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(sz[0]/3, sz[0]/3, sz[1], 16), metalMat);
      tire.position.y = localPivotY; rim.position.y = localPivotY;
      group.add(tire); group.add(rim);
   } 
   else if (mat.type === "seat") {
      const cushionMat = isGhost ? primaryMat : new THREE.MeshStandardMaterial({ color: 0x1d6635, roughness: 0.9 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(sz[0]-0.2, sz[1]*0.2, sz[2]-0.2), cushionMat);
      base.position.y = -0.5 + (sz[1]*0.1); 
      const back = new THREE.Mesh(new THREE.BoxGeometry(sz[0]-0.2, sz[1]*0.7, sz[2]*0.2), cushionMat);
      back.position.set(0, -0.5 + (sz[1]*0.55), -(sz[2]/2) + (sz[2]*0.2));
      const frame = new THREE.Mesh(new THREE.BoxGeometry(sz[0], sz[1]*0.1, sz[2]), primaryMat);
      frame.position.y = -0.5 + 0.05;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, sz[1]*0.5, 8), metalMat);
      column.position.set(0, -0.5 + (sz[1]*0.3), (sz[2]/2) - 0.4);
      column.rotation.x = -Math.PI / 8;
      group.add(base); group.add(back); group.add(frame); group.add(column);
   }
   else if (mat.type === "engine") {
      const base = new THREE.Mesh(new THREE.BoxGeometry(sz[0]-0.2, sz[1]*0.6, sz[2]-0.2), primaryMat);
      base.position.y = -0.5 + (sz[1]*0.3);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(sz[0]/2.2, sz[0]/2.2, sz[1]*0.4, 16), metalMat);
      top.position.y = -0.5 + (sz[1]*0.8);
      group.add(base); group.add(top);
   }
   else if (mat.type === "controller") {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, sz[1]-0.1, 0.9), primaryMat);
      base.position.y = localPivotY; 
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, sz[1], 16), metalMat);
      dial.position.y = localPivotY; 
      group.add(base); group.add(dial);
   }
   else if (mat.type === "piston") {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, sz[1]*0.5, 12), primaryMat);
      base.position.y = -0.5 + (sz[1]*0.25);
      const rodMat = isGhost ? new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.6 }) : new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.3, metalness: 0.8 });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, sz[1]*0.5, 12), rodMat);
      rod.position.y = -0.5 + (sz[1]*0.75);
      group.add(base); group.add(rod);
   }
   else if (mat.type === "flat") {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sz[0]-0.1, 0.2, sz[2]-0.1), primaryMat);
      mesh.position.y = -0.4;
      group.add(mesh);
   }
   else {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sz[0]-0.04, sz[1]-0.04, sz[2]-0.04), primaryMat);
      mesh.position.y = localPivotY;
      group.add(mesh);
   }
   return group;
}

const matContainer = document.getElementById("materialContainer");
const allButtons = [];

function updateGhostMeshShape() {
   if (ghostMesh) scene.remove(ghostMesh);
   ghostMesh = createPartMesh(activeMaterial, true);
   if(editMode === "place") scene.add(ghostMesh);

   if (highlightMesh) scene.remove(highlightMesh);
   const sz = activeMaterial.size || [1, 1, 1];
   
   let highGeo;
   if (activeMaterial.type === "bearing") {
      highGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.2, 16);
      highGeo.translate(0, -0.4, 0); 
   } else {
      highGeo = new THREE.BoxGeometry(sz[0], sz[1], sz[2]);
      highGeo.translate(0, (sz[1] / 2) - 0.5, 0); 
   }
   
   const edges = new THREE.EdgesGeometry(highGeo);
   highlightMesh = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 }));
   highlightMesh.visible = false;
   scene.add(highlightMesh);
}

Object.keys(MAT_LIBRARY).forEach(category => {
   const groupDiv = document.createElement("div");
   groupDiv.innerHTML = `<h3 class="text-[10px] text-slate-500 font-bold mb-1 ml-1">${category}</h3>`;
   
   MAT_LIBRARY[category].forEach(mat => {
      const btn = document.createElement("button");
      btn.className = `w-full flex items-center justify-between px-3 py-1.5 rounded text-xs text-left border transition bg-slate-900/50 border-transparent hover:bg-slate-700/50`;
      btn.innerHTML = `<div class="flex items-center gap-3"><span class="w-3.5 h-3.5 rounded-sm shadow-inner" style="background-color: ${mat.color}"></span> <span>${mat.name}</span></div> <span class="text-[9px] text-slate-500">${mat.size[0]}x${mat.size[1]}x${mat.size[2]}</span>`;
      
      if(mat.uuid === activeMaterial.uuid) btn.classList.add("border-emerald-500", "bg-slate-700", "font-semibold");

      btn.onclick = () => {
         allButtons.forEach(b => b.classList.remove("border-emerald-500", "bg-slate-700", "font-semibold"));
         btn.classList.add("border-emerald-500", "bg-slate-700", "font-semibold");
         activeMaterial = mat;
         manualQuat.identity(); 
         updateGhostMeshShape();
         updateRaycast();
      };
      allButtons.push(btn); groupDiv.appendChild(btn);
   });
   matContainer.appendChild(groupDiv);
});

const pModeBtn = document.getElementById("modePlace");
const dModeBtn = document.getElementById("modeDelete");

pModeBtn.onclick = () => {
   editMode = "place";
   pModeBtn.className = "py-2 text-sm font-medium rounded transition bg-emerald-500 text-slate-950 font-bold";
   dModeBtn.className = "py-2 text-sm font-medium rounded text-slate-400 hover:text-slate-200 transition";
   if(ghostMesh) scene.add(ghostMesh);
   updateRaycast();
};
dModeBtn.onclick = () => {
   editMode = "delete";
   dModeBtn.className = "py-2 text-sm font-medium rounded transition bg-rose-600 text-slate-100 font-bold";
   pModeBtn.className = "py-2 text-sm font-medium rounded text-slate-400 hover:text-slate-200 transition";
   if(ghostMesh) scene.remove(ghostMesh);
   updateRaycast();
};

let scene, camera, renderer, controls, gridHelper, planeMesh, ghostMesh, highlightMesh;
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const hitboxes = []; 
const container = document.getElementById("canvasContainer");
let nextBodyId = 1; 

function initEngine() {
   scene = new THREE.Scene();
   scene.background = new THREE.Color(0x0f172a);

   camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
   camera.position.set(20, 20, 25);

   renderer = new THREE.WebGLRenderer({ antialias: true });
   renderer.setSize(container.clientWidth, container.clientHeight);
   renderer.setPixelRatio(window.devicePixelRatio);
   container.appendChild(renderer.domElement);

   if (typeof THREE.OrbitControls === 'function') { controls = new THREE.OrbitControls(camera, renderer.domElement); } 
   else if (typeof OrbitControls === 'function') { controls = new OrbitControls(camera, renderer.domElement); }
   controls.target.set(0, 0, 0);
   controls.enableDamping = true;
   controls.dampingFactor = 0.05;
   controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE };

   const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
   scene.add(ambientLight);
   const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
   dirLight.position.set(20, 40, 20);
   scene.add(dirLight);

   gridHelper = new THREE.GridHelper(50, 50, 0x10b981, 0x475569);
   gridHelper.position.y = 0; 
   scene.add(gridHelper);

   planeMesh = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshBasicMaterial({ visible: false }));
   planeMesh.rotateX(-Math.PI / 2); planeMesh.position.y = 0;
   scene.add(planeMesh);
   hitboxes.push(planeMesh);

   updateGhostMeshShape(); 

   window.addEventListener('resize', () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
   });
   animate();
}

window.addEventListener('keydown', (e) => {
   if (editMode !== "place") return;
   const step = Math.PI / 2;
   let rotated = false;
   if(e.key === 'r' || e.key === 'R') { manualQuat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), step)); rotated = true; } 
   else if(e.key === 't' || e.key === 'T') { manualQuat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), step)); rotated = true; } 
   else if(e.key === 'y' || e.key === 'Y') { manualQuat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), step)); rotated = true; }
   if (rotated) updateRaycast();
});

function getGridCell(intersect) {
   let worldNormal = new THREE.Vector3(0, 1, 0);
   if (intersect.object !== planeMesh) {
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(intersect.object.matrixWorld);
      worldNormal = intersect.face.normal.clone().applyMatrix3(normalMatrix).normalize();
      if (Math.abs(worldNormal.x) > 0.5) worldNormal.set(Math.sign(worldNormal.x), 0, 0);
      else if (Math.abs(worldNormal.y) > 0.5) worldNormal.set(0, Math.sign(worldNormal.y), 0);
      else worldNormal.set(0, 0, Math.sign(worldNormal.z));
   }

   const insidePt = intersect.point.clone().sub(worldNormal.clone().multiplyScalar(0.1));
   const hitX = Math.floor(insidePt.x);
   const hitY = Math.floor(insidePt.y);
   const hitZ = Math.floor(insidePt.z);

   let targetX = hitX + worldNormal.x;
   let targetY = hitY + worldNormal.y;
   let targetZ = hitZ + worldNormal.z;
   let isBearingTarget = false;

   if (intersect.object !== planeMesh) {
      const hitData = blockMap.get(intersect.object.userData.key);
      if (hitData && hitData.type === "bearing") {
         targetX = hitX; targetY = hitY; targetZ = hitZ;
         isBearingTarget = true;
      }
   } else {
      targetX = hitX; targetY = 0; targetZ = hitZ; 
   }
   return { gx: targetX, gy: targetY, gz: targetZ, worldNormal, isBearingTarget, targetKey: intersect.object.userData.key };
}

function updateRaycast() {
   if (!planeMesh || !highlightMesh) return;
   raycaster.setFromCamera(mouse, camera);
   const intersects = raycaster.intersectObjects(hitboxes, false);

   if (intersects.length > 0) {
      const intersect = intersects[0];
      const { gx, gy, gz, worldNormal, isBearingTarget } = getGridCell(intersect);
      
      const cellCenter = new THREE.Vector3(gx + 0.5, gy + 0.5, gz + 0.5);

      highlightMesh.visible = true;
      const surfaceQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), worldNormal);
      const finalQuat = surfaceQuat.clone().multiply(manualQuat);

      highlightMesh.position.copy(cellCenter);
      highlightMesh.quaternion.copy(finalQuat);

      if (isBearingTarget) highlightMesh.material.color.setHex(0x10b981);
      else highlightMesh.material.color.setHex(0xf59e0b);

      if (editMode === "place" && ghostMesh) {
         ghostMesh.position.copy(cellCenter);
         ghostMesh.quaternion.copy(finalQuat);
      }
   } else {
      highlightMesh.visible = false;
      if(ghostMesh) ghostMesh.visible = false;
   }
}

container.addEventListener('mousemove', (e) => {
   if (ghostMesh && editMode === "place") ghostMesh.visible = true;
   const rect = renderer.domElement.getBoundingClientRect();
   mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
   mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
   updateRaycast();
});

container.addEventListener('pointerdown', (e) => {
   if (e.button !== 0) return; 
   container.focus(); 
   
   raycaster.setFromCamera(mouse, camera);
   const intersects = raycaster.intersectObjects(hitboxes, false);

   if (intersects.length > 0) {
      const intersect = intersects[0];
      
      if (editMode === "place") {
         const { gx, gy, gz, targetKey } = getGridCell(intersect);
         const key = `block_${blockIdCounter++}`; 
         const isJoint = (activeMaterial.type === "bearing" || activeMaterial.type === "piston");
         
         let assignedBodyId = null;
         let childA_key = null;

         if (intersect.object !== planeMesh) {
            const targetData = blockMap.get(targetKey);
            if (isJoint) {
               childA_key = targetKey; 
            } else {
               if (targetData.isJoint) {
                  assignedBodyId = nextBodyId++; 
                  targetData.childB_key = key;   
               } else {
                  assignedBodyId = targetData.bodyId; 
               }
            }
         } else {
            if (!isJoint) assignedBodyId = nextBodyId++; 
         }

         const newBlock = createPartMesh(activeMaterial, false);
         newBlock.position.copy(ghostMesh.position);
         newBlock.quaternion.copy(ghostMesh.quaternion); 
         
         scene.add(newBlock);
         const newHitbox = newBlock.children[0];
         newHitbox.userData.key = key;
         hitboxes.push(newHitbox); 
         
         blockMap.set(key, {
            mesh: newBlock, uuid: activeMaterial.uuid, color: activeMaterial.color.replace("#", ""), 
            type: activeMaterial.type, gx: gx, gy: gy, gz: gz, quat: newBlock.quaternion.clone(),
            isJoint: isJoint, bodyId: assignedBodyId, childA_key: childA_key, childB_key: null
         });
         updateRaycast();
      } 
      else if (editMode === "delete" && intersect.object !== planeMesh) {
         const targetKey = intersect.object.userData.key;
         if (blockMap.has(targetKey)) {
            const bData = blockMap.get(targetKey);
            scene.remove(bData.mesh);
            hitboxes.splice(hitboxes.indexOf(intersect.object), 1);
            blockMap.delete(targetKey);
         }
         updateRaycast();
      }
   }
});

document.getElementById("clearBtn").onclick = () => {
   if (confirm("Clear all objects?")) {
      blockMap.forEach(val => scene.remove(val.mesh));
      blockMap.clear();
      hitboxes.length = 0; hitboxes.push(planeMesh); 
      updateRaycast();
   }
};

function getSMRotation(quat) {
   const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(quat).round();
   const zAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).round();
   function toSMAxis(v) {
      if (v.x === 1) return 1; if (v.x === -1) return -1;
      if (v.y === 1) return 3; if (v.y === -1) return -3;
      if (v.z === 1) return 2; if (v.z === -1) return -2;
      return 1;
   }
   return { xaxis: toSMAxis(xAxis), zaxis: toSMAxis(zAxis) };
}

// Version 3 JSON Parser with Local Body Matrix Translation
function generateBlueprintJSON() {
   const bodiesMap = new Map(); 
   const jointsArray = [];
   let globalIndex = 0;

   blockMap.forEach((b, key) => {
      b.key = key; 
      if (b.isJoint) {
         jointsArray.push(b);
      } else {
         if (b.bodyId === null) b.bodyId = nextBodyId++; 
         if (!bodiesMap.has(b.bodyId)) bodiesMap.set(b.bodyId, []);
         bodiesMap.get(b.bodyId).push(b);
      }
   });

   // Extract bounds min to calculate local coordinate zero-points
   const bodyOffsets = new Map();
   bodiesMap.forEach((blocksInBody, bodyId) => {
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      blocksInBody.forEach(b => {
         const bbox = new THREE.Box3().setFromObject(b.mesh.children[0]); 
         minX = Math.min(minX, Math.round(bbox.min.x));
         minY = Math.min(minY, Math.round(bbox.min.y));
         minZ = Math.min(minZ, Math.round(bbox.min.z));
      });
      bodyOffsets.set(bodyId, { x: minX, y: minZ, z: minY }); 
   });

   const bodiesJSON = [];
   bodiesMap.forEach((blocksInBody, bodyId) => {
      const childs = [];
      const offset = bodyOffsets.get(bodyId);
      
      blocksInBody.forEach(b => {
         b.global_index = globalIndex++; 
         const rot = getSMRotation(b.quat);
         const bbox = new THREE.Box3().setFromObject(b.mesh.children[0]); 
         
         // Reapply coordinate tracking mapped locally per body
         childs.push({
            "color": b.color,
            "pos": { 
               "x": Math.round(bbox.min.x) - offset.x, 
               "y": Math.round(bbox.min.z) - offset.y, 
               "z": Math.round(bbox.min.y) - offset.z 
            }, 
            "shapeId": b.uuid,
            "xaxis": rot.xaxis, "zaxis": rot.zaxis
         });
      });
      bodiesJSON.push({ "childs": childs });
   });

   const jointsJSON = [];
   jointsArray.forEach(j => {
      const rot = getSMRotation(j.quat);
      const bbox = new THREE.Box3().setFromObject(j.mesh.children[0]); 
      const globalPos = { "x": Math.round(bbox.min.x), "y": Math.round(bbox.min.z), "z": Math.round(bbox.min.y) };

      let jointObj = {
         "color": j.color,
         "shapeId": j.uuid,
         "xaxisA": rot.xaxis, "zaxisA": rot.zaxis,
         "xaxisB": rot.xaxis, "zaxisB": rot.zaxis
      };

      if (j.childA_key && blockMap.has(j.childA_key)) {
         const a = blockMap.get(j.childA_key);
         if (!a.isJoint) {
            jointObj.childA = a.global_index;
            const offsetA = bodyOffsets.get(a.bodyId);
            jointObj.posA = { x: globalPos.x - offsetA.x, y: globalPos.y - offsetA.y, z: globalPos.z - offsetA.z };
         }
      }
      if (j.childB_key && blockMap.has(j.childB_key)) {
         const b = blockMap.get(j.childB_key);
         if (!b.isJoint) {
            jointObj.childB = b.global_index;
            const offsetB = bodyOffsets.get(b.bodyId);
            jointObj.posB = { x: globalPos.x - offsetB.x, y: globalPos.y - offsetB.y, z: globalPos.z - offsetB.z };
         }
      }
      
      if (!jointObj.posA) jointObj.posA = { x: 0, y: 0, z: 0 };
      jointsJSON.push(jointObj);
   });

   const output = { "bodies": bodiesJSON, "version": 3 };
   if (jointsJSON.length > 0) output.joints = jointsJSON;
   return JSON.stringify(output, null, 3);
}

const modal = document.getElementById("exportModal");
const textOut = document.getElementById("jsonOutput");

document.getElementById("exportBtn").onclick = () => { textOut.value = generateBlueprintJSON(); modal.classList.remove("hidden"); };
document.getElementById("closeModal").onclick = () => modal.classList.add("hidden");
document.getElementById("copyBtn").onclick = () => { textOut.select(); navigator.clipboard.writeText(textOut.value); alert("Copied to clipboard!"); };
document.getElementById("downloadBtn").onclick = () => {
   const blob = new Blob([textOut.value], { type: "application/json" });
   const url = URL.createObjectURL(blob);
   const a = document.createElement("a");
   a.href = url; a.download = "blueprint.json"; a.click(); URL.revokeObjectURL(url);
};

function animate() {
   requestAnimationFrame(animate);
   if (controls) controls.update();
   if (renderer && scene && camera) renderer.render(scene, camera);
}

window.addEventListener('DOMContentLoaded', () => { setTimeout(initEngine, 100); });