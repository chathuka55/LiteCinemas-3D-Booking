'use client';
// One shared <video> element for the cinema screen, so UI buttons (sound on/off) and the 3D scene use the same one.
let el: HTMLVideoElement | null = null;
export function getScreenVideo(): HTMLVideoElement {
  if (!el) { el = document.createElement('video'); el.loop = true; el.muted = true; el.playsInline = true; el.crossOrigin = 'anonymous'; }
  return el;
}
