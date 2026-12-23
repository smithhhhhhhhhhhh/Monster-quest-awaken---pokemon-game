import * as THREE from 'three';
import { MonsterSpecies, TrainerAccessory, TrainerBackpack, TrainerHairStyle, ZoneDef } from '../types/game';
import { BIOME_3D } from './textures3d';

export interface AnimatedActor3D {
  root: THREE.Group;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  body?: THREE.Object3D;
  hairTail?: THREE.Object3D;
  scarfTail?: THREE.Object3D;
  shadow?: THREE.Mesh;
}

export function addContactShadow(parent: THREE.Object3D, shadowTex: THREE.Texture, radius = 0.85): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(geo, mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.02;
  parent.add(plane);
  return plane;
}

/**
 * Composite 18-part stylized 3D Trainer Character pivoted at bottom-center (y = 0)
 */
export function buildCharacter3D(
  hairColor: string,
  outfitColor: string,
  skinColor: string,
  gender: 'boy' | 'girl',
  shadowTex: THREE.Texture,
  accessory: TrainerAccessory = 'cap',
  hairStyle?: TrainerHairStyle,
  backpack: TrainerBackpack = 'explorer'
): AnimatedActor3D {
  const root = new THREE.Group();
  const shadow = addContactShadow(root, shadowTex, 0.76);

  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: outfitColor,
    roughness: 0.52,
    metalness: 0.05,
    sheen: 0.45,
    sheenRoughness: 0.65,
  });
  const darkOutfitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(outfitColor).multiplyScalar(0.65),
    roughness: 0.68,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: gender === 'girl' ? 0x1e293b : 0x273549,
    roughness: 0.78,
  });
  const sneakerMat = new THREE.MeshPhysicalMaterial({
    color: outfitColor,
    roughness: 0.4,
    metalness: 0.1,
    clearcoat: 0.35,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.58, metalness: 0.08 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.58 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.46, metalness: 0.08 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.8 });
  const scarfMat = new THREE.MeshPhysicalMaterial({
    color: gender === 'girl' ? 0xfbbf24 : 0x38bdf8,
    roughness: 0.48,
    sheen: 0.5,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, clearcoat: 0.9 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 });

  // Legs + Cuffs + Two-Tone Sneakers
  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.52, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 10), pantsMat);
    legMesh.position.y = -0.17;
    legMesh.castShadow = true;
    legGroup.add(legMesh);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10), whiteMat);
    cuff.position.y = -0.32;
    legGroup.add(cuff);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), sneakerMat);
    shoe.position.set(0, -0.4, 0.04);
    shoe.castShadow = true;
    legGroup.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.05, 0.32), soleMat);
    sole.position.set(0, -0.485, 0.04);
    legGroup.add(sole);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), whiteMat);
    toeCap.scale.set(1.0, 0.65, 0.8);
    toeCap.position.set(0, -0.43, 0.16);
    legGroup.add(toeCap);
    return legGroup;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  root.add(leftLeg, rightLeg);

  // Body / Torso / Jacket / Scarf / Belt / Skirt (girl) / Backpack
  const body = new THREE.Group();
  body.position.y = 0.52;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.58, 12), outfitMat);
  torso.position.y = 0.29;
  torso.castShadow = true;
  body.add(torso);

  // Crisp inner white tee & jacket lapels
  const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.1), whiteMat);
  innerTee.position.set(0, 0.3, 0.21);
  body.add(innerTee);

  // Waist belt + gold capsule buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 12), darkOutfitMat);
  belt.position.y = 0.06;
  body.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.06), goldMat);
  buckle.position.set(0, 0.06, 0.26);
  body.add(buckle);

  if (gender === 'girl') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.2, 14), darkOutfitMat);
    skirt.position.y = -0.02;
    skirt.castShadow = true;
    body.add(skirt);

    const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.02, 6, 18), whiteMat);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.y = -0.11;
    body.add(skirtTrim);
  }

  // Neck collar & flowing trainer scarf
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  body.add(collar);

  const scarfTail = new THREE.Group();
  scarfTail.position.set(0.1, 0.56, -0.2);
  const scarfFlap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.05), scarfMat);
  scarfFlap.position.set(0, -0.12, -0.04);
  scarfFlap.rotation.x = 0.3;
  scarfTail.add(scarfFlap);
  body.add(scarfTail);

  // Customizable 3D Backpack
  if (backpack === 'explorer') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.22), packMat);
    pack.position.set(0, 0.32, -0.26);
    pack.castShadow = true;
    body.add(pack);
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.24), darkOutfitMat);
    packFlap.position.set(0, 0.48, -0.26);
    body.add(packFlap);
    const charm = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
    charm.position.set(-0.15, 0.24, -0.38);
    body.add(charm);
  } else if (backpack === 'satchel') {
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.18), packMat);
    satchel.position.set(0.14, 0.24, -0.24);
    satchel.rotation.z = 0.25;
    satchel.castShadow = true;
    body.add(satchel);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.06), goldMat);
    strap.position.set(0, 0.34, 0.24);
    strap.rotation.z = -0.45;
    body.add(strap);
  } else if (backpack === 'champ_pack') {
    const cPack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 }));
    cPack.position.set(0, 0.34, -0.27);
    cPack.castShadow = true;
    body.add(cPack);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 4), goldMat);
      wing.position.set(side * 0.26, 0.46, -0.34);
      wing.rotation.z = side * -0.65;
      wing.rotation.x = -0.2;
      body.add(wing);
    });
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
    crest.position.set(0, 0.36, -0.4);
    body.add(crest);
  } else if (backpack === 'jet_pack') {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.65 }));
    core.position.set(0, 0.36, -0.24);
    body.add(core);
    const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.5 });
    [-0.14, 0.14].forEach((tx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.38, 10), thrusterMat);
      pod.position.set(tx, 0.34, -0.34);
      body.add(pod);
    });
  } else {
    // minimal pouch
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), darkOutfitMat);
    pouch.position.set(0, 0.14, -0.27);
    body.add(pouch);
  }

  // Arms + Wristbands + Fingerless Gloves
  const makeArm = (xOff: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 0.54, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8), outfitMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 8), whiteMat);
    cuff.position.y = -0.26;
    armGroup.add(cuff);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), gloveMat);
    glove.position.y = -0.32;
    armGroup.add(glove);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
    hand.position.set(0, -0.36, 0.02);
    armGroup.add(hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  body.add(leftArm, rightArm);

  // Expressive Head + Anime Eyes + Catchlights + Rosy Cheeks
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.89;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.07, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.29, -0.02, 0);
  const earR = earL.clone();
  earR.position.x = 0.29;
  headGroup.add(earL, earR);

  // Large Expressive Eyes with White Catchlights + Brows
  [-1, 1].forEach((side) => {
    const ex = side * 0.105;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), eyeMat);
    eye.scale.set(0.9, 1.25, 0.55);
    eye.position.set(ex, -0.01, 0.265);
    headGroup.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), whiteMat);
    shine.position.set(ex + 0.016, 0.022, 0.295);
    headGroup.add(shine);

    const subShine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), whiteMat);
    subShine.position.set(ex - 0.015, -0.028, 0.292);
    headGroup.add(subShine);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.03), hairMat);
    brow.position.set(ex, 0.08, 0.28);
    brow.rotation.z = side * -0.12;
    headGroup.add(brow);

    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), blushMat);
    cheek.position.set(side * 0.165, -0.08, 0.245);
    cheek.rotation.y = side * 0.45;
    headGroup.add(cheek);
  });

  // Volumetric Hair Cap + Swept Front Bangs + Side Locks
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat
  );
  hair.position.y = 0.02;
  hair.rotation.x = -0.28;
  headGroup.add(hair);

  // Sculpted front hair bangs
  [-0.12, 0, 0.12].forEach((bx, bi) => {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 6), hairMat);
    bang.position.set(bx, 0.14, 0.245);
    bang.rotation.x = Math.PI * 0.85;
    bang.rotation.z = (bi - 1) * -0.28;
    headGroup.add(bang);
  });

  // Side face-framing locks
  [-1, 1].forEach((side) => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), hairMat);
    lock.position.set(side * 0.26, -0.04, 0.12);
    lock.rotation.z = side * 0.18;
    headGroup.add(lock);
  });

  // Customizable Hair Style
  const activeHairStyle: TrainerHairStyle = hairStyle ?? (gender === 'girl' ? 'ponytail' : 'spiky');
  let hairTail: THREE.Object3D | undefined;

  if (activeHairStyle === 'spiky') {
    [-0.18, 0, 0.18].forEach((sx, si) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), hairMat);
      spike.position.set(sx, 0.16, -0.22);
      spike.rotation.x = -Math.PI * 0.65;
      spike.rotation.z = (si - 1) * -0.35;
      headGroup.add(spike);
    });
  } else if (activeHairStyle === 'ponytail') {
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.06, -0.31);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.028, 6, 12), scarfMat);
    tailGroup.add(ribbon);
    const pony = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 8), hairMat);
    pony.position.set(0, -0.14, -0.12);
    pony.rotation.x = -Math.PI * 0.76;
    tailGroup.add(pony);
    headGroup.add(tailGroup);
    hairTail = tailGroup;
  } else if (activeHairStyle === 'twin_tails') {
    const tailsGroup = new THREE.Group();
    [-1, 1].forEach((side) => {
      const holder = new THREE.Group();
      holder.position.set(side * 0.28, 0.04, -0.18);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 6, 10), scarfMat);
      holder.add(ribbon);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 8), hairMat);
      tail.position.set(side * 0.08, -0.16, -0.06);
      tail.rotation.z = side * 0.35;
      holder.add(tail);
      tailsGroup.add(holder);
    });
    headGroup.add(tailsGroup);
    hairTail = tailsGroup;
  } else if (activeHairStyle === 'bob') {
    const bobBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1), hairMat);
    bobBack.position.set(0, -0.06, -0.02);
    headGroup.add(bobBack);
  }
  // ('sleek' uses clean sculpted cap + side locks cleanly)

  // Customizable 3D Headgear / Accessory
  if (accessory === 'cap') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      outfitMat
    );
    cap.position.y = 0.07;
    headGroup.add(cap);

    const capPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), whiteMat);
    capPanel.position.set(0, 0.19, 0.24);
    capPanel.rotation.x = -0.35;
    headGroup.add(capPanel);

    const capCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat);
    capCrest.position.set(0, 0.2, 0.305);
    headGroup.add(capCrest);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.045, 14, 1, false, -0.8, 1.6), whiteMat);
    visor.position.set(0, 0.09, 0.18);
    visor.rotation.x = 0.12;
    headGroup.add(visor);
  } else if (accessory === 'crown') {
    const baseBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.038, 8, 18), goldMat);
    baseBand.rotation.x = Math.PI / 2;
    baseBand.position.y = 0.28;
    headGroup.add(baseBand);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), goldMat);
      point.position.set(Math.cos(a) * 0.24, 0.36, Math.sin(a) * 0.24);
      headGroup.add(point);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }));
    gem.position.set(0, 0.31, 0.265);
    headGroup.add(gem);
  } else if (accessory === 'bandana') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.048, 8, 20), scarfMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    headGroup.add(band);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), whiteMat);
    knot.position.set(0, 0.13, -0.32);
    headGroup.add(knot);
  } else if (accessory === 'goggles') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.03, 6, 20), gloveMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.13;
    headGroup.add(strap);
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.35, clearcoat: 0.9 });
    [-0.11, 0.11].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 12), goldMat);
      frame.position.set(gx, 0.15, 0.285);
      headGroup.add(frame);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), lensMat);
      lens.position.set(gx, 0.15, 0.292);
      headGroup.add(lens);
    });
  } else if (accessory === 'scarf') {
    // Extra flowing aura sash on shoulders
    const auraSash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.068, 8, 18), goldMat);
    auraSash.rotation.x = Math.PI / 2;
    auraSash.position.y = 0.59;
    body.add(auraSash);
  }

  body.add(headGroup);
  root.add(body);
  return { root, leftLeg, rightLeg, leftArm, rightArm, body, hairTail, scarfTail, shadow };
}

export function animateCharacter3D(
  actor: AnimatedActor3D,
  walkPhase: number,
  moving: boolean,
  sprinting = false,
  airborne = false
): void {
  const amp = airborne ? 0.52 : moving ? (sprinting ? 0.88 : 0.68) : 0;
  const swing = airborne ? 0.45 : Math.sin(walkPhase) * amp;
  if (actor.leftLeg) actor.leftLeg.rotation.x = swing;
  if (actor.rightLeg) actor.rightLeg.rotation.x = -swing;
  if (actor.leftArm) actor.leftArm.rotation.x = airborne ? -0.95 : -swing * 0.85;
  if (actor.rightArm) actor.rightArm.rotation.x = airborne ? -0.95 : swing * 0.85;
  if (actor.body) {
    actor.body.position.y =
      0.52 +
      (airborne
        ? 0.04
        : moving
        ? Math.abs(Math.sin(walkPhase)) * (sprinting ? 0.11 : 0.075)
        : Math.sin(walkPhase * 0.4) * 0.025);
    actor.body.rotation.x = airborne ? -0.06 : moving ? (sprinting ? 0.16 : 0.08) : 0;
  }
  if (actor.hairTail) {
    actor.hairTail.rotation.x = moving ? Math.sin(walkPhase * 2) * 0.14 + 0.15 : Math.sin(walkPhase * 0.5) * 0.03;
  }
  if (actor.scarfTail) {
    actor.scarfTail.rotation.x = moving
      ? Math.sin(walkPhase * 2 + 0.7) * (sprinting ? 0.28 : 0.18) + 0.22
      : 0.05;
  }
}

/**
 * Iconic 3D Ash Ketchum model: red/white cap with green League crest emblem,
 * black hair spikes, Z-cheek marks, blue open vest-jacket over dark shirt,
 * green fingerless gloves, blue denim jeans, and red/white high-top sneakers!
 */
