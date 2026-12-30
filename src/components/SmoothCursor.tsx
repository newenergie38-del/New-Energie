import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="switch"], summary, label, [data-cursor="interactive"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="range"]):not([type="color"]), textarea, select, [contenteditable="true"]';

/**
 * Fluid, GPU-accelerated cursor follower with smooth entrance, inertial lag,
 * gentle velocity stretch, and contextual hover/press states.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export default function SmoothCursor() {
  const [enabled, setEnabled] = useState(false);

  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };

    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    let rafId: number | null = null;
    let lastTime = 0;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let dotX = -100;
    let dotY = -100;

    let targetOpacity = 0;
    let currentOpacity = 0;

    let targetRingScale = 0.5;
    let currentRingScale = 0.5;
    let targetDotScale = 0.4;
    let currentDotScale = 0.4;

    let isVisible = false;
    let isInteractive = false;
    let isTextInput = false;
    let isPressed = false;
    let initialized = false;

    let ringAngle = 0;
    let ringStretch = 0;

    const applyVisualState = () => {
      if (isInteractive && !isTextInput) {
        ring.style.borderColor = '#ef6122';
        ring.style.backgroundColor = 'rgba(249, 204, 62, 0.14)';
        ring.style.boxShadow = '0 0 18px rgba(239, 97, 34, 0.25), inset 0 0 0 1px rgba(255,255,255,0.45)';
        dot.style.backgroundColor = '#ef6122';
        dot.style.boxShadow = '0 0 0 1.5px rgba(255, 255, 255, 0.9), 0 0 10px rgba(239, 97, 34, 0.45)';
      } else {
        ring.style.borderColor = '#23aad1';
        ring.style.backgroundColor = 'rgba(8, 97, 122, 0.06)';
        ring.style.boxShadow = '0 0 14px rgba(35, 170, 209, 0.22), inset 0 0 0 1px rgba(255,255,255,0.5)';
        dot.style.backgroundColor = '#08617a';
        dot.style.boxShadow = '0 0 0 1.5px rgba(255, 255, 255, 0.95), 0 0 8px rgba(35, 170, 209, 0.45)';
      }
    };

    const updateTargets = () => {
      if (!isVisible) {
        targetOpacity = 0;
        targetRingScale = 0.45;
        targetDotScale = 0.35;
        return;
      }
      if (isTextInput) {
        targetOpacity = 0.22;
        targetRingScale = 0.55;
        targetDotScale = 0.45;
        return;
      }
      targetOpacity = 1;
      if (isPressed) {
        targetRingScale = isInteractive ? 1.15 : 0.78;
        targetDotScale = 0.75;
      } else if (isInteractive) {
        targetRingScale = 1.48;
        targetDotScale = 1.15;
      } else {
        targetRingScale = 1;
        targetDotScale = 1;
      }
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const dotFactor = 1 - Math.exp(-dt * 28);
      const ringFactor = 1 - Math.exp(-dt * 11);
      const stateFactor = 1 - Math.exp(-dt * 14);
      const fadeFactor = 1 - Math.exp(-dt * (isVisible ? 12 : 9));

      dotX += (targetX - dotX) * dotFactor;
      dotY += (targetY - dotY) * dotFactor;

      const prevRingX = ringX;
      const prevRingY = ringY;
      ringX += (targetX - ringX) * ringFactor;
      ringY += (targetY - ringY) * ringFactor;

      const vx = ringX - prevRingX;
      const vy = ringY - prevRingY;
      const speed = Math.hypot(vx, vy);
      if (speed > 0.35) {
        ringAngle = Math.atan2(vy, vx) * (180 / Math.PI);
      }
      const targetStretch = isInteractive || isTextInput ? 0 : Math.min(0.14, speed * 0.008);
      ringStretch += (targetStretch - ringStretch) * stateFactor;

      currentOpacity += (targetOpacity - currentOpacity) * fadeFactor;
      currentRingScale += (targetRingScale - currentRingScale) * stateFactor;
      currentDotScale += (targetDotScale - currentDotScale) * stateFactor;

      const sx = currentRingScale * (1 + ringStretch);
      const sy = currentRingScale * (1 - ringStretch * 0.65);

      ring.style.opacity = currentOpacity.toFixed(3);
      ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${ringAngle.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      dot.style.opacity = currentOpacity.toFixed(3);
      dot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${currentDotScale.toFixed(3)})`;

      const settled =
        Math.abs(targetX - ringX) < 0.08 &&
        Math.abs(targetY - ringY) < 0.08 &&
        Math.abs(targetOpacity - currentOpacity) < 0.004 &&
        Math.abs(targetRingScale - currentRingScale) < 0.004 &&
        ringStretch < 0.002;

      if (settled && !isVisible) {
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const inspectTarget = (el: EventTarget | null) => {
      if (!(el instanceof Element)) {
        isInteractive = false;
        isTextInput = false;
        return;
      }
      isTextInput = Boolean(el.closest(TEXT_INPUT_SELECTOR));
      isInteractive = !isTextInput && Boolean(el.closest(INTERACTIVE_SELECTOR));
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

      targetX = e.clientX;
      targetY = e.clientY;

      if (!initialized) {
        // Snap on very first movement so the cursor appears gracefully at pointer position
        ringX = targetX;
        ringY = targetY;
        dotX = targetX;
        dotY = targetY;
        initialized = true;
      }

      if (!isVisible) {
        isVisible = true;
      }

      inspectTarget(e.target);
      applyVisualState();
      updateTargets();
      startLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      isPressed = true;
      inspectTarget(e.target);
      applyVisualState();
      updateTargets();
      startLoop();
    };

    const handlePointerUp = () => {
      isPressed = false;
      updateTargets();
      startLoop();
    };

    const handleMouseLeave = () => {
      isVisible = false;
      isPressed = false;
      initialized = false;
      updateTargets();
      startLoop();
    };

    const handleWindowBlur = () => {
      isVisible = false;
      isPressed = false;
      updateTargets();
      startLoop();
    };

    applyVisualState();
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handleWindowBlur);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      <div
        ref={ringRef}
        className="pointer-events-none fixed top-0 left-0 h-9 w-9 rounded-full border-[1.5px] opacity-0 transition-[border-color,background-color,box-shadow] duration-200 will-change-transform"
      />
      <div
        ref={dotRef}
        className="pointer-events-none fixed top-0 left-0 h-2 w-2 rounded-full opacity-0 transition-[background-color,box-shadow] duration-200 will-change-transform"
      />
    </div>
  );
}
