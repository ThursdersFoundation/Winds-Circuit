import * as THREE from 'three';
import type {
  PlacedComponent3D,
  UniverseComponentSpec,
} from '../../engines/universeGraph';

const BAND_COLORS = [
  '#111827', // 0 black
  '#78350f', // 1 brown
  '#dc2626', // 2 red
  '#ea580c', // 3 orange
  '#eab308', // 4 yellow
  '#16a34a', // 5 green
  '#2563eb', // 6 blue
  '#7c3aed', // 7 violet
  '#64748b', // 8 grey
  '#f8fafc', // 9 white
];

function getResistorBandColors(ohms: number): [string, string, string, string] {
  const safe = Math.max(1, Math.round(ohms));
  const str = String(safe);
  const d1 = Number(str[0] ?? 1);
  const d2 = Number(str[1] ?? 0);
  const mult = Math.min(7, Math.max(0, str.length - 2));
  return [
    BAND_COLORS[d1] ?? '#dc2626',
    BAND_COLORS[d2] ?? '#dc2626',
    BAND_COLORS[mult] ?? '#78350f',
    '#d97706', // gold tolerance band
  ];
}

function createResistorTexture(ohms: number, bodyHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 256, 64);

  const [b1, b2, b3, b4] = getResistorBandColors(ohms);
  ctx.fillStyle = b1;
  ctx.fillRect(48, 0, 20, 64);
  ctx.fillStyle = b2;
  ctx.fillRect(88, 0, 20, 64);
  ctx.fillStyle = b3;
  ctx.fillRect(128, 0, 20, 64);
  ctx.fillStyle = b4;
  ctx.fillRect(184, 0, 18, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSilkscreenTexture(
  bgHex: string,
  title: string,
  subtitle: string,
  accentHex = '#e2e8f0',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle PCB trace lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(24, 30 + i * 38);
    ctx.lineTo(140, 30 + i * 38);
    ctx.lineTo(175, 50 + i * 32);
    ctx.lineTo(480, 50 + i * 32);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(title, 28, 128);
  ctx.fillStyle = accentHex;
  ctx.font = '22px monospace';
  ctx.fillText(subtitle, 28, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBreadboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 1024, 384);

  // Power bus stripes
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(28, 22, 968, 5);
  ctx.fillRect(28, 344, 968, 5);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(28, 66, 968, 5);
  ctx.fillRect(28, 300, 968, 5);

  // Central trench
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(20, 178, 984, 28);

  // Socket holes
  ctx.fillStyle = '#1e293b';
  for (let col = 0; col < 50; col++) {
    const x = 38 + col * 19.2;
    // Top & bottom power rails
    if (col % 6 !== 5) {
      ctx.fillRect(x, 36, 7, 7);
      ctx.fillRect(x, 52, 7, 7);
      ctx.fillRect(x, 314, 7, 7);
      ctx.fillRect(x, 330, 7, 7);
    }
    // 5+5 tie rows
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(x, 88 + r * 16, 7, 7);
      ctx.fillRect(x, 218 + r * 16, 7, 7);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SHARED_METAL_MAT = new THREE.MeshStandardMaterial({
  color: 0xd1d5db,
  metalness: 0.88,
  roughness: 0.22,
});

const SHARED_GOLD_MAT = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  metalness: 0.9,
  roughness: 0.2,
});

const SHARED_COPPER_MAT = new THREE.MeshStandardMaterial({
  color: 0xc26d38,
  metalness: 0.85,
  roughness: 0.26,
});

const SHARED_BLACK_PLASTIC = new THREE.MeshStandardMaterial({
  color: 0x111827,
  metalness: 0.1,
  roughness: 0.55,
});

function addShadowProps(obj: THREE.Object3D) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function addPinHeadersRow(
  group: THREE.Group,
  count: number,
  startX: number,
  y: number,
  z: number,
  spacing = 0.22,
  female = true,
) {
  const headerLen = count * spacing + 0.12;
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(headerLen, female ? 0.22 : 0.08, 0.2),
    SHARED_BLACK_PLASTIC,
  );
  housing.position.set(startX + (count - 1) * spacing * 0.5, y, z);
  group.add(housing);

  for (let i = 0; i < count; i++) {
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, female ? 0.24 : 0.26, 0.06),
      SHARED_GOLD_MAT,
    );
    pin.position.set(startX + i * spacing, y + (female ? 0.02 : 0.08), z);
    group.add(pin);
  }
}