export function buildAshKetchum3D(shadowTex: THREE.Texture): AnimatedActor3D {
  const root = new THREE.Group();
  const shadow = addContactShadow(root, shadowTex, 0.82);

  const jacketBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.48,
    sheen: 0.55,
    sheenRoughness: 0.6,
  });
  const vestWhiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.36, clearcoat: 0.18 });
  const teeBlackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.66 });
  const denimMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.74 });
  const redCapMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.46 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.58 });
  const hairBlackMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.42, clearcoat: 0.3 });
  const eyeBlackMat = new THREE.MeshPhysicalMaterial({ color: 0x090d16, roughness: 0.08, clearcoat: 0.92 });
  const cheekMarkMat = new THREE.MeshBasicMaterial({ color: 0x78350f });

  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.52, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.24, 6, 10), denimMat);
    leg.position.y = -0.17;
    leg.castShadow = true;
    legGroup.add(leg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.31), redCapMat);
    shoe.position.set(0, -0.4, 0.04);
    shoe.castShadow = true;
    legGroup.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.05, 0.33), vestWhiteMat);
    sole.position.set(0, -0.485, 0.04);
    legGroup.add(sole);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.08), vestWhiteMat);
    tongue.position.set(0, -0.34, 0.14);
    legGroup.add(tongue);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  root.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.52;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.58, 12), jacketBlueMat);
  torso.position.y = 0.29;
  torso.castShadow = true;
  body.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.11), teeBlackMat);
  innerShirt.position.set(0, 0.3, 0.22);
  body.add(innerShirt);

  // White jacket collar & center stripes + belt + Poké Ball hip clip
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), vestWhiteMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.58;
  body.add(collarRing);

  [-0.1, 0.1].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.5, 0.06), vestWhiteMat);
    lapel.position.set(lx, 0.3, 0.25);
    body.add(lapel);
  });

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.06, 12), teeBlackMat);
  belt.position.y = 0.07;
  body.add(belt);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), goldMat);
  goldTrim.position.set(0, 0.07, 0.26);
  body.add(goldTrim);

  // Poké Ball clipped on Ash's right hip
  const hipBallTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    redCapMat
  );
  hipBallTop.position.set(0.28, 0.08, 0.06);
  const hipBallBot = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    vestWhiteMat
  );
  hipBallBot.position.set(0.28, 0.08, 0.06);
  body.add(hipBallTop, hipBallBot);

  // Green adventure backpack + straps
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.2), greenMat);
  pack.position.set(0, 0.32, -0.26);
  pack.castShadow = true;
  body.add(pack);

  const packBedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.38, 10), goldMat);
  packBedroll.rotation.z = Math.PI / 2;
  packBedroll.position.set(0, 0.55, -0.25);
  body.add(packBedroll);

  const makeArm = (xOff: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 0.54, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.23, 6, 8), jacketBlueMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), vestWhiteMat);
    cuff.position.y = -0.25;
    armGroup.add(cuff);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.086, 8, 8), greenMat);
    glove.position.y = -0.31;
    armGroup.add(glove);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
    hand.position.set(0, -0.36, 0.02);
    armGroup.add(hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);
  body.add(leftArm, rightArm);

  // Head + Ash's iconic Red/White League Cap + Spiky Black Hair + Cheek Z-Marks
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.89;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), eyeBlackMat);
    eye.scale.set(0.9, 1.25, 0.55);
    eye.position.set(side * 0.105, -0.01, 0.265);
    headGroup.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.021, 6, 6), vestWhiteMat);
    shine.position.set(side * 0.105 + 0.015, 0.022, 0.295);
    headGroup.add(shine);

    // Classic Z-mark under each eye
    const zMark = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.018, 0.025), cheekMarkMat);
    zMark.position.set(side * 0.165, -0.075, 0.25);
    zMark.rotation.z = side * 0.28;
    headGroup.add(zMark);

    // Spiky hair locks peeking from under the cap
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), hairBlackMat);
    spike.position.set(side * 0.25, 0.02, 0.12);
    spike.rotation.z = side * 2.4;
    spike.rotation.x = 0.2;
    headGroup.add(spike);
  });

  // Hair base back
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.315, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairBlackMat
  );
  hairBack.rotation.x = -0.38;
  headGroup.add(hairBack);

  // Iconic Red & White Cap + Green League Emblem
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
    redCapMat
  );
  cap.position.y = 0.075;
  headGroup.add(cap);

  const whiteFront = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.16, 0.11), vestWhiteMat);
  whiteFront.position.set(0, 0.2, 0.235);
  whiteFront.rotation.x = -0.35;
  headGroup.add(whiteFront);

  // Iconic green symbol emblem on cap front
  const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI * 1.25), greenMat);
  emblem.position.set(0, 0.205, 0.295);
  emblem.rotation.z = -0.4;
  headGroup.add(emblem);

  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 0.045, 14, 1, false, -0.85, 1.7),
    redCapMat
  );
  brim.position.set(0, 0.09, 0.19);
  brim.rotation.x = 0.12;
  headGroup.add(brim);

  body.add(headGroup);
  root.add(body);
  return { root, leftLeg, rightLeg, leftArm, rightArm, body, shadow };
}

export type MonsterAnimMode = 'idle' | 'walk' | 'run' | 'jump' | 'sleep' | 'happy' | 'fly' | 'swim' | 'attack' | 'hit';

/**
 * Composite multi-part articulated 3D Pokémon model with Palworld-style PBR sheen/clearcoat,
 * bespoke flagship Pokémon silhouettes, glowing elemental accents, and animated limb pivots!
 */
