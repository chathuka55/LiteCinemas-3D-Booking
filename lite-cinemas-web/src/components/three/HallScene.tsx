'use client';
// The 3D hall: Blender exports in /public/models, rendered with React Three Fiber.
// - cinema_shell.glb : hall + curved SCREEN mesh (UV 0..1) + couple-box partitions
// - seat.glb         : one seat (node SEAT) + end armrest (node SEAT_END), drawn as InstancedMesh
// - seats.json       : every seat's position / eye point / look-at (three.js coordinates)
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { useBooking } from '@/lib/client/store';
import type { HallLayout } from '@/lib/types';
import { getScreenVideo } from '@/lib/client/screenVideo';

const SHELL = '/models/cinema_shell.glb';
const SEAT = '/models/seat.glb';
const OVERVIEW = { pos: new THREE.Vector3(5.2, 5.0, -16.2), target: new THREE.Vector3(-0.8, 1.2, -5.0) };

const C_FREE = new THREE.Color(1, 1, 1);
const C_TAKEN = new THREE.Color(0.28, 0.28, 0.32);
const C_SEL = new THREE.Color(0.45, 1.6, 0.7);
const C_HELD = new THREE.Color(1.4, 0.9, 0.3);

/** Animated placeholder film, replaced by a VideoTexture when a trailer is loaded. */
function useScreenTexture(trailerUrl: string | null) {
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 432; return c; }, []);
  const canvasTex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; }, [canvas]);
  const video = useMemo(() => getScreenVideo(), []);
  const videoTex = useMemo(() => { const t = new THREE.VideoTexture(video); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; }, [video]);
  const playing = useRef(false);
  useEffect(() => {
    playing.current = false;
    if (!trailerUrl) { video.pause(); return; }
    video.src = trailerUrl;
    video.play().then(() => { playing.current = true; }).catch(() => { playing.current = false; });
  }, [trailerUrl, video]);
  useFrame(({ clock }) => {
    if (playing.current) return;
    const t = clock.elapsedTime * 1000, sx = canvas.getContext('2d')!;
    const g = sx.createLinearGradient(0, 0, 0, canvas.height); g.addColorStop(0, '#f4dcbc'); g.addColorStop(0.6, '#ebc69c'); g.addColorStop(1, '#b98552');
    sx.fillStyle = g; sx.fillRect(0, 0, canvas.width, canvas.height);
    for (let k = 0; k < 3; k++) {
      sx.beginPath(); sx.moveTo(0, canvas.height);
      for (let x = 0; x <= canvas.width; x += 8) sx.lineTo(x, canvas.height * (0.58 + k * 0.12) + Math.sin(x * 0.006 + k * 2 + t * 0.00012 * (k + 1)) * 26 * (1 + k * 0.4));
      sx.lineTo(canvas.width, canvas.height); sx.closePath(); sx.fillStyle = ['#dcab76', '#c98f57', '#a86c3c'][k]; sx.fill();
    }
    sx.fillStyle = '#2a1a10'; sx.fillRect((t * 0.02) % (canvas.width + 40) - 20, canvas.height * 0.6 - 22, 4, 18);
    sx.fillStyle = 'rgba(255,255,255,.9)'; sx.font = '600 30px Oswald, Impact, sans-serif'; sx.textAlign = 'center'; sx.fillText('LITE CINEMAS', canvas.width / 2, 52);
    canvasTex.needsUpdate = true;
  });
  return { canvasTex, videoTex, playing, video };
}