export interface BuiltComponent3D {
  group: THREE.Group;
  ledDomeMat?: THREE.MeshStandardMaterial;
  rotorMesh?: THREE.Object3D;
  hornMesh?: THREE.Object3D;
  switchLever?: THREE.Object3D;
  selectionRing: THREE.Mesh;
  pinMarkers: Map<string, THREE.Mesh>;
}

export function buildComponentMesh3D(
  comp: PlacedComponent3D,
  spec: UniverseComponentSpec,
): BuiltComponent3D {
  const group = new THREE.Group();
  group.name = comp.instanceId;
  group.userData.instanceId = comp.instanceId;

  let ledDomeMat: THREE.MeshStandardMaterial | undefined;
  let rotorMesh: THREE.Object3D | undefined;
  let hornMesh: THREE.Object3D | undefined;
  let switchLever: THREE.Object3D | undefined;

  const typeId = comp.typeId;

  // ==================== PASSIVES ====================
  if (typeId === 'resistor_axial' || typeId === 'pcb_smd_pack') {
    const tex = createResistorTexture(comp.props.value || 220, spec.defaultColor);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.78, 16),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
    );
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.28, 0);
    group.add(body);

    for (const dir of [-1, 1]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: spec.defaultColor, roughness: 0.45 }),
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.set(dir * 0.4, 0.28, 0);
      group.add(cap);

      const hLead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8), SHARED_METAL_MAT);
      hLead.rotation.z = Math.PI / 2;
      hLead.position.set(dir * 0.7, 0.28, 0);
      group.add(hLead);

      const vLead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), SHARED_METAL_MAT);
      vLead.position.set(dir * 0.95, 0.14, 0);
      group.add(vLead);
    }
  } else if (typeId === 'cap_electrolytic') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.95, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.2 }),
    );
    can.position.set(0, 0.62, 0);
    group.add(can);

    const topMetal = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), SHARED_METAL_MAT);
    topMetal.position.set(0, 1.1, 0);
    group.add(topMetal);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.88, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
    );
    stripe.position.set(0.28, 0.62, 0);
    group.add(stripe);

    for (const x of [-0.18, 0.18]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), SHARED_METAL_MAT);
      lead.position.set(x, 0.1, 0);
      group.add(lead);
    }
  } else if (typeId === 'cap_ceramic' || typeId === 'cap_tantalum' || typeId === 'sensor_ldr') {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18),
      new THREE.MeshStandardMaterial({ color: spec.defaultColor, roughness: 0.4 }),
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0.48, 0);
    group.add(disc);
    for (const x of [-0.18, 0.18]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8), SHARED_METAL_MAT);
      lead.position.set(x, 0.15, 0);
      group.add(lead);
    }
  } else if (typeId === 'inductor_toroid') {
    const core = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.14, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
    );
    core.position.set(0, 0.52, 0);
    group.add(core);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 12), SHARED_COPPER_MAT);
      turn.position.set(Math.cos(a) * 0.36, 0.52 + Math.sin(a) * 0.36, 0);
      turn.rotation.y = a;
      group.add(turn);
    }
    for (const x of [-0.45, 0.45]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), SHARED_COPPER_MAT);
      lead.position.set(x, 0.14, 0.25);
      group.add(lead);
    }
  } else if (typeId === 'transformer') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.2), SHARED_METAL_MAT);
    frame.position.set(0, 0.68, 0);
    group.add(frame);
    const coil = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.36), SHARED_COPPER_MAT);
    coil.position.set(0, 0.68, 0);
    group.add(coil);
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(1.27, 0.72, 1.38),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }),
    );
    tape.position.set(0, 0.68, 0);
    group.add(tape);
  } else if (typeId === 'potentiometer' || typeId === 'trimmer') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.42, 20),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }),
    );
    base.position.set(0, 0.28, 0);
    group.add(base);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16), SHARED_GOLD_MAT);
    collar.position.set(0, 0.58, 0);
    group.add(collar);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.55, 14), SHARED_METAL_MAT);
    shaft.position.set(0, 0.92, 0);
    group.add(shaft);
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.1, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
    );
    marker.position.set(0, 1.18, 0);
    marker.rotation.y = ((comp.props.wiper ?? 0.5) - 0.5) * 4.2;
    group.add(marker);
    for (const x of [-0.36, 0, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.25), SHARED_METAL_MAT);
      leg.position.set(x, 0.12, 0.52);
      group.add(leg);
    }
  } else if (typeId === 'fuse_glass' || typeId === 'crystal_osc') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.9, 16),
      typeId === 'fuse_glass'
        ? new THREE.MeshStandardMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.55, roughness: 0.15 })
        : SHARED_METAL_MAT,
    );
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.25, 0);
    group.add(body);
    for (const dir of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 16), SHARED_METAL_MAT);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(dir * 0.45, 0.25, 0);
      group.add(cap);
    }

  // ==================== SEMICONDUCTORS ====================
  } else if (typeId === 'diode_std' || typeId === 'diode_zener' || typeId === 'diode_schottky') {
    const bodyColor = typeId === 'diode_zener' ? 0xf97316 : 0x111827;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.72, 14),
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4 }),
    );
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.26, 0);
    group.add(body);

    const cathodeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.12, 14), SHARED_METAL_MAT);
    cathodeBand.rotation.z = Math.PI / 2;
    cathodeBand.position.set(0.22, 0.26, 0);
    group.add(cathodeBand);

    for (const dir of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 8), SHARED_METAL_MAT);
      h.rotation.z = Math.PI / 2;
      h.position.set(dir * 0.65, 0.26, 0);
      group.add(h);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), SHARED_METAL_MAT);
      v.position.set(dir * 0.94, 0.13, 0);
      group.add(v);
    }
  } else if (typeId === 'led_5mm') {
    const ledColor = new THREE.Color(comp.props.color || spec.defaultColor || '#ef4444');
    ledDomeMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.05,
    });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), ledDomeMat);
    rim.position.set(0, 0.38, 0);
    group.add(rim);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 20), ledDomeMat);
    shaft.position.set(0, 0.66, 0);
    group.add(shaft);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), ledDomeMat);
    dome.position.set(0, 0.88, 0);
    group.add(dome);

    // Anode & Cathode legs
    const anodeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8), SHARED_METAL_MAT);
    anodeLeg.position.set(-0.16, 0.18, 0);
    group.add(anodeLeg);
    const cathodeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 8), SHARED_METAL_MAT);
    cathodeLeg.position.set(0.16, 0.16, 0);
    group.add(cathodeLeg);
  } else if (typeId === 'bjt_npn' || typeId === 'mosfet_n' || typeId === 'igbt_module' || typeId === 'reg_7805') {
    const isHeatsink = typeId !== 'bjt_npn';
    const pkg = new THREE.Mesh(
      new THREE.BoxGeometry(isHeatsink ? 0.82 : 0.45, isHeatsink ? 0.72 : 0.48, isHeatsink ? 0.32 : 0.32),
      SHARED_BLACK_PLASTIC,
    );
    pkg.position.set(0, 0.56, 0);
    group.add(pkg);
    if (isHeatsink) {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.1), SHARED_METAL_MAT);
      tab.position.set(0, 1.05, -0.11);
      group.add(tab);
    }
    for (const x of [-0.26, 0, 0.26]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), SHARED_METAL_MAT);
      leg.position.set(x, 0.14, 0);
      group.add(leg);
    }
  } else if (typeId === 'opamp_lm358' || typeId === 'ic_555' || typeId === 'logic_74hc08') {
    const len = typeId === 'logic_74hc08' ? 1.7 : 1.05;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.26, 0.65),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture('#111827', spec.shortName, spec.packageName, '#94a3b8'),
        roughness: 0.45,
      }),
    );
    body.position.set(0, 0.24, 0);
    group.add(body);
    const pinCount = typeId === 'logic_74hc08' ? 7 : 4;
    for (let i = 0; i < pinCount; i++) {
      const x = -len * 0.4 + (i / Math.max(1, pinCount - 1)) * (len * 0.8);
      for (const z of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), SHARED_METAL_MAT);
        leg.position.set(x, 0.11, z);
        group.add(leg);
      }
    }

  // ==================== MICROCONTROLLERS ====================
  } else if (typeId.startsWith('mcu_')) {
    const isMega = typeId === 'mcu_mega';
    const isCompact = typeId === 'mcu_nano' || typeId === 'mcu_pico' || typeId === 'mcu_stm32' || typeId === 'mcu_esp32_wroom';
    const w = isMega ? 6.8 : isCompact ? 3.4 : 4.8;
    const d = isCompact ? 1.9 : 3.7;
    const pcbTex = createSilkscreenTexture(spec.defaultColor, spec.shortName, spec.voltageRating, '#38bdf8');
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.16, d),
      new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.4, metalness: 0.1 }),
    );
    pcb.position.set(0, 0.18, 0);
    group.add(pcb);

    // USB Receptacle
    const usbW = typeId === 'mcu_uno' || typeId === 'mcu_mega' ? 0.95 : 0.65;
    const usbH = typeId === 'mcu_uno' || typeId === 'mcu_mega' ? 0.72 : 0.32;
    const usbD = typeId === 'mcu_uno' || typeId === 'mcu_mega' ? 0.9 : 0.55;
    const usb = new THREE.Mesh(new THREE.BoxGeometry(usbD, usbH, usbW), SHARED_METAL_MAT);
    usb.position.set(-w / 2 + usbD / 2 - 0.1, 0.26 + usbH / 2, -d * 0.18);
    group.add(usb);

    // DC Barrel Jack on Uno/Mega
    if (typeId === 'mcu_uno' || typeId === 'mcu_mega' || typeId === 'mcu_leonardo') {
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.75), SHARED_BLACK_PLASTIC);
      jack.position.set(-w / 2 + 0.4, 0.55, d * 0.25);
      group.add(jack);
    }

    // RF Shield on ESP boards
    if (typeId.includes('esp')) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.15), SHARED_METAL_MAT);
      shield.position.set(w * 0.22, 0.38, 0);
      group.add(shield);
    } else {
      // Silicon MCU package
      const chip = new THREE.Mesh(new THREE.BoxGeometry(isCompact ? 0.65 : 1.8, 0.22, 0.65), SHARED_BLACK_PLASTIC);
      chip.position.set(0.35, 0.35, 0.15);
      group.add(chip);
    }

    // Pin header rows
    const headerCount = isCompact ? 10 : 14;
    addPinHeadersRow(group, headerCount, -w * 0.34, 0.36, -d / 2 + 0.18, 0.26, !isCompact);
    addPinHeadersRow(group, headerCount, -w * 0.34, 0.36, d / 2 - 0.18, 0.26, !isCompact);

    // Reset button
    const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.34), SHARED_METAL_MAT);
    btnBase.position.set(-w * 0.32, 0.3, -d * 0.35);
    group.add(btnBase);
    const btnCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
    );
    btnCap.position.set(-w * 0.32, 0.4, -d * 0.35);
    group.add(btnCap);

    // Onboard D13 / Power LED
    const onLedMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.85,
    });
    const onLed = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.1), onLedMat);
    onLed.position.set(0.4, 0.3, -0.5);
    group.add(onLed);

  // ==================== PCB & CONNECTORS ====================
  } else if (typeId === 'pcb_single' || typeId === 'pcb_double' || typeId === 'pcb_multi' || typeId === 'proto_perfboard') {
    const tex = createSilkscreenTexture(spec.defaultColor, spec.shortName, spec.packageName, '#fbbf24');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.16, 4.8),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }),
    );
    board.position.set(0, 0.14, 0);
    group.add(board);
    for (const [hx, hz] of [
      [-3.0, -2.0],
      [3.0, -2.0],
      [-3.0, 2.0],
      [3.0, 2.0],
    ]) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.19, 14), SHARED_GOLD_MAT);
      hole.position.set(hx, 0.14, hz);
      group.add(hole);
    }
  } else if (typeId === 'conn_pin_header') {
    addPinHeadersRow(group, 6, -0.6, 0.12, 0, 0.24, false);
  } else if (typeId === 'conn_terminal_2p') {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }),
    );
    blk.position.set(0, 0.38, 0);
    group.add(blk);
    for (const x of [-0.24, 0.24]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), SHARED_METAL_MAT);
      screw.position.set(x, 0.76, 0);
      group.add(screw);
    }
  } else if (typeId === 'conn_usb_c' || typeId === 'conn_dc_jack' || typeId === 'pcb_test_point' || typeId === 'pcb_mounting_hole' || typeId === 'pcb_tht_socket') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.12, 1.2),
      new THREE.MeshStandardMaterial({ color: spec.defaultColor, roughness: 0.45 }),
    );
    pcb.position.set(0, 0.08, 0);
    group.add(pcb);
    const conn = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.7), SHARED_METAL_MAT);
    conn.position.set(0, 0.35, -0.15);
    group.add(conn);

  // ==================== SENSORS & IOT ====================
  } else if (typeId === 'sensor_hcsr04') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.14, 1.3),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture('#1d4ed8', 'HC-SR04', '40kHz SONAR', '#93c5fd'),
        roughness: 0.4,
      }),
    );
    pcb.position.set(0, 0.42, 0);
    group.add(pcb);

    for (const x of [-0.72, 0.72]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.72, 24), SHARED_METAL_MAT);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(x, 0.65, -0.38);
      group.add(barrel);

      const innerMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.74, 20),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
      );
      innerMesh.rotation.x = Math.PI / 2;
      innerMesh.position.set(x, 0.65, -0.38);
      group.add(innerMesh);
    }
    addPinHeadersRow(group, 4, -0.38, 0.15, 0.65, 0.25, false);
  } else if (typeId === 'sensor_pir') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.14, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 }),
    );
    pcb.position.set(0, 0.16, 0);
    group.add(pcb);
    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.75, 1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
    );
    dome.position.set(0, 0.55, 0);
    group.add(dome);
    addPinHeadersRow(group, 3, -0.25, 0.16, 0.95, 0.25, false);
  } else if (typeId === 'sensor_mq2') {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.14, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }),
    );
    pcb.position.set(0, 0.14, 0);
    group.add(pcb);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.48, 0.85, 20),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 }),
    );
    cap.position.set(0, 0.64, -0.1);
    group.add(cap);
    addPinHeadersRow(group, 4, -0.36, 0.15, 0.6, 0.24, false);
  } else if (typeId.startsWith('sensor_')) {
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.14, 1.4),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture(spec.defaultColor, spec.shortName, spec.voltageRating, '#f8fafc'),
        roughness: 0.4,
      }),
    );
    pcb.position.set(0, 0.14, 0);
    group.add(pcb);
    const moduleTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.45, 0.75),
      new THREE.MeshStandardMaterial({ color: spec.defaultColor, roughness: 0.45 }),
    );
    moduleTop.position.set(0, 0.44, -0.1);
    group.add(moduleTop);
    addPinHeadersRow(group, 4, -0.36, 0.14, 0.55, 0.24, false);

  // ==================== POWER & ACTUATORS ====================
  } else if (typeId === 'pwr_dc_supply' || typeId === 'pwr_ac_source' || typeId === 'pwr_vsource' || typeId === 'pwr_isource' || typeId === 'pwr_supply_mb102') {
    const bodyTex = createSilkscreenTexture(
      '#1e293b',
      `${comp.props.value} ${spec.unit}`,
      spec.shortName,
      '#22d3ee',
    );
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.35, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
    );
    chassis.position.set(0, 0.7, 0);
    group.add(chassis);

    const faceplate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.15),
      new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.35 }),
    );
    faceplate.position.set(0, 0.72, 0.96);
    group.add(faceplate);

    const redPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.32, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }),
    );
    redPost.rotation.x = Math.PI / 2;
    redPost.position.set(-0.6, 0.35, 1.08);
    group.add(redPost);

    const blkPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.32, 14),
      SHARED_BLACK_PLASTIC,
    );
    blkPost.rotation.x = Math.PI / 2;
    blkPost.position.set(0.6, 0.35, 1.08);
    group.add(blkPost);
  } else if (typeId === 'pwr_battery_9v') {
    const bat = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.2, 0.95),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture('#1e293b', '9V ALKALINE', 'WINDS POWER', '#f59e0b'),
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    bat.position.set(0, 1.12, 0);
    group.add(bat);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.95), SHARED_GOLD_MAT);
    crown.position.set(0, 2.02, 0);
    group.add(crown);
    for (const x of [-0.35, 0.35]) {
      const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 12), SHARED_METAL_MAT);
      snap.position.set(x, 2.3, 0);
      group.add(snap);
    }
  } else if (typeId === 'ctrl_switch' || typeId === 'ctrl_button' || typeId === 'pwr_breaker') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.34, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
    );
    base.position.set(0, 0.2, 0);
    group.add(base);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 6), SHARED_METAL_MAT);
    nut.position.set(0, 0.46, 0);
    group.add(nut);

    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0.5, 0);
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.58, 12), SHARED_METAL_MAT);
    bat.position.set(0, 0.28, 0);
    leverPivot.add(bat);
    leverPivot.rotation.z = comp.props.closed === false ? 0.55 : -0.55;
    switchLever = leverPivot;
    group.add(leverPivot);
  } else if (typeId === 'act_dc_motor' || typeId === 'act_stepper') {
    const isStepper = typeId === 'act_stepper';
    const body = isStepper
      ? new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.0), SHARED_BLACK_PLASTIC)
      : new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 24), SHARED_METAL_MAT);
    if (!isStepper) body.rotation.x = Math.PI / 2;
    body.position.set(0, isStepper ? 1.05 : 0.72, 0);
    group.add(body);

    const endCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(0, isStepper ? 1.05 : 0.72, 1.0);
    group.add(endCap);

    // Rotating rotor shaft + 3-blade propeller
    const rotorPivot = new THREE.Group();
    rotorPivot.position.set(0, isStepper ? 1.05 : 0.72, -1.25);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 12), SHARED_METAL_MAT);
    shaft.rotation.x = Math.PI / 2;
    rotorPivot.add(shaft);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 }),
    );
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 0, -0.25);
    rotorPivot.add(hub);

    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.75, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }),
      );
      const angle = (b / 3) * Math.PI * 2;
      blade.position.set(Math.sin(angle) * 0.4, Math.cos(angle) * 0.4, -0.25);
      blade.rotation.z = -angle;
      rotorPivot.add(blade);
    }
    rotorMesh = rotorPivot;
    group.add(rotorPivot);
  } else if (typeId === 'act_servo') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.35, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, transparent: true, opacity: 0.92 }),
    );
    body.position.set(0, 0.68, 0);
    group.add(body);
    const hornPivot = new THREE.Group();
    hornPivot.position.set(0.32, 1.46, 0);
    const horn = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.12, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
    );
    horn.position.set(0.25, 0, 0);
    hornPivot.add(horn);
    hornMesh = hornPivot;
    group.add(hornPivot);
  } else if (typeId === 'pwr_relay' || typeId === 'pwr_contactor') {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.15, 1.25),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture(spec.defaultColor, spec.shortName, spec.voltageRating, '#f8fafc'),
        roughness: 0.35,
      }),
    );
    cube.position.set(0, 0.6, 0);
    group.add(cube);

  // ==================== PROTOTYPING ====================
  } else if (typeId === 'proto_breadboard') {
    const bbTex = createBreadboardTexture();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.45, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }),
    );
    body.position.set(0, 0.225, 0);
    group.add(body);

    const topPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(8.65, 3.28),
      new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.5 }),
    );
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(0, 0.455, 0);
    group.add(topPlate);
  } else {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.6, 1.0),
      new THREE.MeshStandardMaterial({
        map: createSilkscreenTexture(spec.defaultColor, spec.shortName, spec.packageName),
        roughness: 0.45,
      }),
    );
    box.position.set(0, 0.32, 0);
    group.add(box);
  }

  // Interactive pin terminal markers for click-to-wire
  const pinMarkers = new Map<string, THREE.Mesh>();
  const pinGeo = new THREE.SphereGeometry(0.14, 12, 10);

  for (const pin of spec.pins) {
    const roleColor =
      pin.role === 'power'
        ? 0xef4444
        : pin.role === 'ground'
        ? 0x334155
        : pin.role === 'signal'
        ? 0xeab308
        : 0x3b82f6;
    const pinMat = new THREE.MeshStandardMaterial({
      color: roleColor,
      emissive: roleColor,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    });
    const marker = new THREE.Mesh(pinGeo, pinMat);
    marker.position.set(pin.localPos[0], pin.localPos[1] + 0.14, pin.localPos[2]);
    marker.userData.pinMeta = {
      instanceId: comp.instanceId,
      pinId: pin.id,
      label: pin.label,
      role: pin.role,
    };
    pinMarkers.set(pin.id, marker);
    group.add(marker);
  }

  // Subtle selection highlight ring grounded at y=0.02
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  box.getSize(size);
  const ringRadius = Math.max(1.1, Math.max(size.x, size.z) * 0.58);
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius, ringRadius + 0.12, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.set(0, 0.03, 0);
  selectionRing.visible = false;
  group.add(selectionRing);

  group.position.set(comp.position[0], comp.position[1], comp.position[2]);
  group.rotation.y = (comp.rotationYDeg * Math.PI) / 180;
  group.scale.setScalar(comp.scale);
  addShadowProps(group);

  return {
    group,
    ledDomeMat,
    rotorMesh,
    hornMesh,
    switchLever,
    selectionRing,
    pinMarkers,
  };
}

export function buildWireTube3D(
  start: THREE.Vector3,
  end: THREE.Vector3,
  hexColor: string,
  wireId: string,
): THREE.Mesh {
  const dist = start.distanceTo(end);
  const archHeight = Math.min(2.2, Math.max(0.55, dist * 0.28));
  const mid1 = start.clone().lerp(end, 0.25);
  mid1.y += archHeight;
  const mid2 = start.clone().lerp(end, 0.75);
  mid2.y += archHeight;

  const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.065, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hexColor),
    roughness: 0.42,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.userData.wireId = wireId;
  return mesh;
}