export function buildMonster3D(
  species: MonsterSpecies,
  shadowTex: THREE.Texture,
  isShiny = false
): THREE.Group {
  const root = new THREE.Group();
  const stageScale = species.stage === 3 ? 1.26 : species.stage === 2 ? 1.12 : 0.96;
  const legendBoost = species.rarity === 'Legendary' ? 1.26 : 1;
  const totalScale = stageScale * legendBoost;

  const shadow = addContactShadow(root, shadowTex, 0.7 * totalScale);
  root.userData.shadow = shadow;
  root.userData.baseScale = totalScale;
  root.userData.phaseOffset = (species.id % 19) * 0.45;
  root.userData.isFlying =
    species.element === 'Flying' ||
    species.secondaryElement === 'Flying' ||
    species.silhouette === 'bird' ||
    species.silhouette === 'moth' ||
    species.silhouette === 'spirit';
  root.userData.isAquatic =
    !root.userData.isFlying && (species.element === 'Water' || species.silhouette === 'fish');

  const primaryCol = isShiny ? species.palette.accent : species.palette.primary;
  const secondaryCol = isShiny ? '#FEF08A' : species.palette.secondary;
  const accentCol = isShiny ? species.palette.primary : species.palette.accent;

  const pMat = new THREE.MeshPhysicalMaterial({
    color: primaryCol,
    roughness: species.silhouette === 'slime' ? 0.14 : 0.48,
    metalness: species.silhouette === 'golem' ? 0.38 : 0.08,
    clearcoat: species.silhouette === 'slime' || species.silhouette === 'turtle' ? 0.72 : 0.28,
    clearcoatRoughness: 0.25,
    sheen: species.silhouette === 'fox' || species.silhouette === 'beast' ? 0.55 : 0.15,
  });
  const sMat = new THREE.MeshPhysicalMaterial({
    color: secondaryCol,
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.25,
  });
  const aMat = new THREE.MeshPhysicalMaterial({
    color: accentCol,
    roughness: 0.3,
    metalness: 0.25,
    clearcoat: 0.45,
    emissive: new THREE.Color(accentCol),
    emissiveIntensity: species.rarity === 'Legendary' ? 0.45 : isShiny ? 0.3 : 0.12,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: species.palette.eye, roughness: 0.08, clearcoat: 0.95 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xfacc15,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(totalScale);
  root.add(bodyPivot);
  root.userData.bodyPivot = bodyPivot;

  const legs: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  const orbiters: THREE.Object3D[] = [];
  let headPivot: THREE.Object3D | undefined;
  let tailPivot: THREE.Object3D | undefined;
  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let flameTip: THREE.Object3D | undefined;

  const addEyes = (parent: THREE.Object3D, y: number, z: number, spread = 0.14, size = 0.055) => {
    const eL = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), eyeMat);
    eL.position.set(-spread, y, z);
    const eR = eL.clone();
    eR.position.x = spread;
    const hL = new THREE.Mesh(new THREE.SphereGeometry(size * 0.42, 6, 6), whiteMat);
    hL.position.set(-spread + 0.015, y + 0.015, z + size * 0.78);
    const hR = hL.clone();
    hR.position.x = spread + 0.015;
    parent.add(eL, eR, hL, hR);
  };

  // Bespoke Icon Pokémon Silhouettes for Flagship Favorites
  if (species.id === 25 || species.id === 26) {
    // Pikachu / Raichu: yellow electric mouse, red electric cheek pouches, black-tipped ears, 3D lightning tail!
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.24, 8, 12), pMat);
    torso.position.set(0, 0.42, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const headG = new THREE.Group();
    headG.position.set(0, 0.72, 0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), pMat);
    head.castShadow = true;
    headG.add(head);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.34, 8), pMat);
      ear.position.set(side * 0.16, 0.28, -0.02);
      ear.rotation.z = side * -0.42;
      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.13, 8), blackMat);
      earTip.position.set(side * 0.22, 0.39, -0.02);
      earTip.rotation.z = side * -0.42;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), aMat);
      cheek.position.set(side * 0.17, -0.04, 0.19);
      cheek.scale.set(1, 1, 0.6);
      headG.add(ear, earTip, cheek);
    });
    addEyes(headG, 0.04, 0.22, 0.1, 0.044);
    bodyPivot.add(headG);
    headPivot = headG;

    // 3D Zigzag Lightning Bolt Tail
    const tailG = new THREE.Group();
    tailG.position.set(0, 0.32, -0.2);
    const tSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.06), pMat);
    tSeg1.position.set(0, 0.1, -0.1);
    tSeg1.rotation.x = -0.55;
    const tSeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.06), pMat);
    tSeg2.position.set(0, 0.28, -0.2);
    tSeg2.rotation.x = 0.45;
    const tEnd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.06), pMat);
    tEnd.position.set(0, 0.48, -0.28);
    tEnd.rotation.x = -0.3;
    tailG.add(tSeg1, tSeg2, tEnd);
    bodyPivot.add(tailG);
    tailPivot = tailG;

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 8), pMat);
      arm.position.set(side * 0.22, 0.48, 0.12);
      arm.rotation.x = -0.6;
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.14, 6, 8), pMat);
      leg.position.set(side * 0.13, 0.14, 0.04);
      bodyPivot.add(arm, leg);
      arms.push(arm);
      legs.push(leg);
    });
  } else if (species.id >= 4 && species.id <= 6) {
    // Charmander / Charmeleon / Charizard: draconic stance + cream belly + burning tail flame (+ dragon wings on Charizard)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.34, 8, 12), pMat);
    torso.position.set(0, 0.48, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), sMat);
    belly.scale.set(0.95, 1.3, 0.72);
    belly.position.set(0, 0.44, 0.14);
    bodyPivot.add(belly);

    const headG = new THREE.Group();
    headG.position.set(0, 0.85, 0.09);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pMat);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), pMat);
    snout.position.set(0, -0.04, 0.18);
    headG.add(skull, snout);
    if (species.id >= 5) {
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 6), pMat);
        horn.position.set(side * 0.11, 0.22, -0.1);
        horn.rotation.x = -0.55;
        headG.add(horn);
      });
    }
    addEyes(headG, 0.04, 0.21, 0.1, 0.044);
    bodyPivot.add(headG);
    headPivot = headG;

    if (species.id === 6) {
      // Charizard majestic teal-lined wings
      const wL = new THREE.Group();
      wL.position.set(-0.22, 0.72, -0.1);
      const wingMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.05), aMat);
      wingMeshL.position.set(-0.38, 0.14, -0.08);
      wingMeshL.rotation.z = 0.25;
      wL.add(wingMeshL);
      const wR = new THREE.Group();
      wR.position.set(0.22, 0.72, -0.1);
      const wingMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.05), aMat);
      wingMeshR.position.set(0.38, 0.14, -0.08);
      wingMeshR.rotation.z = -0.25;
      wR.add(wingMeshR);
      bodyPivot.add(wL, wR);
      leftWing = wL;
      rightWing = wR;
    }

    const tailG = new THREE.Group();
    tailG.position.set(0, 0.3, -0.22);
    const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), pMat);
    tailBase.position.set(0, 0.14, -0.22);
    tailBase.rotation.x = -Math.PI * 0.36;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), flameMat);
    flame.scale.set(0.8, 1.45, 0.8);
    flame.position.set(0, 0.42, -0.44);
    tailG.add(tailBase, flame);
    bodyPivot.add(tailG);
    tailPivot = tailG;
    flameTip = flame;

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 6, 8), pMat);
      arm.position.set(side * 0.25, 0.56, 0.09);
      arm.rotation.z = side * 0.45;
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 8), pMat);
      leg.position.set(side * 0.15, 0.16, 0.02);
      bodyPivot.add(arm, leg);
      arms.push(arm);
      legs.push(leg);
    });
  } else if (species.id >= 7 && species.id <= 9) {
    // Squirtle / Wartortle / Blastoise: domed turtle shell + curled tail (+ twin hydro cannons on Blastoise)
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), sMat);
    shell.position.set(0, 0.42, -0.06);
    shell.rotation.x = -Math.PI * 0.42;
    shell.castShadow = true;
    bodyPivot.add(shell);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), aMat);
    torso.scale.set(0.95, 1.15, 0.85);
    torso.position.set(0, 0.44, 0.04);
    bodyPivot.add(torso);

    const headG = new THREE.Group();
    headG.position.set(0, 0.82, 0.1);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pMat);
    head.castShadow = true;
    headG.add(head);
    addEyes(headG, 0.03, 0.19, 0.095, 0.042);
    bodyPivot.add(headG);
    headPivot = headG;

    if (species.id === 9) {
      const steelMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.82 });
      [-1, 1].forEach((side) => {
        const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.44, 10), steelMat);
        cannon.position.set(side * 0.24, 0.78, -0.02);
        cannon.rotation.x = Math.PI * 0.28;
        bodyPivot.add(cannon);
      });
    }

    const tailG = new THREE.Group();
    tailG.position.set(0, 0.28, -0.28);
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.065, 8, 14), pMat);
    swirl.rotation.y = Math.PI / 2;
    tailG.add(swirl);
    bodyPivot.add(tailG);
    tailPivot = tailG;

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 6, 8), pMat);
      arm.position.set(side * 0.28, 0.5, 0.12);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 6, 8), pMat);
      leg.position.set(side * 0.16, 0.14, 0.06);
      bodyPivot.add(arm, leg);
      arms.push(arm);
      legs.push(leg);
    });
  } else if (species.id >= 1 && species.id <= 3) {
    // Bulbasaur / Ivysaur / Venusaur: stout turquoise quadruped with sculpted grass bulb / flower canopy!
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), pMat);
    torso.scale.set(1.0, 0.85, 1.25);
    torso.position.set(0, 0.36, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const headG = new THREE.Group();
    headG.position.set(0, 0.45, 0.34);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.28), pMat);
    head.castShadow = true;
    headG.add(head);
    addEyes(headG, 0.03, 0.14, 0.1, 0.044);
    bodyPivot.add(headG);
    headPivot = headG;

    const bulb = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 8), sMat);
    bulb.position.set(0, 0.68, -0.08);
    bodyPivot.add(bulb);
    if (species.id >= 2) {
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), aMat);
      bloom.scale.set(1.3, 0.45, 1.3);
      bloom.position.set(0, 0.88, -0.08);
      bodyPivot.add(bloom);
    }
    [
      [-0.2, -0.18],
      [0.2, -0.18],
      [-0.2, 0.18],
      [0.2, 0.18],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.24, 8), pMat);
      leg.position.set(lx, 0.12, lz);
      leg.castShadow = true;
      bodyPivot.add(leg);
      legs.push(leg);
    });
  } else {
    // General multi-part articulated builds tailored to every silhouette
    switch (species.silhouette) {
      case 'fox':
      case 'beast': {
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 10), pMat);
        torso.rotation.x = Math.PI / 2;
        torso.position.set(0, 0.36, 0);
        torso.castShadow = true;
        bodyPivot.add(torso);

        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), sMat);
        chest.position.set(0, 0.4, 0.18);
        bodyPivot.add(chest);

        const headG = new THREE.Group();
        headG.position.set(0, 0.62, 0.25);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), pMat);
        head.castShadow = true;
        const earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6), aMat);
        earL.position.set(-0.15, 0.26, -0.03);
        earL.rotation.z = 0.25;
        const earR = earL.clone();
        earR.position.x = 0.15;
        earR.rotation.z = -0.25;
        headG.add(head, earL, earR);
        addEyes(headG, 0.02, 0.2, 0.1, 0.045);
        bodyPivot.add(headG);
        headPivot = headG;

        const tailG = new THREE.Group();
        tailG.position.set(0, 0.42, -0.24);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 8), sMat);
        tail.position.set(0, 0.08, -0.16);
        tail.rotation.x = -Math.PI * 0.28;
        tailG.add(tail);
        bodyPivot.add(tailG);
        tailPivot = tailG;

        [
          [-0.14, -0.16],
          [0.14, -0.16],
          [-0.14, 0.16],
          [0.14, 0.16],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.26, 8), aMat);
          leg.position.set(lx, 0.13, lz);
          leg.castShadow = true;
          bodyPivot.add(leg);
          legs.push(leg);
        });
        break;
      }

      case 'bird':
      case 'moth': {
        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), pMat);
        torso.scale.set(0.9, 1.15, 1.0);
        torso.position.set(0, 0.56, 0);
        torso.castShadow = true;
        bodyPivot.add(torso);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), sMat);
        belly.position.set(0, 0.52, 0.1);
        bodyPivot.add(belly);

        const wL = new THREE.Group();
        wL.position.set(-0.22, 0.62, 0);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.28), aMat);
        wingL.position.set(-0.22, 0, 0);
        wingL.castShadow = true;
        wL.add(wingL);

        const wR = new THREE.Group();
        wR.position.set(0.22, 0.62, 0);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.28), aMat);
        wingR.position.set(0.22, 0, 0);
        wingR.castShadow = true;
        wR.add(wingR);
        bodyPivot.add(wL, wR);
        leftWing = wL;
        rightWing = wR;

        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), aMat);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, 0.66, 0.28);
        bodyPivot.add(beak);

        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), sMat);
        crest.position.set(0, 0.92, -0.02);
        crest.rotation.x = -0.3;
        bodyPivot.add(crest);
        addEyes(bodyPivot, 0.7, 0.22, 0.12, 0.048);
        break;
      }

      case 'slime': {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
          pMat
        );
        dome.scale.set(1.1, 0.95, 1.1);
        dome.position.set(0, 0.18, 0);
        dome.castShadow = true;
        bodyPivot.add(dome);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.18, 14), pMat);
        base.position.set(0, 0.09, 0);
        bodyPivot.add(base);

        const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sMat);
        innerCore.position.set(0, 0.25, 0);
        bodyPivot.add(innerCore);

        const droplet = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), aMat);
        droplet.position.set(0, 0.62, 0);
        bodyPivot.add(droplet);
        addEyes(bodyPivot, 0.32, 0.34, 0.13, 0.05);
        break;
      }

      case 'dragon': {
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.36, 6, 10), pMat);
        torso.position.set(0, 0.46, 0);
        torso.castShadow = true;
        bodyPivot.add(torso);

        const belly = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.12), sMat);
        belly.position.set(0, 0.44, 0.22);
        bodyPivot.add(belly);

        const headG = new THREE.Group();
        headG.position.set(0, 0.86, 0.14);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.4), pMat);
        head.castShadow = true;
        const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), aMat);
        hornL.position.set(-0.13, 0.24, -0.08);
        hornL.rotation.x = -0.35;
        const hornR = hornL.clone();
        hornR.position.x = 0.13;
        headG.add(head, hornL, hornR);
        addEyes(headG, 0.04, 0.19, 0.11, 0.045);
        bodyPivot.add(headG);
        headPivot = headG;

        const wL = new THREE.Group();
        wL.position.set(-0.24, 0.68, -0.1);
        const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 4), aMat);
        wingL.position.set(-0.22, 0.12, -0.06);
        wingL.rotation.z = Math.PI * 0.38;
        wL.add(wingL);
        const wR = new THREE.Group();
        wR.position.set(0.24, 0.68, -0.1);
        const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 4), aMat);
        wingR.position.set(0.22, 0.12, -0.06);
        wingR.rotation.z = -Math.PI * 0.38;
        wR.add(wingR);
        bodyPivot.add(wL, wR);
        leftWing = wL;
        rightWing = wR;

        const tailG = new THREE.Group();
        tailG.position.set(0, 0.28, -0.22);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 8), pMat);
        tail.position.set(0, 0, -0.2);
        tail.rotation.x = -Math.PI * 0.4;
        tailG.add(tail);
        bodyPivot.add(tailG);
        tailPivot = tailG;
        break;
      }

      case 'plant': {
        const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), pMat);
        potBody.position.set(0, 0.36, 0);
        potBody.castShadow = true;
        bodyPivot.add(potBody);

        for (let i = 0; i < 4; i++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 5), sMat);
          const angle = (i * Math.PI) / 2;
          leaf.position.set(Math.cos(angle) * 0.18, 0.74, Math.sin(angle) * 0.18);
          leaf.rotation.z = -Math.cos(angle) * 0.55;
          leaf.rotation.x = Math.sin(angle) * 0.55;
          bodyPivot.add(leaf);
        }

        const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), aMat);
        bud.position.set(0, 0.8, 0);
        bodyPivot.add(bud);
        addEyes(bodyPivot, 0.4, 0.29, 0.12, 0.048);
        break;
      }

      case 'golem': {
        const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), pMat);
        core.position.set(0, 0.52, 0);
        core.castShadow = true;
        bodyPivot.add(core);

        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), aMat);
        armL.position.set(-0.44, 0.52, 0.05);
        armL.castShadow = true;
        const armR = armL.clone();
        armR.position.x = 0.44;
        bodyPivot.add(armL, armR);
        arms.push(armL, armR);

        const crystalTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 5), sMat);
        crystalTop.position.set(0, 0.96, 0);
        bodyPivot.add(crystalTop);

        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.2), aMat);
        legL.position.set(-0.18, 0.12, 0);
        const legR = legL.clone();
        legR.position.x = 0.18;
        bodyPivot.add(legL, legR);
        legs.push(legL, legR);
        addEyes(bodyPivot, 0.58, 0.34, 0.13, 0.05);
        break;
      }

      case 'serpent': {
        for (let i = 0; i < 4; i++) {
          const seg = new THREE.Mesh(
            new THREE.SphereGeometry(0.24 - i * 0.03, 10, 10),
            i % 2 === 0 ? pMat : sMat
          );
          seg.position.set(0, 0.24 + (3 - i) * 0.12, -i * 0.22 + 0.2);
          seg.castShadow = true;
          bodyPivot.add(seg);
        }
        const headG = new THREE.Group();
        headG.position.set(0, 0.72, 0.26);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.34), pMat);
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), aMat);
        crest.position.set(0, 0.22, -0.06);
        headG.add(head, crest);
        addEyes(headG, 0.03, 0.16, 0.11, 0.045);
        bodyPivot.add(headG);
        headPivot = headG;
        break;
      }

      case 'humanoid': {
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.34, 6, 10), pMat);
        torso.position.set(0, 0.5, 0);
        torso.castShadow = true;
        bodyPivot.add(torso);
        const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.16), sMat);
        chestPlate.position.set(0, 0.56, 0.15);
        bodyPivot.add(chestPlate);

        const headG = new THREE.Group();
        headG.position.set(0, 0.92, 0.04);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pMat);
        head.castShadow = true;
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), aMat);
        crest.position.set(0, 0.26, -0.02);
        headG.add(head, crest);
        addEyes(headG, 0.02, 0.2, 0.09, 0.042);
        bodyPivot.add(headG);
        headPivot = headG;

        const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 4, 8), aMat);
        armL.position.set(-0.32, 0.56, 0.06);
        armL.rotation.z = 0.28;
        const armR = armL.clone();
        armR.position.x = 0.32;
        armR.rotation.z = -0.28;
        bodyPivot.add(armL, armR);
        arms.push(armL, armR);

        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.28, 8), sMat);
        legL.position.set(-0.13, 0.14, 0);
        const legR = legL.clone();
        legR.position.x = 0.13;
        bodyPivot.add(legL, legR);
        legs.push(legL, legR);
        break;
      }

      case 'turtle': {
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          sMat
        );
        shell.position.set(0, 0.34, -0.04);
        shell.castShadow = true;
        bodyPivot.add(shell);
        const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.16, 14), aMat);
        belly.position.set(0, 0.26, -0.04);
        bodyPivot.add(belly);

        const headG = new THREE.Group();
        headG.position.set(0, 0.54, 0.32);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pMat);
        head.castShadow = true;
        headG.add(head);
        addEyes(headG, 0.03, 0.19, 0.1, 0.045);
        bodyPivot.add(headG);
        headPivot = headG;

        [
          [-0.2, -0.18],
          [0.2, -0.18],
          [-0.2, 0.14],
          [0.2, 0.14],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.24, 8), pMat);
          leg.position.set(lx, 0.12, lz);
          bodyPivot.add(leg);
          legs.push(leg);
        });
        break;
      }

      default: {
        // spirit, fish, bug, crab
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), pMat);
        core.position.set(0, 0.5, 0);
        core.castShadow = true;
        bodyPivot.add(core);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 18), sMat);
        ring.rotation.x = Math.PI / 2.4;
        ring.position.set(0, 0.5, 0);
        bodyPivot.add(ring);

        const finL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), aMat);
        finL.position.set(-0.36, 0.5, 0);
        const finR = finL.clone();
        finR.position.x = 0.36;
        bodyPivot.add(finL, finR);
        arms.push(finL, finR);
        addEyes(bodyPivot, 0.54, 0.29, 0.12, 0.048);
        break;
      }
    }
  }

  // Stage 2 / 3 / Legendary crown jewel
  if (species.stage >= 2 || species.rarity === 'Legendary') {
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), aMat);
    crown.position.set(0, 1.08, 0.06);
    bodyPivot.add(crown);
    orbiters.push(crown);
  }

  // Palworld-style elemental resonance halo ring + shiny orbiting stars
  if (isShiny || species.rarity === 'Legendary' || species.rarity === 'Rare') {
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.74, 24),
      new THREE.MeshBasicMaterial({
        color: isShiny ? 0xfacc15 : new THREE.Color(accentCol).getHex(),
        transparent: true,
        opacity: isShiny ? 0.65 : 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.035;
    bodyPivot.add(auraRing);
    root.userData.auraRing = auraRing;
  }

  if (isShiny) {
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 3; i++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), starMat);
      const ang = (i / 3) * Math.PI * 2;
      star.position.set(Math.cos(ang) * 0.68, 0.75 + i * 0.14, Math.sin(ang) * 0.68);
      bodyPivot.add(star);
      orbiters.push(star);
    }
  }

  root.userData.headPivot = headPivot;
  root.userData.tailPivot = tailPivot;
  root.userData.leftWing = leftWing;
  root.userData.rightWing = rightWing;
  root.userData.legs = legs;
  root.userData.arms = arms;
  root.userData.flameTip = flameTip;
  root.userData.orbiters = orbiters;

  return root;
}

/**
 * Real-time articulated 3D creature animations (zero allocations inside hot loop).
 */