function Hall({ hall }: { hall: HallLayout }) {
  const shell = useGLTF(SHELL);
  const seat = useGLTF(SEAT);
  const trailerUrl = useBooking(s => s.trailerUrl);
  const { canvasTex, videoTex, playing } = useScreenTexture(trailerUrl);
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ map: canvasTex, toneMapped: false }), [canvasTex]);

  // swap the screen material in the shell
  useLayoutEffect(() => {
    shell.scene.traverse(o => { if ((o as THREE.Mesh).isMesh && o.name.startsWith('SCREEN')) (o as THREE.Mesh).material = screenMat; });
  }, [shell, screenMat]);
  useFrame(() => { const want = playing.current ? videoTex : canvasTex; if (screenMat.map !== want) { screenMat.map = want; screenMat.needsUpdate = true; } });

  // instanced seats (one InstancedMesh per seat primitive)
  const { seatMeshes, endMeshes } = useMemo(() => {
    const m = new THREE.Matrix4();
    const build = (node: THREE.Object3D | undefined, positions: [number, number, number][], colored: boolean) => {
      const out: THREE.InstancedMesh[] = [];
      if (!node) return out;
      node.position.set(0, 0, 0); node.updateMatrixWorld(true);
      node.traverse(o => {
        const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
        const mat = (mesh.material as THREE.MeshPhysicalMaterial).clone();
        if (mat.sheen > 0) { mat.sheenColor.multiplyScalar(0.35); mat.sheenRoughness = 0.6; }   // three's sheen is stronger than Blender's
        const im = new THREE.InstancedMesh(mesh.geometry, mat, positions.length);
        const local = mesh.matrixWorld.clone();
        positions.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]).multiply(local); im.setMatrixAt(i, m); if (colored) im.setColorAt(i, C_FREE); });
        out.push(im);
      });
      return out;
    };
    return {
      seatMeshes: build(seat.scene.getObjectByName('SEAT'), hall.seats.map(s => s.position), true),
      endMeshes: build(seat.scene.getObjectByName('SEAT_END'), hall.seatEnds, false),
    };
  }, [seat, hall]);

  // recolour seats when selection / availability changes
  const selection = useBooking(s => s.selection);
  const status = useBooking(s => s.status);
  useEffect(() => {
    const booked = new Set(status.booked), held = new Set(status.held), mine = new Set(status.heldByYou);
    hall.seats.forEach((s, i) => {
      const c = selection[s.id] ? C_SEL : mine.has(s.id) ? C_HELD : booked.has(s.id) || held.has(s.id) ? C_TAKEN : C_FREE;
      seatMeshes.forEach(im => im.setColorAt(i, c));
    });
    seatMeshes.forEach(im => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }, [selection, status, hall, seatMeshes]);

  // soft projector beam from the booth port to the screen
  const beam = useMemo(() => {
    if (!hall.projectorLens) return null;
    const L0 = new THREE.Vector3(...hall.projectorLens), C = new THREE.Vector3(...hall.screen.center);
    const hw = hall.screen.width / 2, hh = hall.screen.height / 2, z = C.z + 0.35;
    const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => new THREE.Vector3(C.x + x, C.y + y, z));
    const pos: number[] = [];
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; pos.push(L0.x, L0.y, L0.z, a.x, a.y, a.z, b.x, b.y, b.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xaec4ff, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  }, [hall]);

  return (
    <group>
      <primitive object={shell.scene} />
      {seatMeshes.map((im, i) => <primitive key={`s${i}`} object={im} />)}
      {endMeshes.map((im, i) => <primitive key={`e${i}`} object={im} />)}
      {beam && <primitive object={beam} />}
    </group>
  );
}

function Lights() {
  const spots = useMemo(() => {
    const out: { pos: [number, number, number]; target: THREE.Object3D }[] = [];
    for (const x of [-6.9, 6.9]) for (const z of [-2.4, -5.6, -8.8, -12, -15.2, -18]) {
      const t = new THREE.Object3D(); t.position.set(x * 0.8, 0, z); out.push({ pos: [x, 2.75, z], target: t });
    }
    return out;
  }, []);
  return (
    <>
      <hemisphereLight args={[0x9ab6ff, 0x220a0c, 0.6]} />
      <ambientLight color={0x3050a0} intensity={0.3} />
      {[-3, -7.5, -12, -15.5, -18.4].map(z => <pointLight key={z} color={0x7fa0ff} intensity={6} distance={14} decay={1.6} position={[0, 6.2, z]} />)}
      {[-6.5, 6.5].flatMap(x => [-4, -10, -15].map(z => <pointLight key={`${x}${z}`} color={0xff2010} intensity={3} distance={6} decay={2} position={[x, 3.5, z]} />))}
      {spots.map((s, i) => (
        <group key={i}><primitive object={s.target} /><spotLight color={0xffe2b8} intensity={6} distance={7} angle={0.9} penumbra={0.6} decay={1.6} position={s.pos} target={s.target} /></group>
      ))}
      <pointLight color={0xc8d6ff} intensity={16} distance={22} decay={1.4} position={[0, 4, -2.8]} />
    </>
  );
}

