/**
 * Smooth momentum scroll + 60fps hero curtain parallax controller.
 *
 * Physics model:
 * - On scroll impulse, velocity accelerates smoothly into motion rather than snapping,
 *   then gradually decays via frame-rate-independent viscous damping down to zero.
 * - Simultaneously updates CSS variables on the hero/curtain stage so the hero backdrop
 *   drifts upward gently while the solid dark surface below sweeps up faster over it.
 */
export function createSmoothScrollEngine({ onProgress } = {}) {
  if (typeof window === 'undefined') {
    return { destroy: () => {}, scrollTo: () => {} };
  }

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  const isTouchDevice =
    'ontouchstart' in window && navigator.maxTouchPoints > 0 && window.innerWidth < 1024;

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let velocity = 0;
  let rafId = 0;
  let lastTime = 0;
  let animating = false;
  let programmaticLock = false;

  const maxScroll = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const clampScroll = (v) => Math.max(0, Math.min(maxScroll(), v));

  const applyKinematics = (yPos) => {
    const vh = Math.max(window.innerHeight, 600);
    const total = maxScroll();
    const heroP = Math.max(0, Math.min(1.35, yPos / vh));
    const pageProgress = total > 0 ? Math.max(0, Math.min(1, yPos / total)) : 0;

    const root = document.documentElement;
    root.style.setProperty('--l-hero-p', heroP.toFixed(4));
    root.style.setProperty('--l-scroll-progress', pageProgress.toFixed(4));
    // Hero image rises gently; hero text rises moderately; rising color curtain sweeps up fastest over both
    root.style.setProperty('--l-hero-img-y', `${(-heroP * 115).toFixed(2)}px`);
    root.style.setProperty('--l-hero-img-scale', `${(1.04 + Math.min(heroP, 1) * 0.06).toFixed(4)}`);
    root.style.setProperty('--l-hero-text-y', `${(-heroP * 185).toFixed(2)}px`);
    root.style.setProperty(
      '--l-hero-text-opacity',
      `${Math.max(0, 1 - Math.max(0, heroP - 0.16) * 1.25).toFixed(3)}`,
    );
    const curtainCoverP = Math.min(1, heroP * 1.22);
    root.style.setProperty('--l-curtain-translate', `${((1 - curtainCoverP) * 100).toFixed(2)}%`);

    if (onProgress) onProgress(pageProgress, yPos);
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    animating = false;
    lastTime = 0;
  };

  const tick = (now) => {
    if (!lastTime) lastTime = now;
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    const dt60 = dt * 60;

    const diff = targetY - currentY;

    // Velocity ramps smoothly toward target offset, then decays smoothly to zero
    const springStrength = 0.095;
    const desiredImpulse = diff * springStrength;
    const rampBlend = 1 - Math.pow(0.76, dt60);
    velocity += (desiredImpulse - velocity) * rampBlend;

    // Gradual exponential friction decay so motion slows smoothly before zero
    const damping = Math.pow(0.89, dt60);
    velocity *= damping;

    currentY = clampScroll(currentY + velocity * dt60);
    if (currentY <= 0 || currentY >= maxScroll()) {
      targetY = currentY;
      velocity *= 0.4;
    }

    programmaticLock = true;
    window.scrollTo(0, currentY);
    programmaticLock = false;
    applyKinematics(currentY);

    const settled = Math.abs(diff) < 0.35 && Math.abs(velocity) < 0.06;
    if (settled) {
      currentY = clampScroll(targetY);
      velocity = 0;
      programmaticLock = true;
      window.scrollTo(0, currentY);
      programmaticLock = false;
      applyKinematics(currentY);
      stopLoop();
      return;
    }

    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!animating && !reducedMotion) {
      animating = true;
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const onWheel = (e) => {
    if (reducedMotion || isTouchDevice) return;
    if (e.ctrlKey) return; // Allow browser pinch/zoom
    const targetEl = e.target instanceof Element ? e.target : null;
    if (targetEl?.closest('.l-modal-card, [data-native-scroll="true"]')) {
      return;
    }

    e.preventDefault();

    // Sync if external scroll moved the viewport since last frame
    if (!animating) {
      currentY = window.scrollY;
      targetY = window.scrollY;
    }

    // Normalize line/page wheel modes smoothly
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 32;
    else if (e.deltaMode === 2) delta *= window.innerHeight;

    targetY = clampScroll(targetY + delta * 1.15);
    startLoop();
  };

  const onNativeScroll = () => {
    if (programmaticLock) return;
    const y = window.scrollY;
    if (!animating) {
      currentY = y;
      targetY = y;
    }
    applyKinematics(y);
  };

  const onResize = () => {
    targetY = clampScroll(targetY);
    currentY = clampScroll(currentY);
    applyKinematics(window.scrollY);
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onNativeScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  applyKinematics(window.scrollY);

  return {
    scrollTo(nextY) {
      if (reducedMotion || isTouchDevice) {
        window.scrollTo({ top: clampScroll(nextY), behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      if (!animating) {
        currentY = window.scrollY;
      }
      targetY = clampScroll(nextY);
      startLoop();
    },
    destroy() {
      stopLoop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', onResize);
    },
  };
}