export function animateMonster3D(
  group: THREE.Group,
  elapsed: number,
  speedNorm: number,
  mode: MonsterAnimMode,
  seed = 0
): void {
  const ud = group.userData;
  const bodyPivot = ud.bodyPivot as THREE.Group | undefined;
  if (!bodyPivot) return;

  const baseScale = (ud.baseScale as number | undefined) ?? 1;
  const phase = elapsed + seed;
  const isSleeping = mode === 'sleep';
  const isMoving = mode === 'walk' || mode === 'run' || speedNorm > 0.08;
  const isRunning = mode === 'run' || speedNorm > 0.7;

  // Breathing & squash/stretch
  if (isSleeping) {
    const breath = Math.sin(phase * 1.9) * 0.04;
    bodyPivot.scale.set(baseScale * (1.06 + breath), baseScale * (0.76 - breath), baseScale * (1.06 + breath));
    bodyPivot.position.y = -0.08;
    bodyPivot.rotation.set(0.15, 0, 0.06);
  } else if (mode === 'happy') {
    const bounce = Math.abs(Math.sin(phase * 10));
    bodyPivot.scale.set(baseScale * (1 - bounce * 0.06), baseScale * (1 + bounce * 0.08), baseScale);
    bodyPivot.position.y = bounce * 0.24;
    bodyPivot.rotation.set(0, Math.sin(phase * 7) * 0.22, 0);
  } else if (mode === 'attack') {
    const snap = Math.sin(phase * 14);
    bodyPivot.scale.set(baseScale * 1.04, baseScale * 0.96, baseScale * 1.08);
    bodyPivot.position.y = 0.06;
    bodyPivot.rotation.set(0.22 + snap * 0.06, 0, 0);
  } else if (mode === 'hit') {
    bodyPivot.scale.set(baseScale * 1.08, baseScale * 0.9, baseScale * 1.08);
    bodyPivot.position.y = 0.04;
    bodyPivot.rotation.set(-0.26, 0, Math.sin(phase * 28) * 0.14);
  } else if (mode === 'fly' || ud.isFlying) {
    const hover = Math.sin(phase * 4.2) * 0.18;
    bodyPivot.scale.set(baseScale, baseScale, baseScale);
    bodyPivot.position.y = 0.35 + hover;
    bodyPivot.rotation.set(isMoving ? 0.18 : 0.05, 0, Math.sin(phase * 2.4) * 0.06);
  } else if (mode === 'swim' || ud.isAquatic) {
    const wave = Math.sin(phase * 4.5);
    bodyPivot.scale.set(baseScale, baseScale, baseScale);
    bodyPivot.position.y = 0.06 + wave * 0.05;
    bodyPivot.rotation.set(wave * 0.06, Math.sin(phase * 3.1) * 0.12, wave * 0.08);
  } else if (isMoving) {
    const freq = isRunning ? 15 : 10;
    const strideBob = Math.abs(Math.sin(phase * freq)) * (isRunning ? 0.14 : 0.09);
    bodyPivot.scale.set(baseScale * (1 - strideBob * 0.2), baseScale * (1 + strideBob * 0.35), baseScale);
    bodyPivot.position.y = strideBob;
    bodyPivot.rotation.set(isRunning ? 0.14 : 0.07, 0, Math.sin(phase * freq) * 0.045);
  } else {
    const breath = Math.sin(phase * 3.1) * 0.035;
    bodyPivot.scale.set(baseScale * (1 - breath * 0.4), baseScale * (1 + breath), baseScale * (1 - breath * 0.4));
    bodyPivot.position.y = 0;
    bodyPivot.rotation.set(0, 0, 0);
  }

  // Head look / nod
  const headPivot = ud.headPivot as THREE.Object3D | undefined;
  if (headPivot) {
    headPivot.rotation.x = isSleeping ? 0.35 : isMoving ? -0.08 : Math.sin(phase * 2.1) * 0.06;
    headPivot.rotation.y = isSleeping ? 0.18 : Math.sin(phase * 1.4) * 0.12;
  }

  // Tail wag
  const tailPivot = ud.tailPivot as THREE.Object3D | undefined;
  if (tailPivot) {
    tailPivot.rotation.y = Math.sin(phase * (isMoving ? 10 : 4.2)) * (isSleeping ? 0.08 : 0.35);
    tailPivot.rotation.x = Math.sin(phase * 3.2) * 0.1;
  }

  // Wings flap
  const wingAmp = ud.isFlying ? 0.55 : isMoving ? 0.36 : 0.18;
  const wingFreq = ud.isFlying ? 11.5 : 5.5;
  const flap = Math.sin(phase * wingFreq) * wingAmp;
  if (ud.leftWing) (ud.leftWing as THREE.Object3D).rotation.z = 0.2 + flap;
  if (ud.rightWing) (ud.rightWing as THREE.Object3D).rotation.z = -0.2 - flap;

  // Articulated leg stride
  const legs = ud.legs as THREE.Object3D[] | undefined;
  if (legs && legs.length > 0) {
    const legAmp = isSleeping ? 0 : isMoving ? (isRunning ? 0.72 : 0.52) : 0;
    const legFreq = isRunning ? 15 : 10;
    for (let i = 0; i < legs.length; i++) {
      legs[i].rotation.x = Math.sin(phase * legFreq + (i % 2 === 0 ? 0 : Math.PI)) * legAmp;
    }
  }

  // Articulated arm swing
  const arms = ud.arms as THREE.Object3D[] | undefined;
  if (arms && arms.length > 0) {
    const armAmp = mode === 'attack' ? 0.75 : isMoving ? 0.48 : 0.1;
    const armFreq = mode === 'attack' ? 16 : isRunning ? 15 : 4.5;
    for (let i = 0; i < arms.length; i++) {
      arms[i].rotation.x = Math.sin(phase * armFreq + (i % 2 === 0 ? Math.PI : 0)) * armAmp;
    }
  }

  // Tail flame pulse (Charmander line)
  const flameTip = ud.flameTip as THREE.Object3D | undefined;
  if (flameTip) {
    const fPulse = 0.88 + Math.sin(phase * 14) * 0.22;
    flameTip.scale.set(fPulse, fPulse * 1.15, fPulse);
    flameTip.rotation.y = elapsed * 4;
  }

  // Crown / shiny orbiting stars
  const orbiters = ud.orbiters as THREE.Object3D[] | undefined;
  if (orbiters && orbiters.length > 0) {
    for (let i = 0; i < orbiters.length; i++) {
      orbiters[i].rotation.y = elapsed * 2.5 + i;
    }
  }

  // Ground resonance aura pulse
  const auraRing = ud.auraRing as THREE.Mesh | undefined;
  if (auraRing) {
    const pulse = 1 + Math.sin(phase * 3.2) * 0.08;
    auraRing.scale.setScalar(pulse);
  }
}

/**
 * Multi-part 3D Tree / Palm / Crystal / Pillar obstacle pivoted at y = 0
 */
export function buildObstacle3D(biome: ZoneDef['biome'], variant = 0): THREE.Group {
  const pal = BIOME_3D[biome];
  const g = new THREE.Group();

  if (biome === 'town' || biome === 'meadow' || biome === 'forest') {
    const isPine = biome === 'forest' ? variant % 3 !== 0 : variant % 4 === 0;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 })
    );
    trunk.position.y = 0.52;
    trunk.castShadow = true;
    g.add(trunk);

    if (isPine) {
      const darkMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.74 });
      const topMat = new THREE.MeshStandardMaterial({ color: pal.wallTop, roughness: 0.66 });
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.02, 1.35, 8), darkMat);
      c1.position.y = 1.45;
      c1.castShadow = true;
      c1.userData.seasonalFoliage = 'base';
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.15, 8), darkMat);
      c2.position.y = 2.15;
      c2.castShadow = true;
      c2.userData.seasonalFoliage = 'base';
      const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.9, 8), topMat);
      c3.position.y = 2.75;
      c3.castShadow = true;
      c3.userData.seasonalFoliage = 'top';
      g.add(c1, c2, c3);
    } else {
      // Classic Pokémon rounded broadleaf crown with clustered leaf puffs
      const baseLeafMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.72 });
      const sunLeafMat = new THREE.MeshStandardMaterial({ color: pal.wallTop, roughness: 0.65 });
      const crownMain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), baseLeafMat);
      crownMain.position.set(0, 1.78, 0);
      crownMain.scale.set(1.06, 0.92, 1.06);
      crownMain.castShadow = true;
      crownMain.userData.seasonalFoliage = 'base';
      g.add(crownMain);

      const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), sunLeafMat);
      crownTop.position.set(0.14, 2.38, -0.08);
      crownTop.castShadow = true;
      crownTop.userData.seasonalFoliage = 'top';
      g.add(crownTop);

      const crownSide = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), sunLeafMat);
      crownSide.position.set(-0.48, 1.72, 0.34);
      crownSide.userData.seasonalFoliage = 'top';
      g.add(crownSide);
    }
  } else if (biome === 'snow') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 })
    );
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    g.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.72 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.35, 8), pineMat);
    c1.position.y = 1.4;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.1, 8), snowMat);
    c2.position.y = 2.12;
    c2.castShadow = true;
    const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 8), snowMat);
    c3.position.y = 2.7;
    g.add(c1, c2, c3);
  } else if (biome === 'desert') {
    if (variant % 2 === 0) {
      // Desert Palm Tree with arched trunk & radiating palm fronds
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 });
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.18 - i * 0.02, 0.22 - i * 0.02, 0.62, 7), trunkMat);
        seg.position.set(i * 0.06, 0.3 + i * 0.56, 0);
        seg.rotation.z = -0.09 * i;
        seg.castShadow = true;
        g.add(seg);
      }
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68 });
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 5), frondMat);
        frond.position.set(0.2 + Math.cos(ang) * 0.45, 2.45, Math.sin(ang) * 0.45);
        frond.rotation.z = -Math.cos(ang) * 1.15;
        frond.rotation.x = Math.sin(ang) * 1.15;
        frond.castShadow = true;
        g.add(frond);
      }
    } else {
      // Saguaro Cactus
      const cacMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.5, 6, 8), cacMat);
      stem.position.y = 1.0;
      stem.castShadow = true;
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 4, 8), cacMat);
      armL.position.set(-0.36, 1.25, 0);
      armL.rotation.z = 0.45;
      const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.45, 4, 8), cacMat);
      armR.position.set(0.34, 1.05, 0);
      armR.rotation.z = -0.45;
      g.add(stem, armL, armR);
    }
  } else if (biome === 'cave' || biome === 'ruins') {
    const base = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.76, 0),
      new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.65, metalness: 0.18 })
    );
    base.position.y = 0.58;
    base.castShadow = true;
    g.add(base);

    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.45, 5),
      new THREE.MeshStandardMaterial({
        color: pal.wallTop,
        emissive: new THREE.Color(pal.wallTop),
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.35,
      })
    );
    spire.position.set(0.14, 1.4, 0);
    spire.rotation.z = -0.16;
    spire.castShadow = true;
    g.add(spire);
  } else if (biome === 'city' || biome === 'league') {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.2, 1.15),
      new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.35, metalness: 0.5 })
    );
    pillar.position.y = 1.1;
    pillar.castShadow = true;
    g.add(pillar);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.16, 1.24),
      new THREE.MeshStandardMaterial({
        color: pal.wallTop,
        emissive: new THREE.Color(pal.wallTop),
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    trim.position.y = 2.05;
    g.add(trim);
  } else {
    // mountain alpine conifer + stone base
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 0.9, 7),
      new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 })
    );
    trunk.position.y = 0.45;
    const pine = new THREE.Mesh(
      new THREE.ConeGeometry(0.92, 1.85, 7),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 })
    );
    pine.position.y = 1.55;
    pine.castShadow = true;
    pine.userData.seasonalFoliage = 'base';
    g.add(trunk, pine);
  }

  return g;
}

/**
 * Lush rounded bush / berry shrub ('u' tile)
 */
export function buildBush3D(biome: ZoneDef['biome'], variant = 0): THREE.Group {
  const pal = BIOME_3D[biome];
  const g = new THREE.Group();
  const baseCol = biome === 'snow' ? 0xbae6fd : biome === 'desert' ? 0x65a30d : pal.wall;
  const topCol = biome === 'snow' ? 0xf0f9ff : biome === 'desert' ? 0x84cc16 : pal.wallTop;
  const matA = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.78 });
  const matB = new THREE.MeshStandardMaterial({ color: topCol, roughness: 0.72 });

  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), matA);
  main.scale.set(1.15, 0.78, 1.1);
  main.position.y = 0.46;
  main.castShadow = true;
  if (biome !== 'snow') main.userData.seasonalFoliage = 'base';
  g.add(main);

  const puffL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), matB);
  puffL.position.set(-0.36, 0.56, 0.14);
  if (biome !== 'snow') puffL.userData.seasonalFoliage = 'top';
  const puffR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), matB);
  puffR.position.set(0.35, 0.52, -0.12);
  if (biome !== 'snow') puffR.userData.seasonalFoliage = 'top';
  g.add(puffL, puffR);

  // Decorative bright Oran/Sitrus/Pecha berry clusters on bushes
  if (variant % 2 === 0) {
    const berryColors = [0xf97316, 0x38bdf8, 0xfacc15, 0xf472b6];
    const bMat = new THREE.MeshStandardMaterial({
      color: berryColors[variant % berryColors.length],
      roughness: 0.35,
    });
    const offsets = [
      [-0.25, 0.72, 0.46],
      [0.24, 0.66, 0.48],
      [0.02, 0.88, 0.18],
    ];
    offsets.forEach(([bx, by, bz]) => {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bMat);
      berry.position.set(bx, by, bz);
      g.add(berry);
    });
  }
  return g;
}

/**
 * Craggy Rocky Mountain / Cliff Monolith ('m' tile)
 */
export function buildMountainCliff3D(biome: ZoneDef['biome'], variant = 0): THREE.Group {
  const g = new THREE.Group();
  const baseRock =
    biome === 'desert' ? 0xb45309 : biome === 'cave' || biome === 'ruins' ? 0x312e81 : 0x57534e;
  const topCol =
    biome === 'snow'
      ? 0xf8fafc
      : biome === 'desert'
      ? 0xd97706
      : biome === 'cave'
      ? 0x6366f1
      : 0x78716c;

  const rMat = new THREE.MeshStandardMaterial({ color: baseRock, roughness: 0.9 });
  const tMat = new THREE.MeshStandardMaterial({ color: topCol, roughness: 0.82 });

  const cliff = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.2, 1.92), rMat);
  cliff.position.y = 1.1;
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  g.add(cliff);

  const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), tMat);
  crag.scale.set(1.1, 0.85, 1.05);
  crag.position.set((variant % 3 - 1) * 0.14, 2.38, 0);
  crag.rotation.y = variant * 0.7;
  crag.castShadow = true;
  g.add(crag);

  return g;
}