/** GSAP-driven camera fly-to + drag-to-look. */
function CameraRig({ hall }: { hall: HallLayout | null }) {
  const { camera, gl } = useThree();
  const view = useBooking(s => s.view), nonce = useBooking(s => s.viewNonce);
  const target = useRef(OVERVIEW.target.clone());
  const look = useRef({ yaw: 0, pitch: 0, dragging: false, x: 0, y: 0 });
  const dir = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!hall) return;
    let pos = OVERVIEW.pos, tgt = OVERVIEW.target;
    const screen = new THREE.Vector3(...hall.screen.center);
    if (view.kind === 'seat') { const s = hall.seats.find(x => x.id === view.seatId); if (s) { pos = new THREE.Vector3(...s.eye); tgt = screen; } }
    if (view.kind === 'entrance' && hall.entrance) { const d = new THREE.Vector3(...hall.entrance.door); pos = new THREE.Vector3(d.x, d.y + 1.6, d.z + 0.4); tgt = new THREE.Vector3(d.x, d.y + 1.6, d.z + 8); }
    const p0 = camera.position.clone(), t0 = target.current.clone(), state = { k: 0 };
    look.current.yaw = 0; look.current.pitch = 0;
    const tween = gsap.to(state, {
      k: 1, duration: 1.7, ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.lerpVectors(p0, pos, state.k); camera.position.y += Math.sin(Math.PI * state.k) * 1.0;
        target.current.lerpVectors(t0, tgt, state.k);
      },
    });
    return () => { tween.kill(); };
  }, [nonce, hall, view, camera]);

  useEffect(() => {
    const el = gl.domElement, L = look.current;
    const down = (e: PointerEvent) => { L.dragging = true; L.x = e.clientX; L.y = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; };
    const move = (e: PointerEvent) => {
      if (!L.dragging) return;
      L.yaw = Math.max(-1.3, Math.min(1.3, L.yaw + (e.clientX - L.x) * 0.004));
      L.pitch = Math.max(-0.7, Math.min(0.7, L.pitch + (e.clientY - L.y) * 0.004));
      L.x = e.clientX; L.y = e.clientY;
    };
    const up = () => { L.dragging = false; el.style.cursor = 'grab'; };
    el.style.cursor = 'grab'; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, [gl]);

  useFrame(() => {
    const L = look.current;
    if (!L.dragging) { L.yaw *= 0.995; L.pitch *= 0.995; }
    dir.subVectors(target.current, camera.position).normalize();
    const y = Math.atan2(dir.x, dir.z) + L.yaw, p = Math.max(-1.2, Math.min(1.2, Math.asin(dir.y) + L.pitch));
    camera.lookAt(camera.position.x + Math.sin(y) * Math.cos(p), camera.position.y + Math.sin(p), camera.position.z + Math.cos(y) * Math.cos(p));
  });
  return null;
}

export default function HallScene() {
  const hall = useBooking(s => s.hall);
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
      camera={{ fov: 60, near: 0.05, far: 100, position: OVERVIEW.pos.toArray() }}
      onCreated={({ camera }) => camera.lookAt(OVERVIEW.target)}
    >
      <color attach="background" args={['#05060a']} />
      <Lights />
      <Suspense fallback={null}>{hall && <Hall hall={hall} />}</Suspense>
      <CameraRig hall={hall} />
    </Canvas>
  );
}

useGLTF.preload(SHELL);
useGLTF.preload(SEAT);
