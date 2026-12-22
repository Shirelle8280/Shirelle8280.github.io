(() => {
  'use strict';
  const root = document.documentElement;
  const motion = window.PLAYGROUND_MOTION;
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let manuallyPaused = false;
  let reduced = reducedQuery.matches;
  const motionButton = document.getElementById('motion-toggle');
  const runningAnimations = new Set();
  const activeFrames = new Set();
  let syncGreetingMotion = () => {};
  let syncCursorMotion = () => {};

  const frame = fn => {
    const id = requestAnimationFrame(time => { activeFrames.delete(id); fn(time); });
    activeFrames.add(id);
    return id;
  };
  const animate = (el, keyframes, options) => {
    if (reduced) return null;
    const animation = el.animate(keyframes, options);
    runningAnimations.add(animation);
    animation.finished.catch(() => {}).finally(() => runningAnimations.delete(animation));
    return animation;
  };

  // Parametric sewn buttons rendered inline across headings, indices and badges.
  const shade = (hex, amount) => {
    const n = parseInt(hex.slice(1), 16), target = amount < 0 ? 0 : 255, p = Math.abs(amount);
    const mix = v => Math.round((target - v) * p + v);
    return '#' + ((1 << 24) | (mix(n >> 16) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1);
  };
  const flowerPath = () => {
    let d = '';
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * Math.PI * 2, r = 44 + 3.6 * Math.cos(8 * a);
      d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  };
  let buttonId = 0;
  function buttonSVG(spec = {}) {
    const id = 'bt' + (buttonId++);
    const kind = spec.kind || 'flat';
    const c = kind === 'pearl' ? '#efe7da' : kind === 'metal' ? '#c9a04f' : (spec.c || '#5b7aa9');
    const hi = shade(c, .38), lo = shade(c, -.3), holeColor = kind === 'pearl' ? '#b7aa95' : shade(c, -.55);
    const holes = kind === 'metal' ? 0 : Number(spec.holes || 4);
    const thread = !spec.thread || spec.thread === 'none' ? null : spec.thread;
    let defs = '<linearGradient id="' + id + 'o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + hi + '"/><stop offset=".55" stop-color="' + c + '"/><stop offset="1" stop-color="' + lo + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + lo + '"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + hi + '"/></linearGradient>';
    if (kind === 'pearl') defs += '<radialGradient id="' + id + 'p" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#f6eefb"/><stop offset=".6" stop-color="#eef3f4"/><stop offset=".85" stop-color="#f4e8d3"/><stop offset="1" stop-color="#e2d6c2"/></radialGradient>';
    if (kind === 'metal') defs += '<radialGradient id="' + id + 'm" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff3c9"/><stop offset=".35" stop-color="#e2bd69"/><stop offset=".8" stop-color="#a77c32"/><stop offset="1" stop-color="#7d5a22"/></radialGradient>';
    let body = kind === 'flower'
      ? '<path d="' + flowerPath() + '" fill="url(#' + id + 'o)" stroke="' + lo + '" stroke-width=".8"/>'
      : '<circle cx="50" cy="50" r="46" fill="url(#' + id + 'o)" stroke="' + lo + '" stroke-width=".8"/>';
    if (kind === 'metal') {
      body += '<circle cx="50" cy="50" r="38" fill="url(#' + id + 'm)"/>';
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; body += '<circle cx="' + (50 + 41.5 * Math.cos(a)).toFixed(1) + '" cy="' + (50 + 41.5 * Math.sin(a)).toFixed(1) + '" r="1.5" fill="#7d5a22" opacity=".55"/>'; }
      body += '<path d="M50 30l5.6 12.5 13.6 1.2-10.3 9 3.1 13.3L50 59l-12 7 3.1-13.3-10.3-9 13.6-1.2z" fill="#8f6a2a" opacity=".45"/>';
    } else body += '<circle cx="50" cy="50" r="' + (kind === 'flower' ? 33 : 36) + '" fill="url(#' + id + (kind === 'pearl' ? 'p' : 'i') + ')"/>';
    if (kind === 'wood') body += '<g fill="none" stroke="' + lo + '" stroke-opacity=".28"><ellipse cx="44" cy="54" rx="10" ry="7"/><ellipse cx="44" cy="54" rx="19" ry="14"/><ellipse cx="44" cy="54" rx="28" ry="22"/></g>';
    const points = holes === 4 ? [[41, 41], [59, 41], [41, 59], [59, 59]] : holes === 2 ? [[41, 50], [59, 50]] : [];
    points.forEach(([x, y]) => { body += '<circle cx="' + x + '" cy="' + y + '" r="4.8" fill="' + holeColor + '"/><circle cx="' + (x - .8) + '" cy="' + (y - 1) + '" r="1.6" fill="#000" opacity=".35"/>'; });
    if (thread && holes) {
      const lines = holes === 2 ? [[41, 50, 59, 50]] : spec.stitch === '=' ? [[41, 41, 59, 41], [41, 59, 59, 59]] : [[41, 41, 59, 59], [59, 41, 41, 59]];
      lines.forEach(([a, b, x, y]) => {
        const d = ' d="M' + a + ' ' + b + 'L' + x + ' ' + y + '"';
        body += '<path' + d + ' stroke="' + shade(thread, -.25) + '" stroke-width="4.6" stroke-linecap="round"/>' +
          '<path' + d + ' stroke="' + thread + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<path' + d + ' stroke="' + shade(thread, .45) + '" stroke-width="1" stroke-linecap="round" stroke-dasharray="2 3"/>';
      });
    }
    body += '<path d="M18 36A34 34 0 0 1 36 17" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg>';
  }
  const specOf = el => ({ c:el.dataset.c, kind:el.dataset.kind, holes:el.dataset.holes, thread:el.dataset.thread, stitch:el.dataset.stitch });
  document.querySelectorAll('.btn').forEach(el => { el.innerHTML = buttonSVG(specOf(el)); });
  root.style.setProperty('--dock-mark', 'url("data:image/svg+xml,' + encodeURIComponent(buttonSVG({ c:'#5b7aa9', thread:'#d6a243' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) + '")');

  const toastNode = document.getElementById('toast');
  let toastTimeout;
  function toast(message) {
    toastNode.textContent = message;
    toastNode.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastNode.classList.remove('show'), motion.toastMs);
  }

  function syncMotion() {
    reduced = manuallyPaused || reducedQuery.matches;
    root.classList.toggle('motion-paused', reduced);
    motionButton.setAttribute('aria-pressed', String(reduced));
    motionButton.setAttribute('aria-label', reduced ? '开启动态效果' : '暂停动态效果');
    if (reduced) runningAnimations.forEach(animation => { try { animation.finish(); } catch { animation.cancel(); } });
    document.querySelectorAll('[data-tilt]').forEach(el => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    document.querySelectorAll('.project-card').forEach(el => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
    syncGreetingMotion();
    syncCursorMotion();
  }
  motionButton.addEventListener('click', () => {
    if (reducedQuery.matches) { toast('已尊重系统的“减少动态效果”设置'); return; }
    manuallyPaused = !manuallyPaused;
    syncMotion();
    toast(reduced ? '动态效果已暂停' : '动态效果已开启');
  });
  reducedQuery.addEventListener('change', syncMotion);
  syncMotion();

  // Progressive reveal.
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObserver.unobserve(entry.target); }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
  root.classList.add('js');

  // Hero portrait tilt.
  document.querySelectorAll('[data-tilt]').forEach(el => {
    const target = el.classList.contains('cover-stage') ? el.querySelector('.cover') : el;
    let desiredX = 0, desiredY = 0, currentX = 0, currentY = 0, queued = false;
    const strength = Number(el.dataset.strength) || 4;
    const render = () => {
      queued = false;
      if (reduced || document.hidden) return;
      currentX += (desiredX - currentX) * motion.tiltEase;
      currentY += (desiredY - currentY) * motion.tiltEase;
      target.style.setProperty('--rx', currentX.toFixed(3) + 'deg');
      target.style.setProperty('--ry', currentY.toFixed(3) + 'deg');
      if (Math.abs(desiredX - currentX) + Math.abs(desiredY - currentY) > 0.04) queue();
    };
    function queue() { if (!queued) { queued = true; frame(render); } }
    el.addEventListener('pointermove', event => {
      if (reduced || !finePointer.matches || event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      desiredX = -(event.clientY - rect.top - rect.height / 2) / rect.height * strength;
      desiredY = (event.clientX - rect.left - rect.width / 2) / rect.width * strength;
      queue();
    }, { passive: true });
    el.addEventListener('pointerleave', () => { desiredX = 0; desiredY = 0; queue(); });
  });

  // Project card pointer choreography: floating "查看案例 ↗" pill + subtle device micro-parallax.
  const cursorPill = document.getElementById('card-cursor');
  let cursorTargetX = -200, cursorTargetY = -200, cursorX = -200, cursorY = -200, cursorQueued = false, hoveredCard = null;
  const renderCursor = () => {
    cursorQueued = false;
    if (!hoveredCard || !finePointer.matches || document.hidden) {
      cursorPill.classList.remove('active');
      return;
    }
    const ease = reduced ? 1 : 0.28;
    cursorX += (cursorTargetX - cursorX) * ease;
    cursorY += (cursorTargetY - cursorY) * ease;
    cursorPill.style.transform = 'translate3d(' + cursorX.toFixed(1) + 'px,' + cursorY.toFixed(1) + 'px,0) scale(1)';
    if (!reduced && Math.abs(cursorTargetX - cursorX) + Math.abs(cursorTargetY - cursorY) > 0.4) {
      cursorQueued = true;
      frame(renderCursor);
    }
  };
  syncCursorMotion = () => {
    if (!hoveredCard || !finePointer.matches) cursorPill.classList.remove('active');
  };
  document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('pointerenter', event => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      hoveredCard = card;
      cursorTargetX = event.clientX + 14;
      cursorTargetY = event.clientY + 16;
      cursorX = cursorTargetX;
      cursorY = cursorTargetY;
      cursorPill.style.transform = 'translate3d(' + cursorX.toFixed(1) + 'px,' + cursorY.toFixed(1) + 'px,0) scale(1)';
      cursorPill.classList.add('active');
    }, { passive: true });
    card.addEventListener('pointermove', event => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      hoveredCard = card;
      cursorTargetX = event.clientX + 14;
      cursorTargetY = event.clientY + 16;
      cursorPill.classList.add('active');
      if (!cursorQueued) { cursorQueued = true; frame(renderCursor); }
      if (!reduced) {
        const rect = card.getBoundingClientRect();
        const mx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const my = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        card.style.setProperty('--mx', mx.toFixed(3));
        card.style.setProperty('--my', my.toFixed(3));
      }
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      if (hoveredCard === card) {
        hoveredCard = null;
        cursorPill.classList.remove('active');
      }
      card.style.removeProperty('--mx');
      card.style.removeProperty('--my');
    });
  });

  // Hero covered-button greeting video.
  const computer = document.getElementById('greeter');
  const greetingVideo = document.getElementById('greeting-video');
  const greetings = ['你好，欢迎来逛逛 :)', '很高兴在这里遇见你。', '慢慢看，不着急 ✳'];
  const greetingTimeline = motion.greeting;
  const firstGreetingSegment = greetingTimeline?.segments?.[0];
  const lastGreetingSegment = greetingTimeline?.segments?.at(-1);
  const compiledGreeting = firstGreetingSegment && lastGreetingSegment &&
    Number.isFinite(firstGreetingSegment.start) && Number.isFinite(lastGreetingSegment.hold) &&
    Number.isFinite(lastGreetingSegment.endExclusive) && greetingTimeline.frameDuration > 0 &&
    firstGreetingSegment.start <= lastGreetingSegment.hold && lastGreetingSegment.hold < lastGreetingSegment.endExclusive;
  let greetingIndex = 0, greetingTimeout, playbackRequest = 0, greetingFrame = null;
  let greetingVisible = false, initialGreetingShown = false, greetingWanted = false;
  let mediaFailed = !compiledGreeting, playbackPending = false, restartPending = false, pageActive = true;
  const usesVideoFrames = typeof greetingVideo.requestVideoFrameCallback === 'function';
  greetingVideo.muted = true;
  const mayPlayGreeting = () => pageActive && greetingVisible && !document.hidden && !reduced && !mediaFailed;
  const greetingTextMs = () => compiledGreeting
    ? (lastGreetingSegment.endExclusive - firstGreetingSegment.start) * 1000 : motion.greetingMs;
  function showGreetingText(duration = greetingTextMs()) {
    computer.classList.add('greeting');
    clearTimeout(greetingTimeout);
    greetingTimeout = setTimeout(() => computer.classList.remove('greeting'), duration);
  }
  function cancelGreetingFrame() {
    if (greetingFrame === null) return;
    if (usesVideoFrames) greetingVideo.cancelVideoFrameCallback(greetingFrame);
    else cancelAnimationFrame(greetingFrame);
    greetingFrame = null;
  }
  function finishGreeting() {
    cancelGreetingFrame();
    playbackRequest++;
    playbackPending = false;
    greetingWanted = false;
    greetingVideo.pause();
    if (compiledGreeting && greetingVideo.readyState >= 1) greetingVideo.currentTime = lastGreetingSegment.hold;
    computer.classList.remove('greeting');
  }
  function watchGreetingFrame() {
    if (greetingFrame !== null || !greetingWanted || !mayPlayGreeting()) return;
    const request = playbackRequest;
    const update = (time, metadata) => {
      if (request !== playbackRequest) return;
      greetingFrame = null;
      if (!greetingWanted || !mayPlayGreeting()) return;
      const mediaTime = metadata ? metadata.mediaTime : greetingVideo.currentTime;
      if (mediaTime >= lastGreetingSegment.hold - greetingTimeline.frameDuration / 2) finishGreeting();
      else watchGreetingFrame();
    };
    greetingFrame = usesVideoFrames ? greetingVideo.requestVideoFrameCallback(update) : requestAnimationFrame(update);
  }
  function stopGreeting(reset = false) {
    playbackRequest++;
    playbackPending = false;
    cancelGreetingFrame();
    greetingVideo.pause();
    if (reset) {
      greetingWanted = false;
      restartPending = false;
      computer.classList.remove('has-video');
      if (compiledGreeting && greetingVideo.readyState >= 1) greetingVideo.currentTime = firstGreetingSegment.start;
    }
  }
  function playGreeting(restart = false) {
    if (restart) {
      restartPending = true;
      stopGreeting();
    }
    if (!greetingWanted || !mayPlayGreeting()) return;
    if (!greetingVideo.src) {
      greetingVideo.preload = 'metadata';
      greetingVideo.src = greetingVideo.dataset.src;
    }
    if (greetingVideo.readyState < 1) return;
    if (playbackPending || !greetingVideo.paused) return;
    if (restartPending) {
      greetingVideo.currentTime = firstGreetingSegment.start;
      restartPending = false;
    }
    const request = ++playbackRequest;
    playbackPending = true;
    const failed = () => {
      if (request !== playbackRequest) return;
      playbackPending = false;
      greetingWanted = false;
      greetingVideo.pause();
      cancelGreetingFrame();
      computer.classList.remove('has-video');
    };
    try {
      Promise.resolve(greetingVideo.play()).then(() => {
        if (request !== playbackRequest) return;
        playbackPending = false;
        if (mayPlayGreeting() && greetingWanted) {
          computer.classList.add('has-video');
          showGreetingText(Math.max(0, lastGreetingSegment.endExclusive - greetingVideo.currentTime) * 1000);
          watchGreetingFrame();
        } else greetingVideo.pause();
      }).catch(failed);
    } catch { failed(); }
  }
  function greet() {
    showGreetingText();
    greetingWanted = !reduced && !mediaFailed;
    if (greetingWanted) playGreeting(true);
  }
  syncGreetingMotion = () => {
    if (reduced) stopGreeting(true);
    else if (mayPlayGreeting()) {
      if (!initialGreetingShown) {
        initialGreetingShown = true;
        greet();
      } else playGreeting();
    } else stopGreeting();
  };
  computer.addEventListener('click', () => {
    computer.querySelector('.greet-label').textContent = greetings[greetingIndex++ % greetings.length];
    animate(computer.querySelector('.cover-face'), [{ transform:'rotateY(0deg)' }, { transform:'rotateY(360deg)' }], { duration:motion.flipMs, easing:'cubic-bezier(.22,.75,.2,1)' });
    initialGreetingShown = true;
    greet();
  });
  greetingVideo.addEventListener('loadedmetadata', syncGreetingMotion);
  greetingVideo.addEventListener('ended', () => { if (greetingVideo.ended && greetingWanted) finishGreeting(); });
  greetingVideo.addEventListener('error', () => {
    mediaFailed = true;
    stopGreeting(true);
  });
  const greetingObserver = new IntersectionObserver(entries => {
    greetingVisible = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.15;
    syncGreetingMotion();
  }, { threshold: 0.15 });
  greetingObserver.observe(computer);
  document.querySelector('.name-line .sew-button').addEventListener('click', event => {
    if (!reduced) animate(event.currentTarget, [{ transform:'rotate(-10deg)' },{ transform:'rotate(350deg)' }], { duration:motion.buttonSpinMs, easing:'cubic-bezier(.22,.75,.2,1)' });
    else toast('缝好了，掉不了。');
  });

  // One-click copy helper (works on both HTTP and offline file:// previews).
  function copyText(text, label) {
    const done = () => toast('已复制' + (label ? label + '：' : '：') + (text.length > 26 ? text.slice(0, 26) + '…' : text));
    const fallback = () => {
      const box = document.createElement('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(box);
      box.select();
      try { document.execCommand('copy'); done(); }
      catch { toast('请手动复制：' + text); }
      box.remove();
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }
  document.addEventListener('click', event => {
    const copyBtn = event.target.closest('[data-copy]');
    if (!copyBtn) return;
    copyText(copyBtn.dataset.copy, copyBtn.dataset.copyLabel || '内容');
  });

  // Play laptop screen motion clip while visible.
  const shotVideos = Array.from(document.querySelectorAll('.shot-motion'));
  const shotVisible = new Set();
  const syncShots = () => shotVideos.forEach(video => {
    if (!reduced && shotVisible.has(video) && !document.hidden) {
      if (!video.src) video.src = video.dataset.src;
      video.play().then(() => video.classList.add('playing')).catch(() => {});
    } else { video.pause(); video.classList.remove('playing'); }
  });
  const shotObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.intersectionRatio >= .35 ? shotVisible.add(entry.target) : shotVisible.delete(entry.target));
    syncShots();
  }, { threshold: [0, .35] });
  shotVideos.forEach(video => shotObserver.observe(video));
  document.addEventListener('visibilitychange', syncShots);
  motionButton.addEventListener('click', () => frame(syncShots));
  reducedQuery.addEventListener('change', syncShots);

  // BlueDot casual centered tear-off card stack.
  const blueDeck = document.getElementById('blue-deck');
  if (blueDeck) {
    const sheets = Array.from(blueDeck.querySelectorAll('.blue-sheet'));
    const cursorHint = blueDeck.querySelector('.blue-peel-cursor');
    const stage = blueDeck.closest('.blue-peel-stage');
    const folioEl = stage?.querySelector('.blue-peel-current');
    const resetBtn = stage?.querySelector('.blue-peel-reset');
    let order = sheets.map((_, i) => i);
    let busy = false;
    let drag = null;

    function renderDeck() {
      order.forEach((sheetIdx, depth) => {
        sheets[sheetIdx].dataset.depth = String(depth);
      });
      const topIdx = order[0];
      if (folioEl) folioEl.textContent = String(topIdx + 1).padStart(2, '0');
      if (resetBtn) resetBtn.hidden = topIdx === 0;
    }

    function peelTop(dir = 'left') {
      if (busy || order.length < 2) return;
      const topSheet = sheets[order[0]];
      if (reduced) {
        order.push(order.shift());
        renderDeck();
        return;
      }
      busy = true;
      blueDeck.classList.add('is-busy');
      topSheet.style.transform = '';
      topSheet.classList.remove('is-dragging');
      const tearCls = dir === 'right' ? 'is-tearing-right' : 'is-tearing-left';
      topSheet.classList.add(tearCls);
      setTimeout(() => {
        topSheet.classList.remove(tearCls);
        topSheet.classList.add('is-tucking');
        order.push(order.shift());
        renderDeck();
        void topSheet.offsetWidth;
        topSheet.classList.remove('is-tucking');
        busy = false;
        blueDeck.classList.remove('is-busy');
      }, 390);
    }

    blueDeck.addEventListener('pointerdown', event => {
      if (busy || event.button > 0) return;
      if (event.target.closest('a, button')) return;
      const topSheet = sheets[order[0]];
      if (!topSheet || !topSheet.contains(event.target)) return;
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moved: false, sheet: topSheet };
      try { blueDeck.setPointerCapture(event.pointerId); } catch {}
    });

    blueDeck.addEventListener('pointermove', event => {
      if (finePointer.matches && event.pointerType !== 'touch' && cursorHint) {
        const rect = blueDeck.getBoundingClientRect();
        blueDeck.style.setProperty('--cx', Math.round(event.clientX - rect.left + 14) + 'px');
        blueDeck.style.setProperty('--cy', Math.round(event.clientY - rect.top + 14) + 'px');
        blueDeck.classList.add('has-cursor');
        blueDeck.classList.toggle('over-link', Boolean(event.target.closest('a, button')));
      }
      if (!drag || event.pointerId !== drag.id) return;
      drag.dx = event.clientX - drag.startX;
      drag.dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(drag.dx, drag.dy) > 6) {
        drag.moved = true;
        drag.sheet.classList.add('is-dragging');
        blueDeck.classList.add('is-busy');
      }
      if (drag.moved && !reduced) {
        const rot = Math.max(-22, Math.min(22, drag.dx * 0.055));
        drag.sheet.style.transform = `translate3d(${drag.dx.toFixed(1)}px,${(drag.dy * 0.45).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;
      }
    });

    function endDrag(event, cancelled = false) {
      if (!drag || event.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      try { blueDeck.releasePointerCapture(event.pointerId); } catch {}
      d.sheet.classList.remove('is-dragging');
      blueDeck.classList.remove('is-busy');
      if (cancelled) {
        d.sheet.style.transform = '';
        return;
      }
      const dist = Math.hypot(d.dx, d.dy);
      if (Math.abs(d.dx) > 64 || dist > 78) {
        peelTop(d.dx >= 0 ? 'right' : 'left');
      } else if (!d.moved && dist < 10) {
        peelTop('left');
      } else {
        d.sheet.style.transform = '';
      }
    }
    blueDeck.addEventListener('pointerup', event => endDrag(event, false));
    blueDeck.addEventListener('pointercancel', event => endDrag(event, true));
    blueDeck.addEventListener('pointerleave', () => { blueDeck.classList.remove('has-cursor', 'over-link'); });

    blueDeck.addEventListener('keydown', event => {
      if (event.target.closest('a, button')) return;
      if (event.key === 'ArrowLeft' || event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        peelTop('left');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        peelTop('right');
      }
    });

    stage?.querySelectorAll('.blue-peel-nudge').forEach(btn => {
      btn.addEventListener('click', () => peelTop(btn.dataset.dir === 'right' ? 'right' : 'left'));
    });
    resetBtn?.addEventListener('click', () => {
      if (busy) return;
      order = sheets.map((_, i) => i);
      renderDeck();
    });
    renderDeck();
  }

  // Story dialog for Blue Dot, About & Contact.
  const dialog = document.getElementById('story-dialog');
  const dialogContent = document.getElementById('dialog-content');
  let returnFocus = null, previousHash = '#work', openedByClick = false;
  const projectPages = {
    'project-synapse':'projects/synapse.html',
    'project-rcdf':'projects/rcdf.html',
    'project-where':'projects/to-where.html',
    'project-leaf':'projects/ust-leaf.html'
  };
  const storyIds = new Set(Array.from(document.querySelectorAll('.story-archive > article')).map(el => el.id));
  function openStory(id, source, push) {
    const article = document.getElementById(id);
    if (!storyIds.has(id) || !article) return;
    if (!dialog.open) {
      returnFocus = source || document.querySelector('a[href="#' + id + '"]') || document.querySelector('.dock a');
      previousHash = location.hash.startsWith('#project-') ? '#work' : (location.hash || '#top');
      openedByClick = Boolean(push);
    }
    dialogContent.replaceChildren(...Array.from(article.childNodes, child => child.cloneNode(true)));
    dialogContent.querySelector('h2').id = 'dialog-title';
    if (push) history.pushState({ story: id }, '', '#' + id);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.getElementById('close-story').focus({ preventScroll: true });
    root.style.overflow = 'hidden';
  }
  function hideStory(restoreFocus = true) {
    if (!dialog.open) return;
    dialog.close();
    root.style.removeProperty('overflow');
    if (restoreFocus && returnFocus?.isConnected) {
      returnFocus.focus({ preventScroll:true });
      frame(() => returnFocus?.isConnected && returnFocus.focus({ preventScroll:true }));
    }
  }
  function closeStory() {
    if (!dialog.open) return;
    if (openedByClick) { history.back(); }
    else { history.replaceState(null, '', previousHash); hideStory(); }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#project-"]');
    if (!link) return;
    const id = link.hash.slice(1);
    if (!storyIds.has(id)) return;
    event.preventDefault();
    openStory(id, link, true);
  });
  document.getElementById('close-story').addEventListener('click', closeStory);
  document.getElementById('back-to-page').addEventListener('click', closeStory);
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeStory(); });
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeStory();
  });
  function route() {
    const id = location.hash.slice(1);
    if (projectPages[id]) { location.replace(projectPages[id]); return; }
    if (storyIds.has(id)) openStory(id, null, false);
    else hideStory();
  }
  addEventListener('popstate', route);
  addEventListener('hashchange', route);
  route();

  // Scroll spy.
  const sections = Array.from(document.querySelectorAll('[data-section]'));
  const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  let scrollQueued = false;
  function updateNav() {
    scrollQueued = false;
    let current = sections[0].dataset.section;
    for (const section of sections) if (section.getBoundingClientRect().top <= innerHeight * 0.36) current = section.dataset.section;
    navLinks.forEach(link => {
      if (link.dataset.nav === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', () => {
    if (hoveredCard) { cursorPill.classList.remove('active'); }
    if (!scrollQueued) { scrollQueued = true; frame(updateNav); }
  }, { passive:true });
  addEventListener('resize', () => { if (!scrollQueued) { scrollQueued = true; frame(updateNav); } }, { passive:true });
  updateNav();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) runningAnimations.forEach(animation => animation.pause());
    else runningAnimations.forEach(animation => reduced ? animation.finish() : animation.play());
    syncGreetingMotion();
    syncCursorMotion();
  });
  addEventListener('pagehide', () => {
    pageActive = false;
    activeFrames.forEach(id => cancelAnimationFrame(id));
    stopGreeting();
  });
  addEventListener('pageshow', () => { pageActive = true; syncGreetingMotion(); });
})();