/**
 * Animated Cascade Waterfall ('w' tile)
 */
export function buildWaterfall3D(
  waterWaveTex: THREE.Texture
): { group: THREE.Group; streamTex: THREE.Texture; foamRing: THREE.Mesh } {
  const group = new THREE.Group();

  const cliffBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.9, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })
  );
  cliffBack.position.set(0, 1.45, -0.4);
  cliffBack.castShadow = true;
  group.add(cliffBack);

  const streamTex = waterWaveTex.clone();
  streamTex.needsUpdate = true;
  streamTex.wrapS = THREE.RepeatWrapping;
  streamTex.wrapT = THREE.RepeatWrapping;
  streamTex.repeat.set(1, 2);

  const streamMat = new THREE.MeshStandardMaterial({
    map: streamTex,
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  const stream = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.95, 0.35), streamMat);
  stream.position.set(0, 1.48, 0.34);
  group.add(stream);

  const foamRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.14, 8, 18),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.78,
    })
  );
  foamRing.rotation.x = Math.PI / 2;
  foamRing.position.set(0, 0.14, 0.45);
  group.add(foamRing);

  return { group, streamTex, foamRing };
}

/**
 * Carved Cavern Portal Archway ('c' tile)
 */
export function buildCaveArch3D(biome: ZoneDef['biome']): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: biome === 'cave' || biome === 'ruins' ? 0x3730a3 : 0x44403c,
    roughness: 0.88,
  });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  const pL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stoneMat);
  pL.scale.set(0.8, 2.1, 0.9);
  pL.position.set(-0.78, 0.95, 0);
  const pR = pL.clone();
  pR.position.x = 0.78;
  const top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stoneMat);
  top.scale.set(1.25, 0.65, 0.9);
  top.position.set(0, 1.95, 0);

  const portalShadow = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.45, 0.25), darkMat);
  portalShadow.position.set(0, 0.75, -0.2);

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  lantern.position.set(0, 2.38, 0.45);

  g.add(pL, pR, top, portalShadow, lantern);
  return g;
}

/**
 * Composite 3D RPG Building Block (Varied biome architecture: foundation, layered walls,
 * framed glowing windows, doors, awnings, chimneys, rooftop units, snow caps & domes)
 */
export function buildBuildingBlock3D(biome: ZoneDef['biome'], seed = 0): THREE.Group {
  const pal = BIOME_3D[biome];
  const g = new THREE.Group();
  const variant = Math.abs(seed) % 3;

  const plinthMat = new THREE.MeshStandardMaterial({ color: biome === 'snow' ? 0xcbd5e1 : 0x475569, roughness: 0.84 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 1.98), plinthMat);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;
  g.add(plinth);

  const wallTint = new THREE.Color(pal.buildingWall);
  if (variant === 1) wallTint.offsetHSL(0.02, -0.04, 0.04);
  else if (variant === 2) wallTint.offsetHSL(-0.02, 0.03, -0.04);
  const wallHeight = biome === 'city' ? 2.4 + variant * 0.65 : biome === 'mountain' || biome === 'forest' ? 1.85 + variant * 0.2 : 1.78 + variant * 0.25;
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, wallHeight, 1.86),
    new THREE.MeshStandardMaterial({ color: wallTint, roughness: biome === 'city' ? 0.35 : 0.72, metalness: biome === 'city' ? 0.28 : 0.04 })
  );
  walls.position.y = 0.28 + wallHeight / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const trimMat = new THREE.MeshStandardMaterial({
    color: biome === 'forest' || biome === 'mountain' ? 0x78350f : biome === 'desert' ? 0xb45309 : 0xe2e8f0,
    roughness: 0.62,
  });
  // Corner pillars / timber framing for realistic depth
  const pillarGeo = new THREE.BoxGeometry(0.14, wallHeight + 0.04, 0.14);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = new THREE.Mesh(pillarGeo, trimMat);
      col.position.set(sx * 0.89, 0.28 + wallHeight / 2, sz * 0.89);
      g.add(col);
    }
  }

  // Horizontal cornice band / eave
  const corniceY = 0.28 + wallHeight;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 2.04), trimMat);
  cornice.position.y = corniceY + 0.04;
  cornice.castShadow = true;
  g.add(cornice);

  // Glowing multi-pane windows on front/back and sides
  const winGlowColor = biome === 'city' ? 0x7dd3fc : biome === 'cave' || biome === 'ruins' ? 0xc084fc : 0xfef08a;
  const winEmissive = biome === 'city' ? 0x0284c7 : biome === 'cave' || biome === 'ruins' ? 0x7e22ce : 0xd97706;
  const winMat = new THREE.MeshStandardMaterial({
    color: winGlowColor,
    emissive: winEmissive,
    emissiveIntensity: biome === 'city' ? 0.55 : 0.48,
    roughness: 0.16,
    metalness: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  const winRows = biome === 'city' ? 2 : 1;
  for (let r = 0; r < winRows; r++) {
    const wy = biome === 'city' ? 1.05 + r * 0.92 : 1.18;
    for (const ox of [-0.46, 0.46]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 1.93), frameMat);
      frame.position.set(ox, wy, 0);
      g.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 1.96), winMat);
      glass.position.set(ox, wy, 0);
      g.add(glass);
    }
    if (biome === 'city') {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(1.93, 0.44, 0.95), frameMat);
      sideFrame.position.set(0, wy, 0);
      g.add(sideFrame);
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.34, 0.85), winMat);
      sideGlass.position.set(0, wy, 0);
      g.add(sideGlass);
    }
  }

  // Front wooden door on ground level for residential/village biomes
  if (biome === 'town' || biome === 'meadow' || biome === 'forest' || biome === 'mountain' || biome === 'snow') {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.66, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 })
    );
    door.position.set(0, 0.61, 0.93);
    g.add(door);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.09, 0.36),
      new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.42 })
    );
    awning.position.set(0, 1.0, 1.02);
    awning.rotation.x = 0.25;
    g.add(awning);
  }

  // Biome-specific roof silhouette
  if (biome === 'city') {
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.22, 1.9),
      new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.38, metalness: 0.35 })
    );
    parapet.position.y = corniceY + 0.19;
    g.add(parapet);
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.28, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.4 })
    );
    hvac.position.set(-0.32, corniceY + 0.42, -0.2);
    g.add(hvac);
    if (variant === 0) {
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.05, 0.9, 6),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
      );
      antenna.position.set(0.45, corniceY + 0.7, 0.3);
      g.add(antenna);
    }
  } else if (biome === 'desert') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.58 })
    );
    dome.position.y = corniceY + 0.08;
    dome.castShadow = true;
    g.add(dome);
  } else if (biome === 'cave' || biome === 'ruins' || biome === 'league') {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.42, 1.48),
      new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.42, metalness: 0.28 })
    );
    tier.position.y = corniceY + 0.3;
    g.add(tier);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: biome === 'league' ? 0xfacc15 : 0xa855f7,
        emissive: biome === 'league' ? 0xd97706 : 0x7c3aed,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    crystal.position.y = corniceY + 0.78;
    g.add(crystal);
  } else {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.52, 0.98, 4),
      new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.48, metalness: 0.12 })
    );
    roof.position.y = corniceY + 0.56;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    if (biome === 'snow') {
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(1.22, 0.52, 4),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 })
      );
      snowCap.position.y = corniceY + 0.84;
      snowCap.rotation.y = Math.PI / 4;
      g.add(snowCap);
    }

    if (variant !== 2) {
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.72, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 })
      );
      chimney.position.set(0.55, corniceY + 0.65, -0.42);
      chimney.castShadow = true;
      g.add(chimney);
    }
  }

  return g;
}

export function buildHealPad3D(): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.92, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 })
  );
  base.position.y = 0.07;
  base.receiveShadow = true;
  group.add(base);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 0.16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  pad.position.y = 0.08;
  group.add(pad);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.05, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.28;
  group.add(ring);

  return { group, ring };
}

export function buildItemCapsule3D(hidden = false): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: hidden ? 0xa855f7 : 0xef4444,
      roughness: 0.25,
      metalness: 0.25,
      transparent: hidden,
      opacity: hidden ? 0.75 : 1,
    })
  );
  top.position.y = 0.32;
  top.castShadow = true;

  const bottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 })
  );
  bottom.position.y = 0.32;

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  band.position.y = 0.32;

  const button = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    })
  );
  button.position.set(0, 0.32, 0.26);

  g.add(top, bottom, band, button);
  return g;
}

export function buildPortalGate3D(): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.1, 0.32), pillarMat);
  pL.position.set(-1.35, 1.05, 0);
  const pR = pL.clone();
  pR.position.x = 1.35;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 0.4), pillarMat);
  beam.position.set(0, 2.2, 0);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 20), glowMat);
  ring.position.set(0, 1.25, 0);

  g.add(pL, pR, beam, ring);
  return g;
}

export function buildCaptureCapsule3D(colorHex = '#EF4444'): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.2, metalness: 0.35 })
  );
  const bottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 })
  );
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.465, 0.465, 0.09, 18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  const btn = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    })
  );
  btn.position.set(0, 0, 0.43);
  g.add(top, bottom, band, btn);
  return g;
}

/**
 * Open-Walkable 3D Pokémon Center Sanctuary Pavilion anchored around every Heal Pad ('H').
 * Corner columns + open front/sides allow the player to walk directly onto the Heal Pad from any tile!
 */
export function buildPokemonCenter3D(biome: ZoneDef['biome']): THREE.Group {
  const g = new THREE.Group();
  const isDark = biome === 'cave' || biome === 'ruins' || biome === 'league';
  const roofCol = isDark ? 0xbe123c : 0xdc2626;
  const quartzMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.32, clearcoat: 0.35 });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofCol,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.65,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });

  // Four slim open-perimeter pillars framing the 2x2m Heal Pad (leaves center 100% walkable)
  const colPositions: Array<[number, number]> = [
    [-1.12, -1.12],
    [1.12, -1.12],
    [-1.12, 1.12],
    [1.12, 1.12],
  ];
  for (const [cx, cz] of colPositions) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.55, 10), quartzMat);
    pillar.position.set(cx, 1.28, cz);
    pillar.castShadow = true;
    g.add(pillar);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 10), cyanGlowMat);
    band.position.set(cx, 1.85, cz);
    g.add(band);
  }

  // Rim canopy eaves & domed crimson Poké Ball pavilion roof
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.28, 16), quartzMat);
  eave.position.y = 2.66;
  eave.castShadow = true;
  g.add(eave);

  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.055, 8, 28), cyanGlowMat);
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.y = 2.56;
  g.add(rimGlow);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    roofMat
  );
  dome.scale.set(1, 0.68, 1);
  dome.position.y = 2.74;
  dome.castShadow = true;
  g.add(dome);

  // Poké Ball Emblem & Illuminated Medical Cross Crest atop roof
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 20), quartzMat);
  emblemRing.position.set(0, 3.38, 1.05);
  emblemRing.rotation.x = -0.35;
  g.add(emblemRing);

  const emblemCenter = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), goldMat);
  emblemCenter.position.set(0, 3.38, 1.12);
  g.add(emblemCenter);

  const spireRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), darkMetal);
  spireRing.rotation.x = Math.PI / 2;
  spireRing.position.y = 3.92;
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), cyanGlowMat);
  beacon.position.y = 4.18;
  g.add(spireRing, beacon);

  return g;
}

/**
 * Palworld / Pokémon Futuristic Holographic PC Storage Kiosk (for npc.role === 'pc_terminal')
 */
export function buildPcStorageKiosk3D(screenTex: THREE.Texture, shadowTex: THREE.Texture): AnimatedActor3D {
  const root = new THREE.Group();
  const shadow = addContactShadow(root, shadowTex, 0.85);

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.5,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.6 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.05,
    roughness: 0.15,
  });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.24, 14), darkMat);
  base.position.y = 0.12;
  base.castShadow = true;
  root.add(base);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.04, 8, 22), glowMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.24;
  root.add(glowRing);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.34), frameMat);
  stand.position.set(0, 0.7, -0.06);
  stand.castShadow = true;
  root.add(stand);

  const consoleDeck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.42), darkMat);
  consoleDeck.position.set(0, 0.92, 0.2);
  consoleDeck.rotation.x = 0.28;
  root.add(consoleDeck);

  // Floating Holographic PC Monitor Assembly
  const monitor = new THREE.Group();
  monitor.position.set(0, 1.48, 0.02);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.84, 0.12), frameMat);
  bezel.castShadow = true;
  monitor.add(bezel);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.72), screenMat);
  screen.position.z = 0.068;
  monitor.add(screen);

  [-1, 1].forEach((side) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.16), glowMat);
    fin.position.set(side * 0.62, 0, 0);
    monitor.add(fin);
  });

  const antenna = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
  antenna.position.set(0, 0.56, 0);
  monitor.add(antenna);

  root.add(monitor);

  return { root, body: monitor, shadow };
}

/**
 * Iconic Blue-Roofed 3D Poké Mart Shop Building (with canvas sign board, striped awning,
 * glass sliding doors, display windows, and Poké Ball roof crest)
 */
let _pokeMartSignTex: THREE.CanvasTexture | null = null;
function getPokeMartSignTexture(): THREE.CanvasTexture {
  if (_pokeMartSignTex) return _pokeMartSignTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);

  // Poké Ball icon on left
  ctx.save();
  ctx.translate(38, 32);
  ctx.beginPath();
  ctx.arc(0, 0, 17, Math.PI, 0);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-17, -3, 34, 6);
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POKÉ MART', 148, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _pokeMartSignTex = tex;
  return tex;
}

