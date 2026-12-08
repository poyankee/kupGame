/**
 * Kamera: serbest döndürme (perspektif) + hazır görünümler (ortografik).
 *
 * Hazır görünüme geçerken 600 ms boyunca kamera hedef yöne döner ve aynı anda görüş açısı daralır
 * (dolly zoom: hedefteki görüntü boyu sabit kalır). Animasyon bitince gerçek ortografik kameraya
 * geçilir; böylece ekrandaki görüntü 2B panelle birebir aynı olur. Kullanıcı sürüklemeye başlayınca
 * yeniden perspektife döner.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ISO_DIR, VIEW_POSES } from '../../core/camera';
import type { ViewDir } from '../../core/views';

export type CamTarget = ViewDir | 'iso';

const FREE_FOV = 40;
const ORTHO_FOV = 3;
const ANIM_MS = 600;
const RESTORE_MS = 350;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const visH = (dist: number, fovDeg: number) => 2 * dist * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
const distFor = (h: number, fovDeg: number) => h / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));

interface Anim {
  t0: number;
  dur: number;
  fromDir: THREE.Vector3;
  toDir: THREE.Vector3;
  fromUp: THREE.Vector3;
  toUp: THREE.Vector3;
  fromFov: number;
  toFov: number;
  fromH: number;
  toH: number;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  ortho: CamTarget | null;
  /** Perspektife dönüşte yön kullanıcıya bırakılır (sürüklerken). */
  followUser?: boolean;
}

export interface CameraRigProps {
  /** Izgara genişliği, derinliği ve görüntülenecek yükseklik. */
  w: number;
  d: number;
  h: number;
  request: { target: CamTarget; seq: number };
  onModeChange?: (view: CamTarget | null) => void;
  reduceMotion?: boolean;
  /** Döndürme kapalıysa (ör. Hangi Yapı? mini sahneleri) yalnızca hazır görünümler. */
  enableRotate?: boolean;
}

/** Bir doğrultuyu küçük bir sapmayla kutuptan uzaklaştırır (OrbitControls kutupta kararsızdır). */
function safeDir(dir: THREE.Vector3, up: THREE.Vector3): THREE.Vector3 {
  if (Math.abs(dir.y) < 0.999) return dir.clone();
  // ekranın üstü "up" olacak şekilde, kamerayı up'ın tersine biraz kaydır
  return dir.clone().addScaledVector(up, -0.02).normalize();
}

