// Strive Vision — the businessman, shared by the hero scene (js/hero.js)
// and the guided tour (js/guide.js). Low-poly, built from primitives: no model file to download.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makePerson() {
  const suit = new THREE.MeshStandardMaterial({ color: 0x1f2a5a, roughness: 0.55 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1a2350, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a07a, roughness: 0.6 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.8 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xf4f5fb, roughness: 0.6 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x23232b, roughness: 0.35, metalness: 0.2 });

  const limb = (len, r, mat) => {
    const geo = new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 2), 4, 10);
    geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const HIP = 0.7;

  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.085, HIP, 0);
    body.add(hip);
    hip.add(limb(0.36, 0.068, pants));
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);
    knee.add(limb(0.34, 0.058, pants));
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.24, 2, 0.03), shoe);
    foot.position.set(0, -0.34, 0.05);
    foot.castShadow = true;
    knee.add(foot);
    return { hip, knee };
  });

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.5, 0.22, 3, 0.08), suit);
  torso.position.y = HIP + 0.24;
  torso.castShadow = true;
  body.add(torso);
  const collar = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 3), shirt);
  collar.rotation.set(Math.PI, 0, 0);
  collar.position.set(0, HIP + 0.4, 0.105);
  body.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10), skin);
  neck.position.y = HIP + 0.52;
  body.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), skin);
  head.scale.set(1, 1.12, 1);
  head.position.y = HIP + 0.66;
  head.castShadow = true;
  body.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairCap.position.y = HIP + 0.68;
  hairCap.rotation.x = -0.25;
  body.add(hairCap);

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.215, HIP + 0.44, 0);
    shoulder.rotation.z = s * 0.06;
    body.add(shoulder);
    shoulder.add(limb(0.29, 0.052, suit));
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    elbow.add(limb(0.26, 0.046, suit));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
    hand.position.y = -0.28;
    elbow.add(hand);
    return { shoulder, elbow, hand };
  });
  // briefcase in the right hand
  const bag = new THREE.Group();
  bag.position.set(0, -0.42, 0);
  arms[1].elbow.add(bag);
  const bagBox = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.24, 0.32, 2, 0.02), bagMat);
  bagBox.castShadow = true;
  bag.add(bagBox);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), bagMat);
  handle.rotation.y = Math.PI / 2;
  handle.position.y = 0.12;
  bag.add(handle);

  return { root, body, legs, arms };
}