export function buildPokeMart3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.34, clearcoat: 0.25 });
  const roofBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.3,
    clearcoat: 0.85,
  });
  const awningWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const awningBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });

  // Stone foundation slab
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 0.22, 2.75),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
  );
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main white shop body
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.25, 2.35), wallMat);
  body.position.y = 1.34;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Blue wrap-around fascia stripe & eaves
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.38, 2.62), roofBlueMat);
  fascia.position.y = 2.52;
  fascia.castShadow = true;
  g.add(fascia);

  // Sloped upper roof cap
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.32, 2.36), trimMat);
  roofCap.position.y = 2.86;
  roofCap.castShadow = true;
  g.add(roofCap);

  // Illuminated rooftop signboard
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.62, 0.16), trimMat);
  signFrame.position.set(0, 3.24, 0.82);
  g.add(signFrame);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 0.52),
    new THREE.MeshBasicMaterial({ map: getPokeMartSignTexture() })
  );
  signFace.position.set(0, 3.24, 0.91);
  g.add(signFace);

  // Striped front awning over entrance & display windows
  const stripeCount = 7;
  const stripeW = 3.0 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(stripeW - 0.01, 0.1, 0.68),
      i % 2 === 0 ? awningBlue : awningWhite
    );
    seg.position.set(-1.5 + stripeW * (i + 0.5), 1.66, 1.46);
    seg.rotation.x = 0.28;
    seg.castShadow = true;
    g.add(seg);
  }

  // Sliding glass entrance doors
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 1.18, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
  );
  doorFrame.position.set(0, 0.81, 1.16);
  g.add(doorFrame);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.06, 0.14), glassMat);
  doorGlass.position.set(0, 0.81, 1.17);
  g.add(doorGlass);

  // Side display windows showing warm glowing shop interior
  for (const sx of [-1.02, 1.02]) {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.72, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    win.position.set(sx, 1.0, 1.18);
    g.add(win);
  }

  // Rooftop miniature blue Poké Ball emblem beacon
  const ballTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.4, roughness: 0.25 })
  );
  ballTop.position.set(0, 3.24, -0.35);
  const ballBot = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    wallMat
  );
  ballBot.position.set(0, 3.24, -0.35);
  const ballBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.335, 0.335, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  ballBand.position.set(0, 3.24, -0.35);
  g.add(ballTop, ballBot, ballBand);

  // Tiny potted planter flanking door
  for (const sx of [-1.32, 1.32]) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.13, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    pot.position.set(sx, 0.34, 1.38);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 })
    );
    bush.position.set(sx, 0.62, 1.38);
    g.add(pot, bush);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Grand Pokémon Gym Arena Facade (mounted near Gym Leader buildings)
 */
export function buildGymBuilding3D(biome: ZoneDef['biome']): THREE.Group {
  const g = new THREE.Group();
  const pal = BIOME_3D[biome];
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.38, clearcoat: 0.2 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: pal.roof, roughness: 0.3, metalness: 0.35, clearcoat: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.78,
    roughness: 0.22,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.36, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
  );
  base.position.y = 0.18;
  g.add(base);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(1.96, 2.3, 1.96), wallMat);
  hall.position.y = 1.5;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Portico columns
  const colGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.2, 10);
  for (const sx of [-0.75, 0.75]) {
    const col = new THREE.Mesh(colGeo, wallMat);
    col.position.set(sx, 1.46, 1.05);
    col.castShadow = true;
    g.add(col);
  }

  // Arched stadium dome roof
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    accentMat
  );
  dome.scale.set(1.06, 0.72, 1.06);
  dome.position.y = 2.66;
  dome.castShadow = true;
  g.add(dome);

  // Golden Poké-Gym crest ring
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 20), goldMat);
  crest.position.set(0, 2.48, 1.02);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), goldMat);
  orb.position.set(0, 2.48, 1.06);
  g.add(crest, orb);

  // Wide arched glowing door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 1.15, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  door.position.set(0, 0.94, 0.98);
  g.add(door);

  return g;
}

/**
 * Sleek Modern City Skyscraper Tower (glass curtain walls, illuminated window rows, helipad/beacon)
 */
export function buildCityTower3D(seed = 0): THREE.Group {
  const g = new THREE.Group();
  const variant = Math.abs(seed) % 3;
  const h = 5.4 + variant * 1.9;
  const bodyColors = [0x1e293b, 0x0f172a, 0x334155];
  const accentColors = [0x38bdf8, 0xfacc15, 0x22d3ee];

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.6, 1.98),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.3 })
  );
  base.position.y = 0.3;
  base.receiveShadow = true;
  g.add(base);

  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, h, 1.8),
    new THREE.MeshPhysicalMaterial({
      color: bodyColors[variant],
      roughness: 0.2,
      metalness: 0.55,
      clearcoat: 0.85,
    })
  );
  tower.position.y = 0.6 + h / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  // Illuminated horizontal window strips up the facade
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColors[variant],
    emissive: accentColors[variant],
    emissiveIntensity: 0.62,
    roughness: 0.15,
  });
  const rows = Math.floor(h / 0.85);
  for (let i = 0; i < rows; i++) {
    const wy = 1.2 + i * 0.8;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.2, 1.85), glowMat);
    strip.position.y = wy;
    g.add(strip);
  }

  // Rooftop crown & aviation beacon
  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.45, 1.38),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.5 })
  );
  crown.position.y = 0.6 + h + 0.22;
  g.add(crown);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.08, 1.45, 6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })
  );
  spire.position.y = 0.6 + h + 1.05;
  g.add(spire);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5 })
  );
  beacon.position.y = 0.6 + h + 1.78;
  g.add(beacon);

  return g;
}

/**
 * Street Lamp for towns, cities, highways, and parks (warm lantern glow without costly PointLights)
 */
export function buildStreetLamp3D(biome: ZoneDef['biome']): THREE.Group {
  const g = new THREE.Group();
  const poleColor = biome === 'city' ? 0x334155 : 0x1e293b;
  const poleMat = new THREE.MeshStandardMaterial({ color: poleColor, roughness: 0.4, metalness: 0.72 });
  const glowColor = biome === 'city' ? 0xbae6fd : biome === 'snow' ? 0x7dd3fc : 0xfef08a;
  const emissiveCol = biome === 'city' ? 0x38bdf8 : biome === 'snow' ? 0x0ea5e9 : 0xf59e0b;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.28, 8), poleMat);
  base.position.y = 0.14;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 2.75, 8), poleMat);
  pole.position.y = 1.62;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), poleMat);
  arm.position.set(0.2, 2.94, 0);
  g.add(arm);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: emissiveCol,
      emissiveIntensity: 1.15,
      roughness: 0.15,
    })
  );
  bulb.position.set(0.36, 2.8, 0);
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 8), poleMat);
  cap.position.set(0.36, 2.96, 0);
  g.add(cap);

  return g;
}

/**
 * Cozy Wooden Park Bench
 */
export function buildParkBench3D(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 0.46), woodMat);
  seat.position.y = 0.42;
  seat.castShadow = true;
  g.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.36, 0.08), woodMat);
  backrest.position.set(0, 0.72, -0.2);
  backrest.rotation.x = -0.14;
  backrest.castShadow = true;
  g.add(backrest);

  for (const sx of [-0.52, 0.52]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), ironMat);
    legF.position.set(sx, 0.21, 0.16);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), ironMat);
    legB.position.set(sx, 0.42, -0.18);
    g.add(legF, legB);
  }
  return g;
}

export interface Bicycle3DRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
}

/**
 * Detailed Composite 3D Pokémon Road Bicycle (spoked wheels, tubular frame, handlebars, seat, lamp, rack)
 */
export function buildBicycle3D(accentColor = 0xef4444): Bicycle3DRig {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    roughness: 0.24,
    metalness: 0.45,
    clearcoat: 0.7,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });

  const makeWheel = (zPos: number) => {
    const w = new THREE.Group();
    w.position.set(0, 0.38, zPos);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 18), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    w.add(tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 16), chromeMat);
    rim.rotation.y = Math.PI / 2;
    w.add(rim);
    const spokeGeo = new THREE.BoxGeometry(0.02, 0.56, 0.02);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(spokeGeo, chromeMat);
      s.rotation.x = (i * Math.PI) / 3;
      w.add(s);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), chromeMat);
    hub.rotation.z = Math.PI / 2;
    w.add(hub);
    return w;
  };

  const frontWheel = makeWheel(0.58);
  const rearWheel = makeWheel(-0.56);
  group.add(frontWheel, rearWheel);

  // Diamond tubular frame
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.78, 8), frameMat);
  topTube.position.set(0, 0.76, 0.08);
  topTube.rotation.x = Math.PI / 2 - 0.12;
  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.82, 8), frameMat);
  downTube.position.set(0, 0.56, 0.22);
  downTube.rotation.x = Math.PI / 4 + 0.18;
  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.65, 8), frameMat);
  seatTube.position.set(0, 0.68, -0.22);
  seatTube.rotation.x = -0.18;
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.68, 8), chromeMat);
  fork.position.set(0, 0.66, 0.5);
  fork.rotation.x = 0.2;
  const rearStay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.52), frameMat);
  rearStay.position.set(0, 0.42, -0.32);
  group.add(topTube, downTube, seatTube, fork, rearStay);

  // Seat
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.34), seatMat);
  saddle.position.set(0, 0.99, -0.28);
  group.add(saddle);

  // Handlebars + Grips + Front Headlight
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.04, 0.42);
  group.add(bar);
  for (const sx of [-0.34, 0.34]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 8), tireMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 1.04, 0.42);
    group.add(grip);
  }
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.0 })
  );
  lamp.position.set(0, 0.95, 0.56);
  group.add(lamp);

  // Rear cargo rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.44), chromeMat);
  rack.position.set(0, 0.76, -0.58);
  group.add(rack);

  return { group, wheels: [frontWheel, rearWheel] };
}

export interface Car3DRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.MeshStandardMaterial;
}

/**
 * Detailed Composite 3D Pokémon Cruiser Car / Hatchback / Delivery Van
 */
export function buildCar3D(
  bodyColor = 0xef4444,
  variant: 'sedan' | 'suv' | 'van' = 'sedan'
): Car3DRig {
  const group = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.22,
    metalness: 0.38,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.5,
    clearcoat: 0.9,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const length = variant === 'van' ? 2.85 : variant === 'suv' ? 2.65 : 2.55;
  const width = variant === 'van' ? 1.48 : 1.38;
  const cabinLen = variant === 'van' ? 2.3 : variant === 'suv' ? 1.75 : 1.38;
  const cabinH = variant === 'van' ? 0.88 : variant === 'suv' ? 0.68 : 0.56;
  const cabinZ = variant === 'van' ? -0.1 : variant === 'suv' ? -0.2 : -0.18;

  // Lower sculpted chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, 0.58, length), paintMat);
  chassis.position.y = 0.54;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Front & rear bumpers
  const bumperGeo = new THREE.BoxGeometry(width + 0.08, 0.18, 0.18);
  const fBumper = new THREE.Mesh(bumperGeo, trimMat);
  fBumper.position.set(0, 0.34, length / 2 + 0.03);
  const rBumper = new THREE.Mesh(bumperGeo, trimMat);
  rBumper.position.set(0, 0.34, -length / 2 - 0.03);
  group.add(fBumper, rBumper);

  // Cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, cabinH, cabinLen), paintMat);
  cabin.position.set(0, 0.83 + cabinH / 2, cabinZ);
  cabin.castShadow = true;
  group.add(cabin);

  // Tinted windshield & side glass wrap
  const glassWrap = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.1, cabinH - 0.14, cabinLen - 0.14),
    glassMat
  );
  glassWrap.position.set(0, 0.83 + cabinH / 2, cabinZ);
  group.add(glassWrap);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.22, cabinH - 0.12, cabinLen + 0.04),
    glassMat
  );
  windshield.position.set(0, 0.83 + cabinH / 2, cabinZ);
  group.add(windshield);

  // Roof lightbar / luggage rack on SUV & Van
  if (variant !== 'sedan') {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.4, 0.08, cabinLen * 0.68),
      rimMat
    );
    rack.position.set(0, 0.87 + cabinH, cabinZ);
    group.add(rack);
  }

  // Side mirrors
  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.16), paintMat);
    mirror.position.set(sx * (width / 2 + 0.05), 0.96, 0.38);
    group.add(mirror);
  }

  // Headlights (+Z front) & Taillights (-Z rear)
  for (const sx of [-width / 2 + 0.24, width / 2 - 0.24]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headlights);
    hl.position.set(sx, 0.62, length / 2 + 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), taillightMat);
    tl.position.set(sx, 0.62, -length / 2 - 0.02);
    group.add(hl, tl);
  }

  // 4 Wheels with rims
  const wheels: THREE.Object3D[] = [];
  const wheelPositions: Array<[number, number]> = [
    [-width / 2 - 0.04, length / 2 - 0.56],
    [width / 2 + 0.04, length / 2 - 0.56],
    [-width / 2 - 0.04, -length / 2 + 0.56],
    [width / 2 + 0.04, -length / 2 + 0.56],
  ];
  for (const [wx, wz] of wheelPositions) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.31, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 8), rimMat);
    hub.rotation.z = Math.PI / 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.28), trimMat);
    wg.add(tire, hub, bar);
    group.add(wg);
    wheels.push(wg);
  }

  return { group, wheels, headlights };
}

/* ============================================================================
 * ENTERABLE LANDMARK BUILDINGS & BESPOKE 3D INTERIOR ROOMS
 * (Sunleaf Gym, Emerald City Gym, Pokémon Center, Emerald House)
 * ============================================================================ */