export function CameraRig({ w, d, h, request, onModeChange, reduceMotion, enableRotate = true }: CameraRigProps) {
  const { gl, size, set } = useThree();
  const persp = useMemo(() => {
    const c = new THREE.PerspectiveCamera(FREE_FOV, 1, 0.1, 500);
    (c as unknown as { manual: boolean }).manual = true;
    return c;
  }, []);
  const ortho = useMemo(() => {
    const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
    (c as unknown as { manual: boolean }).manual = true;
    return c;
  }, []);
  const controls = useMemo(() => new OrbitControls(persp, gl.domElement), [persp, gl]);
  const state = useRef({
    target: new THREE.Vector3(w / 2, 1, d / 2),
    H: 10,
    mode: 'persp' as 'persp' | 'ortho',
    orthoView: null as CamTarget | null,
    anim: null as Anim | null,
    programmatic: false,
  });
  const aspect = size.width / Math.max(1, size.height);

  /** Hedef görünüm için görüntü yüksekliği (sahneye sığacak şekilde). */
  const fitH = (t: CamTarget) => {
    const margin = 1.3;
    if (t === 'iso') return Math.max(w, d) * 1.55 * Math.max(1, 1.1 / aspect);
    const pose = VIEW_POSES[t];
    let sw: number, sh: number;
    if (pose.dir[1] !== 0) {
      sw = w;
      sh = d + 2.4; // "ÖN" oku da görünsün
    } else {
      sw = pose.dir[0] !== 0 ? d : w;
      sh = h;
    }
    return Math.max(sh, sw / aspect) * margin;
  };
  const targetFor = (t: CamTarget) => {
    if (t === 'top' || t === 'bottom') return new THREE.Vector3(w / 2, h / 2, d / 2 + 0.7);
    if (t === 'iso') return new THREE.Vector3(w / 2, Math.min(h, 3) * 0.35, d / 2);
    return new THREE.Vector3(w / 2, h / 2, d / 2);
  };

  // Kurulum
  useEffect(() => {
    set({ camera: persp });
    controls.enableDamping = false;
    controls.rotateSpeed = 0.9;
    controls.zoomSpeed = 0.9;
    controls.minDistance = 3;
    controls.maxDistance = 80;
    controls.screenSpacePanning = true;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    const st = state.current;
    const dir = new THREE.Vector3(...ISO_DIR);
    st.target.copy(targetFor('iso'));
    st.H = fitH('iso');
    persp.position.copy(st.target).addScaledVector(dir, distFor(st.H, FREE_FOV));
    persp.lookAt(st.target);
    controls.target.copy(st.target);
    st.programmatic = true;
    controls.update();
    st.programmatic = false;
    return () => controls.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls, persp]);

  useEffect(() => {
    controls.enableRotate = enableRotate;
  }, [controls, enableRotate]);

  // Kullanıcı ortografik görünümdeyken döndürürse perspektife dön
  useEffect(() => {
    const onChange = () => {
      const st = state.current;
      if (st.programmatic) return;
      if (st.mode === 'ortho') exitOrtho();
      if (st.anim && st.anim.ortho) st.anim = null;
    };
    controls.addEventListener('change', onChange);
    return () => controls.removeEventListener('change', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);

  const exitOrtho = () => {
    const st = state.current;
    st.mode = 'persp';
    st.orthoView = null;
    set({ camera: persp });
    onModeChange?.(null);
    const dir = persp.position.clone().sub(controls.target).normalize();
    st.anim = {
      t0: performance.now(),
      dur: reduceMotion ? 1 : RESTORE_MS,
      fromDir: dir, toDir: dir,
      fromUp: new THREE.Vector3(0, 1, 0), toUp: new THREE.Vector3(0, 1, 0),
      fromFov: persp.fov, toFov: FREE_FOV,
      fromH: st.H, toH: st.H,
      fromTarget: controls.target.clone(), toTarget: controls.target.clone(),
      ortho: null,
      followUser: true,
    };
  };

  // Görünüm isteği
  useEffect(() => {
    if (request.seq === 0) return;
    const st = state.current;
    const t = request.target;
    const isView = t !== 'iso';
    const pose = isView ? VIEW_POSES[t] : null;
    const toDir = isView ? new THREE.Vector3(...pose!.dir) : new THREE.Vector3(...ISO_DIR);
    const toUp = isView ? new THREE.Vector3(...pose!.up) : new THREE.Vector3(0, 1, 0);
    if (st.mode === 'ortho') {
      // ortografikten çıkıp perspektiften devam et (aynı kadraj)
      st.mode = 'persp';
      set({ camera: persp });
    }
    const fromDir = persp.position.clone().sub(controls.target).normalize();
    st.anim = {
      t0: performance.now(),
      dur: reduceMotion ? 1 : ANIM_MS,
      fromDir,
      toDir: isView ? toDir : toDir,
      fromUp: persp.up.clone(),
      toUp,
      fromFov: persp.fov,
      toFov: isView ? ORTHO_FOV : FREE_FOV,
      fromH: visH(persp.position.distanceTo(controls.target), persp.fov),
      toH: fitH(t),
      fromTarget: controls.target.clone(),
      toTarget: targetFor(t),
      ortho: isView ? t : null,
    };
    onModeChange?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request.seq]);

  // Boyut değişince kameraları güncelle
  useEffect(() => {
    persp.aspect = aspect;
    persp.updateProjectionMatrix();
    const st = state.current;
    if (st.mode === 'ortho' && st.orthoView) {
      st.H = fitH(st.orthoView);
      applyOrtho(st.orthoView);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect, w, d, h]);

  const applyOrtho = (t: CamTarget) => {
    if (t === 'iso') return;
    const st = state.current;
    const pose = VIEW_POSES[t];
    const half = st.H / 2;
    ortho.left = -half * aspect;
    ortho.right = half * aspect;
    ortho.top = half;
    ortho.bottom = -half;
    ortho.near = 0.1;
    ortho.far = 500;
    ortho.up.set(...pose.up);
    ortho.position.copy(st.target).addScaledVector(new THREE.Vector3(...pose.dir), 60);
    ortho.lookAt(st.target);
    ortho.updateProjectionMatrix();
  };

  const slerpDir = (a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 => {
    const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
    if (dot > 0.9999) return b.clone();
    if (dot < -0.9999) {
      // tam ters yön: yukarıdan geçerek dön
      const mid = new THREE.Vector3(0, 1, 0);
      if (Math.abs(a.y) > 0.9) mid.set(0, 0, 1);
      return t < 0.5 ? slerpDir(a, mid, t * 2) : slerpDir(mid, b, (t - 0.5) * 2);
    }
    const theta = Math.acos(dot) * t;
    const rel = b.clone().addScaledVector(a, -dot).normalize();
    return a.clone().multiplyScalar(Math.cos(theta)).addScaledVector(rel, Math.sin(theta));
  };

  useFrame(() => {
    const st = state.current;
    const a = st.anim;
    controls.maxDistance = a || st.mode === 'ortho' ? 5000 : 80;
    if (!a) return;
    const raw = Math.min(1, (performance.now() - a.t0) / a.dur);
    const t = easeInOut(raw);
    const dir = a.followUser ? persp.position.clone().sub(controls.target).normalize() : slerpDir(a.fromDir, a.toDir, t);
    const fov = THREE.MathUtils.lerp(a.fromFov, a.toFov, t);
    const H = THREE.MathUtils.lerp(a.fromH, a.toH, t);
    const target = a.fromTarget.clone().lerp(a.toTarget, t);
    const up = a.fromUp.clone().lerp(a.toUp, t);
    if (up.lengthSq() < 1e-6) up.set(0, 1, 0);
    up.normalize();
    const useDir = raw < 1 ? dir : a.ortho ? safeDir(a.toDir, a.toUp) : dir;
    persp.fov = fov;
    persp.updateProjectionMatrix();
    persp.up.copy(raw < 1 ? up : new THREE.Vector3(0, 1, 0));
    persp.position.copy(target).addScaledVector(useDir, distFor(H, fov));
    persp.lookAt(target);
    controls.target.copy(target);
    st.H = H;
    st.target.copy(target);
    if (raw >= 1) {
      st.anim = null;
      st.programmatic = true;
      controls.update();
      st.programmatic = false;
      if (a.ortho) {
        st.mode = 'ortho';
        st.orthoView = a.ortho;
        applyOrtho(a.ortho);
        set({ camera: ortho });
        onModeChange?.(a.ortho);
      } else if (!a.followUser) onModeChange?.('iso');
    }
  });

  return null;
}