function createBuildingSignTexture(
  title: string,
  subtitle: string | undefined,
  bgStart: string,
  bgEnd: string,
  borderColor: string,
  ballTopColor: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(0.5, bgEnd);
  grad.addColorStop(1, bgStart);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);

  // Poké Ball icon on left
  ctx.save();
  ctx.translate(64, 64);
  ctx.beginPath();
  ctx.arc(0, 0, 32, Math.PI, 0);
  ctx.fillStyle = ballTopColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-32, -5, 64, 10);
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText(title, 286, 48);
    ctx.fillStyle = borderColor;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(subtitle, 286, 90);
  } else {
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(title, 286, 66);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createInteriorFloorTexture(
  kind: NonNullable<ZoneDef['interiorStyle']>,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (kind === 'pokecenter') {
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const even = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = even ? '#f8fafc' : '#ffe4e6';
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);
      }
    }
  } else if (kind === 'mart') {
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const even = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = even ? '#eff6ff' : '#dbeafe';
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = '#bfdbfe';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);
      }
    }
  } else if (kind === 'lab') {
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const even = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = even ? '#f1f5f9' : '#e2e8f0';
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);
      }
    }
  } else if (kind === 'hotel' || kind === 'elite_hall' || kind === 'champion_hq') {
    const c1 = kind === 'hotel' ? '#7f1d1d' : kind === 'champion_hq' ? '#312e81' : '#1e1b4b';
    const c2 = kind === 'hotel' ? '#991b1b' : kind === 'champion_hq' ? '#3730a3' : '#2e1065';
    const step = 64;
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const even = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = even ? c1 : c2;
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = 'rgba(250,204,21,0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);
      }
    }
  } else if (kind === 'dojo') {
    ctx.fillStyle = '#c2a661';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = ((x / 128 + y / 64) % 2) === 0 ? '#d4b86a' : '#bfa054';
        ctx.fillRect(x + 2, y + 2, 124, 60);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 128, 64);
      }
    }
  } else if (kind === 'house') {
    ctx.fillStyle = '#d6a46f';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#c8925c' : '#d6a46f';
      ctx.fillRect(0, y, 512, 30);
      ctx.fillStyle = '#a06c3c';
      ctx.fillRect(0, y + 30, 512, 2);
      const offset = (y / 32) % 2 === 0 ? 0 : 64;
      for (let x = offset; x < 512; x += 128) {
        ctx.fillRect(x, y, 2, 32);
      }
    }
  } else {
    const GYM_STRIPES: Record<string, [string, string]> = {
      gym_grass: ['#16a34a', '#15803d'],
      gym_emerald: ['#059669', '#047857'],
      gym_rock: ['#78716c', '#57534e'],
      gym_electric: ['#334155', '#1e293b'],
      gym_water: ['#0284c7', '#0369a1'],
      gym_fire: ['#b91c1c', '#991b1b'],
      gym_ice: ['#67e8f9', '#22d3ee'],
      gym_flying: ['#60a5fa', '#3b82f6'],
      gym_dark: ['#312e81', '#1e1b4b'],
    };
    const [c1, c2] = GYM_STRIPES[kind] ?? ['#16a34a', '#15803d'];
    const stripe = 64;
    for (let y = 0; y < 512; y += stripe) {
      ctx.fillStyle = (y / stripe) % 2 === 0 ? c1 : c2;
      ctx.fillRect(0, y, 512, stripe);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'house' ? 3 : 4, kind === 'house' ? 3 : 4);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Grand Enterable Pokémon Gym Exterior (with illuminated signboard, portico columns,
 * domed roof, golden Poké-Gym crest & glowing glass sliding entrance doors)
 */
export function buildLandmarkGym3D(
  title: string,
  subtitle: string,
  roofColor: number,
  signBgStart: string,
  signBgEnd: string,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.34, clearcoat: 0.25 });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    roughness: 0.26,
    metalness: 0.22,
    clearcoat: 0.6,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.32,
    metalness: 0.8,
    roughness: 0.22,
  });
  const doorGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: roofColor,
    emissiveIntensity: 0.55,
    roughness: 0.16,
  });

  // Raised stone base plaza (leaves front center cleanly open for doorway visual)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 4.6), stoneMat);
  plinth.position.set(0, 0.16, -0.2);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main wide Gym hall behind the front doorway
  const hall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.6, 3.8), wallMat);
  hall.position.set(0, 2.1, -0.4);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Accent cornice band
  const band = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.45, 4.15), roofMat);
  band.position.set(0, 3.85, -0.4);
  band.castShadow = true;
  g.add(band);

  // Sweeping arched stadium dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.75, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
    roofMat
  );
  dome.scale.set(1.22, 0.62, 0.88);
  dome.position.set(0, 4.02, -0.5);
  dome.castShadow = true;
  g.add(dome);

  // Twin side wings with glowing windows
  for (const sx of [-2.25, 2.25]) {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.35, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: roofColor,
        emissiveIntensity: 0.32,
        roughness: 0.18,
      })
    );
    win.position.set(sx, 2.15, 1.52);
    g.add(win);
  }

  // Portico columns framing the enterable front doorway
  const colGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.55, 12);
  for (const sx of [-1.25, 1.25]) {
    const col = new THREE.Mesh(colGeo, wallMat);
    col.position.set(sx, 2.0, 1.85);
    col.castShadow = true;
    g.add(col);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 12), goldMat);
    ring.position.set(sx, 3.6, 1.85);
    g.add(ring);
  }

  // Portico awning canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.35), roofMat);
  canopy.position.set(0, 3.45, 1.85);
  canopy.castShadow = true;
  g.add(canopy);

  // Wide glowing open-style glass doorway
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.35, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  frame.position.set(0, 1.48, 1.54);
  g.add(frame);

  const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.08, 0.24), doorGlow);
  glassDoor.position.set(0, 1.46, 1.58);
  g.add(glassDoor);

  // Golden Poké-Gym entrance doormat
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.05, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.65 })
  );
  mat.position.set(0, 0.06, 2.35);
  g.add(mat);

  // Rooftop Illuminated Signboard
  const signTex = createBuildingSignTexture(title, subtitle, signBgStart, signBgEnd, '#fde047', '#22c55e');
  const signBacking = new THREE.Mesh(
    new THREE.BoxGeometry(4.75, 1.24, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
  );
  signBacking.position.set(0, 4.68, 1.5);
  g.add(signBacking);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.55, 1.12),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 4.68, 1.63);
  g.add(signFace);

  // Golden crest ring atop dome
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 10, 22), goldMat);
  crest.position.set(0, 5.95, -0.4);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
  gem.position.set(0, 5.95, -0.4);
  g.add(crest, gem);

  // Potted decorative trees flanking entrance
  for (const sx of [-2.85, 2.85]) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.26, 0.45, 10),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    pot.position.set(sx, 0.42, 1.95);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48, 0),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 })
    );
    bush.position.set(sx, 1.0, 1.95);
    bush.castShadow = true;
    g.add(pot, bush);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Full Enterable City Pokémon Center Exterior (red domed roof, glowing white body,
 * cyan windows, sliding glass doors, rooftop POKÉMON CENTER sign)
 */
export function buildCityPokeCenterBuilding3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.4 });
  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.24,
    metalness: 0.15,
    clearcoat: 0.7,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.14,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.3, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 })
  );
  plinth.position.set(0, 0.15, -0.2);
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(6.3, 3.1, 3.6), wallMat);
  body.position.set(0, 1.85, -0.35);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Mid stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.46, 0.26, 3.74), redMat);
  stripe.position.set(0, 3.25, -0.35);
  g.add(stripe);

  // Iconic rounded red dome roof
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
    redMat
  );
  dome.scale.set(1.24, 0.68, 0.85);
  dome.position.set(0, 3.35, -0.35);
  dome.castShadow = true;
  g.add(dome);

  // Glowing side windows
  for (const sx of [-2.15, 2.15]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.12), cyanGlow);
    win.position.set(sx, 1.9, 1.48);
    g.add(win);
  }

  // Sliding glass entrance doors
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.25, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 })
  );
  frame.position.set(0, 1.4, 1.46);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.02, 0.22), cyanGlow);
  door.position.set(0, 1.38, 1.5);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.05, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72 })
  );
  mat.position.set(0, 0.06, 2.25);
  g.add(frame, door, mat);

  // Rooftop POKÉMON CENTER sign
  const signTex = createBuildingSignTexture('POKÉMON CENTER', 'Heal & Storage PC', '#991b1b', '#dc2626', '#fef08a', '#ef4444');
  const signBack = new THREE.Mesh(
    new THREE.BoxGeometry(4.7, 1.2, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.3 })
  );
  signBack.position.set(0, 4.35, 1.55);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1.08),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 4.35, 1.68);
  g.add(signBack, signFace);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Charming Enterable Emerald House Exterior (emerald gable roof, warm stucco walls,
 * brick chimney, flower boxes, front porch & glowing doorway)
 */
export function buildEmeraldHouseBuilding3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.52, metalness: 0.12 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const winGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.5,
    roughness: 0.22,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.3, 4.3),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
  );
  plinth.position.set(0, 0.15, -0.2);
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.9, 2.85, 3.5), wallMat);
  body.position.set(0, 1.72, -0.35);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner timber posts
  for (const sx of [-2.9, 2.9]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.9, 0.24), woodMat);
    beam.position.set(sx, 1.72, 1.38);
    g.add(beam);
  }

  // Pitched emerald roof
  const roofGeo = new THREE.ConeGeometry(4.4, 2.25, 4);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1, 0.82);
  roof.position.set(0, 4.2, -0.35);
  roof.castShadow = true;
  g.add(roof);

  // Brick chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.45, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 })
  );
  chimney.position.set(1.85, 4.45, -0.75);
  chimney.castShadow = true;
  g.add(chimney);

  // Warm windows with flower boxes
  for (const sx of [-1.8, 1.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.08, 0.14), woodMat);
    frame.position.set(sx, 1.88, 1.42);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.86, 0.16), winGlow);
    pane.position.set(sx, 1.88, 1.45);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.34), woodMat);
    box.position.set(sx, 1.26, 1.56);
    const flowers = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.18, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 })
    );
    flowers.position.set(sx, 1.44, 1.56);
    g.add(frame, pane, box, flowers);
  }

  // Cozy wooden door & porch awning
  const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.85), roofMat);
  porchAwning.position.set(0, 2.55, 1.72);
  porchAwning.rotation.x = 0.2;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.02, 0.18), woodMat);
  door.position.set(0, 1.3, 1.45);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
  );
  knob.position.set(0.45, 1.28, 1.56);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.05, 0.88),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8 })
  );
  mat.position.set(0, 0.06, 2.25);
  g.add(porchAwning, door, knob, mat);

  // Small wooden sign plate
  const signTex = createBuildingSignTexture('EMERALD HOUSE', 'Elena’s Home', '#065f46', '#059669', '#fde047', '#10b981');
  const signPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signPlate.position.set(0, 3.15, 1.52);
  g.add(signPlate);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds complete, authentic, furnished 3D Interior Rooms for enterable buildings:
 * - Pokémon Center (checkered floor, curved reception counter, 6-ball heal machine, sofa, PC corner)
 * - Emerald House (wood floor, emerald rug, bed, sofa, TV console, dining set, bookshelf, kitchen)
 * - Sunleaf Gym / Emerald Gym (stadium court lines, Poké Ball center circle, Leader dais, banners, pillars)
 */
export function buildInteriorRoom3D(zone: ZoneDef, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const CELL = 2.0;
  const roomW = zone.width * CELL;
  const roomD = zone.height * CELL;
  const cx = roomW / 2;
  const cz = roomD / 2;
  const wallH = zone.interiorStyle === 'house' ? 4.4 : zone.interiorStyle === 'pokecenter' ? 4.8 : 6.4;
  const style = zone.interiorStyle ?? 'house';

  // Floor texture
  const floorTex = createInteriorFloorTexture(style, maxAnisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: style === 'pokecenter' ? 0.25 : style === 'house' ? 0.58 : 0.65,
    metalness: style === 'pokecenter' ? 0.08 : 0.02,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.01, cz);
  floor.receiveShadow = true;
  g.add(floor);

  const STYLE_PALETTE: Record<NonNullable<ZoneDef['interiorStyle']>, { wall: number; trim: number }> = {
    pokecenter: { wall: 0xf8fafc, trim: 0xdc2626 },
    mart: { wall: 0xeff6ff, trim: 0x2563eb },
    lab: { wall: 0xf1f5f9, trim: 0x0284c7 },
    house: { wall: 0xfef3c7, trim: 0x78350f },
    hotel: { wall: 0xfff7ed, trim: 0x991b1b },
    dojo: { wall: 0xfef3c7, trim: 0x92400e },
    elite_hall: { wall: 0x1e1b4b, trim: 0xd97706 },
    champion_hq: { wall: 0x1e1b4b, trim: 0xfacc15 },
    gym_grass: { wall: 0xdcfce7, trim: 0x15803d },
    gym_emerald: { wall: 0xd1fae5, trim: 0x047857 },
    gym_rock: { wall: 0xe7e5e4, trim: 0x6d28d9 },
    gym_electric: { wall: 0x1e293b, trim: 0xeab308 },
    gym_water: { wall: 0xe0f2fe, trim: 0x0369a1 },
    gym_fire: { wall: 0xffedd5, trim: 0xdc2626 },
    gym_ice: { wall: 0xecfeff, trim: 0x0284c7 },
    gym_flying: { wall: 0xeff6ff, trim: 0x2563eb },
    gym_dark: { wall: 0x1e1b4b, trim: 0x9333ea },
  };
  const pal = STYLE_PALETTE[style] ?? STYLE_PALETTE.house;
  const wallMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.45, metalness: 0.15 });

  // North back wall
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, wallH, 1.2), wallMat);
  northWall.position.set(cx, wallH / 2, 0.6);
  northWall.receiveShadow = true;
  g.add(northWall);
  const northTrim = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.55, 1.32), trimMat);
  northTrim.position.set(cx, 0.28, 0.6);
  const northCrown = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.42, 1.36), trimMat);
  northCrown.position.set(cx, wallH - 0.21, 0.6);
  g.add(northTrim, northCrown);

  // West & East walls
  for (const side of [-1, 1]) {
    const wx = side === -1 ? 0.6 : roomW - 0.6;
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallH, roomD), wallMat);
    sWall.position.set(wx, wallH / 2, cz);
    sWall.receiveShadow = true;
    const sTrim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.55, roomD), trimMat);
    sTrim.position.set(wx, 0.28, cz);
    g.add(sWall, sTrim);
  }

  // Low south baseboard framing exit door
  for (const side of [-1, 1]) {
    const segW = Math.max(2, roomW * 0.34);
    const sx = side === -1 ? segW / 2 : roomW - segW / 2;
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.85, 0.8), trimMat);
    lowWall.position.set(sx, 0.42, roomD - 0.5);
    g.add(lowWall);
  }

  // Glowing Exit Welcome Mat at south center doorway
  const exitMat = new THREE.Mesh(
    new THREE.BoxGeometry(CELL * 3.6, 0.05, CELL * 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.6,
    })
  );
  exitMat.position.set(cx, 0.04, roomD - CELL * 1.45);
  g.add(exitMat);

  if (style === 'pokecenter') {
    // Center Poké Ball Floor Medallion
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.0, 32),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.set(cx, 0.03, cz + 1.2);
    const midLine = new THREE.Mesh(
      new THREE.PlaneGeometry(5.9, 0.34),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.set(cx, 0.035, cz + 1.2);
    const btn = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    btn.rotation.x = -Math.PI / 2;
    btn.position.set(cx, 0.04, cz + 1.2);
    g.add(ringOuter, midLine, btn);

    // Reception Desk behind Nurse Emerald (maps to row 2 solid wall)
    const counterBase = new THREE.Mesh(
      new THREE.BoxGeometry(CELL * 7.6, 1.35, 1.6),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.3, clearcoat: 0.4 })
    );
    counterBase.position.set(cx, 0.68, 2.5 * CELL);
    counterBase.castShadow = true;
    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(CELL * 7.9, 0.2, 1.85),
      new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, clearcoat: 0.6 })
    );
    counterTop.position.set(cx, 1.44, 2.5 * CELL);
    g.add(counterBase, counterTop);

    // Iconic 6-Ball Healing Machine glowing on back wall
    const machine = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.2, 1.2),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.35 })
    );
    machine.position.set(cx, 1.1, 1.65);
    g.add(machine);
    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45 })
      );
      ball.position.set(cx - 0.65 + col * 0.65, 1.85 + row * 0.35, 2.25);
      g.add(ball);
    }

    // Back wall POKÉMON CENTER emblem banner
    const bannerTex = createBuildingSignTexture('POKÉMON CENTER', zone.name, '#991b1b', '#dc2626', '#fef08a', '#ef4444');
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.8),
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    banner.position.set(cx, 3.45, 1.25);
    g.add(banner);

    // Waiting Area Sofa & Coffee Table (left side)
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.78 });
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 4.2), sofaMat);
    sofa.position.set(2.4, 0.38, 7.6 * CELL);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.35, 4.2), sofaMat);
    sofaBack.position.set(1.85, 0.68, 7.6 * CELL);
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.6, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    table.position.set(4.1, 0.3, 7.6 * CELL);
    g.add(sofa, sofaBack, table);

    // Potted Corner Palms
    for (const [px, pz] of [
      [2.6, 2.8],
      [roomW - 2.6, 2.8],
      [roomW - 2.4, roomD - 4.2],
    ]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 }));
      pot.position.set(px, 0.45, pz);
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));
      foliage.position.set(px, 1.55, pz);
      foliage.castShadow = true;
      g.add(pot, foliage);
    }
  } else if (style === 'house') {
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.82 });

    // Woven Emerald Area Rug in living center
    const rug = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.05, 6.2), emeraldMat);
    rug.position.set(cx, 0.035, 5.1 * CELL);
    const rugTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.06, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.88 })
    );
    rugTrim.position.set(cx, 0.04, 5.1 * CELL);
    g.add(rug, rugTrim);

    // Cozy Bed (NE corner)
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 3.8), woodDark);
    bedFrame.position.set(roomW - 3.3, 0.28, 3.5);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.35, 3.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    mattress.position.set(roomW - 3.3, 0.72, 3.5);
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 2.3), emeraldMat);
    quilt.position.set(roomW - 3.3, 0.92, 4.15);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.24, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 })
    );
    pillow.position.set(roomW - 3.3, 0.98, 2.4);
    g.add(bedFrame, mattress, quilt, pillow);

    // Bookshelf (North center-left)
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 0.9), woodDark);
    shelf.position.set(cx - 2.6, 1.4, 1.7);
    const bookColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981];
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 4; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.48, 0.6),
          new THREE.MeshStandardMaterial({ color: bookColors[(r + b) % 4], roughness: 0.6 })
        );
        book.position.set(cx - 3.7 + b * 0.75, 0.85 + r * 0.72, 1.9);
        g.add(book);
      }
    }
    g.add(shelf);

    // Kitchenette Counter & Fridge (NW corner)
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.8, 1.3),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.25, clearcoat: 0.5 })
    );
    fridge.position.set(2.5, 1.4, 1.95);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 1.2), woodDark);
    counter.position.set(5.1, 0.62, 1.95);
    g.add(fridge, counter);

    // TV Stand & Glowing Screen (West wall)
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 3.2), woodDark);
    tvStand.position.set(2.1, 0.4, 5.2 * CELL);
    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.65, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.15 })
    );
    tvScreen.position.set(1.9, 1.75, 5.2 * CELL);
    g.add(tvStand, tvScreen);

    // Dining Table (East side)
    const dTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.8), woodDark);
    dTable.position.set(roomW - 3.2, 0.52, 6.2 * CELL);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.55 }));
    lampBase.position.set(roomW - 3.2, 1.28, 6.2 * CELL);
    g.add(dTable, lampBase);

    // Sunlit Windows on North wall
    for (const wx of [cx + 2.4, cx - 2.6]) {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.5, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x7dd3fc, emissiveIntensity: 0.6 })
      );
      win.position.set(wx, 3.0, 1.25);
      g.add(win);
    }
  } else if (style === 'mart') {
    const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.3, clearcoat: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    // Checkout counter (North-west)
    const counter = new THREE.Mesh(new THREE.BoxGeometry(CELL * 4.5, 1.35, 1.4), whiteMat);
    counter.position.set(cx - 2.6, 0.68, 2.5 * CELL);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(CELL * 4.7, 0.2, 1.6), blueMat);
    counterTop.position.set(cx - 2.6, 1.42, 2.5 * CELL);
    g.add(counter, counterTop);
    // Stocked merchandise shelves
    const itemColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15];
    for (const [sx, sz] of [[2.8, 5.6 * CELL], [roomW - 2.8, 5.6 * CELL], [roomW - 3.6, 2.4 * CELL]]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 3.2), whiteMat);
      shelf.position.set(sx, 1.15, sz);
      g.add(shelf);
      for (let i = 0; i < 3; i++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.36, 0.6), new THREE.MeshStandardMaterial({ color: itemColors[i % 4] }));
        box.position.set(sx, 0.8 + i * 0.55, sz - 0.8 + i * 0.75);
        g.add(box);
      }
    }
    const signTex = createBuildingSignTexture('POKÉ MART', zone.name, '#1e3a8a', '#2563eb', '#fef08a', '#38bdf8');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(cx, 3.45, 1.25);
    g.add(sign);
  } else if (style === 'lab') {
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.2 });
    const screenMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 });
    // Central Research Desk & glowing monitors
    const desk = new THREE.Mesh(new THREE.BoxGeometry(CELL * 8, 1.25, 1.5), deskMat);
    desk.position.set(cx, 0.62, 2.5 * CELL);
    g.add(desk);
    for (const ox of [-3.2, 0, 3.2]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.25), screenMat);
      mon.position.set(cx + ox, 1.85, 2.3 * CELL);
      g.add(mon);
    }
    // Specimen glowing cylinders in corners
    for (const sx of [2.4, roomW - 2.4]) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 2.8, 14),
        new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 })
      );
      tank.position.set(sx, 1.4, 2.8);
      g.add(tank);
    }
    // Bookshelves along side walls
    for (const [bx, bz] of [[2.2, 6.2 * CELL], [roomW - 2.2, 6.2 * CELL]]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 3.6), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }));
      shelf.position.set(bx, 1.4, bz);
      g.add(shelf);
    }
    const signTex = createBuildingSignTexture("PROF. CEDAR'S LAB", 'National Pokédex Research', '#0c4a6e', '#0284c7', '#f0f9ff', '#38bdf8');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.8), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(cx, 3.45, 1.25);
    g.add(sign);
  } else if (style === 'hotel') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(CELL * 7.6, 1.35, 1.6), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45 }));
    desk.position.set(cx, 0.68, 2.5 * CELL);
    const top = new THREE.Mesh(new THREE.BoxGeometry(CELL * 7.9, 0.18, 1.8), goldMat);
    top.position.set(cx, 1.4, 2.5 * CELL);
    g.add(desk, top);
    for (const [bx, bz] of [[2.8, 7.2 * CELL], [roomW - 2.8, 7.2 * CELL]]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 3.6), new THREE.MeshStandardMaterial({ color: 0x78350f }));
      frame.position.set(bx, 0.33, bz);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 3.3), new THREE.MeshStandardMaterial({ color: 0xfef2f2 }));
      sheet.position.set(bx, 0.72, bz);
      g.add(frame, sheet);
    }
    const signTex = createBuildingSignTexture('GRAND HORIZON HOTEL', 'Trainer Suites & Recovery', '#450a0a', '#991b1b', '#fde047', '#f59e0b');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.9), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(cx, 3.45, 1.25);
    g.add(sign);
  } else {
    // All 8 Elemental Gyms, Highland Dojo, Elite Four Hall & Champion HQ!
    const THEME_MAP: Record<string, { accent: number; start: string; end: string; col: number }> = {
      gym_grass: { accent: 0x22c55e, start: '#14532d', end: '#16a34a', col: 0x92400e },
      gym_emerald: { accent: 0x10b981, start: '#064e3b', end: '#059669', col: 0xe2e8f0 },
      gym_rock: { accent: 0xa855f7, start: '#44403c', end: '#6d28d9', col: 0x78716c },
      gym_electric: { accent: 0xfacc15, start: '#1e293b', end: '#ca8a04', col: 0x334155 },
      gym_water: { accent: 0x38bdf8, start: '#0c4a6e', end: '#0284c7', col: 0xe0f2fe },
      gym_fire: { accent: 0xf97316, start: '#7c2d12', end: '#dc2626', col: 0x451a03 },
      gym_ice: { accent: 0x67e8f9, start: '#083344', end: '#0891b2', col: 0xecfeff },
      gym_flying: { accent: 0x60a5fa, start: '#1e3a8a', end: '#2563eb', col: 0xf8fafc },
      gym_dark: { accent: 0xc084fc, start: '#0f172a', end: '#581c87', col: 0x312e81 },
      dojo: { accent: 0xef4444, start: '#78350f', end: '#b91c1c', col: 0x78350f },
      elite_hall: { accent: 0xf59e0b, start: '#1e1b4b', end: '#b45309', col: 0xe2e8f0 },
      champion_hq: { accent: 0xfacc15, start: '#312e81', end: '#ca8a04', col: 0xf8fafc },
    };
    const tm = THEME_MAP[style] ?? THEME_MAP.gym_grass;
    const isSunleaf = style === 'gym_grass';
    const accentHex = tm.accent;
    const bannerStart = tm.start;
    const bannerEnd = tm.end;

    // Crisp White Painted Stadium Arena Lines & Center Poké Ball Court
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const courtZ = (zone.height * 0.5) * CELL;
    const courtW = CELL * 8.2;
    const courtD = CELL * 4.4;
    const borderN = new THREE.Mesh(new THREE.PlaneGeometry(courtW, 0.22), lineMat);
    borderN.rotation.x = -Math.PI / 2;
    borderN.position.set(cx, 0.04, courtZ - courtD / 2);
    const borderS = borderN.clone();
    borderS.position.set(cx, 0.04, courtZ + courtD / 2);
    const borderW = new THREE.Mesh(new THREE.PlaneGeometry(0.22, courtD), lineMat);
    borderW.rotation.x = -Math.PI / 2;
    borderW.position.set(cx - courtW / 2, 0.04, courtZ);
    const borderE = borderW.clone();
    borderE.position.set(cx + courtW / 2, 0.04, courtZ);
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(courtW, 0.22), lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(cx, 0.04, courtZ);
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.18, 32),
      lineMat
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(cx, 0.045, courtZ);
    g.add(borderN, borderS, borderW, borderE, centerLine, centerRing);

    // Tall Decorative Stadium Columns with glowing elemental rings
    const colGeo = new THREE.CylinderGeometry(0.45, 0.55, wallH - 0.5, 12);
    const colMat = new THREE.MeshPhysicalMaterial({
      color: tm.col,
      roughness: isSunleaf ? 0.65 : 0.25,
      metalness: isSunleaf ? 0.05 : 0.3,
    });
    const ringGlow = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    for (const py of [4.5, 6.5, 8.5, 10.5, 12.5].filter((r) => r < zone.height - 1.5)) {
      for (const px of [2.5, roomW - 2.5]) {
        const col = new THREE.Mesh(colGeo, colMat);
        col.position.set(px, (wallH - 0.5) / 2, py * CELL);
        col.castShadow = true;
        const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 18), ringGlow);
        glowRing.rotation.x = Math.PI / 2;
        glowRing.position.set(px, 2.8, py * CELL);
        g.add(col, glowRing);
      }
    }

    // Leader / Facility Wall Sign Banner on North Wall
    const signTex = createBuildingSignTexture(
      zone.name.toUpperCase(),
      zone.subtitle,
      bannerStart,
      bannerEnd,
      '#fde047',
      '#f8fafc'
    );
    const wallSign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 2.3),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    wallSign.position.set(cx, 3.85, 1.28);
    g.add(wallSign);

    // Floating Elemental Crystal Crest flanking Leader Dais
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 });
    for (const sx of [-4.4, 4.4]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.3, 10), colMat);
      ped.position.set(cx + sx, 0.65, 2.8 * CELL);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), isSunleaf ? goldMat : ringGlow);
      orb.position.set(cx + sx, 2.0, 2.8 * CELL);
      g.add(ped, orb);
    }

    // Hanging vertical Gym Pennants along West/East walls
    const bannerMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.55, side: THREE.DoubleSide });
    for (const bz of [5, 9, 13]) {
      for (const side of [-1, 1]) {
        const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), bannerMat);
        pennant.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        pennant.position.set(side === -1 ? 1.26 : roomW - 1.26, 4.2, bz * CELL);
        g.add(pennant);
      }
    }

    // Sunlit Gym Indoor Trees/Planters in corners
    for (const [tx, tz] of [
      [3.0, 3.0],
      [roomW - 3.0, 3.0],
    ]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 1.0, 10), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }));
      pot.position.set(tx, 0.5, tz);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.65 }));
      crown.position.set(tx, 1.9, tz);
      crown.castShadow = true;
      g.add(pot, crown);
    }
  }

  return g;
}


