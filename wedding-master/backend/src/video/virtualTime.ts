/*
 * Sahifa vaqtini o'zimiz boshqaramiz: soat, taymerlar, requestAnimationFrame va
 * CSS animatsiyalari faqat __vt.step(ms) chaqirilganda oldinga siljiydi. Shuning
 * uchun sekin serverda bitta kadr yarim soniya chizilsa ham, videoda harakat bir
 * tekis chiqadi. Sahifa skriptlaridan oldin ishga tushadi (brauzer ichida).
 */
export const VIRTUAL_TIME = `(() => {
  let now = 0;
  const perfBase = performance.now();
  const RealDate = Date;
  const dateBase = RealDate.now();
  performance.now = () => perfBase + now;
  window.Date = class extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(dateBase + now);
    }
    static now() { return dateBase + now; }
  };

  let seq = 1;
  const timers = new Map();
  const add = (fn, ms, args, every) => {
    const id = seq++;
    const wait = Math.max(every ? 1 : 0, Number(ms) || 0);
    timers.set(id, { at: now + wait, fn, args, every: every ? wait : 0 });
    return id;
  };
  window.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
  window.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };

  let frames = new Map();
  window.requestAnimationFrame = (fn) => { const id = seq++; frames.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => { frames.delete(id); };

  const call = (fn, ...args) => {
    try { if (typeof fn === 'function') fn(...args); } catch (err) { console.error(err); }
  };

  // Musiqa: ovoz videoga ffmpeg'da qo'shiladi, sahifa esa uni "chalinyapti" deb biladi
  const media = new WeakMap();
  const track = (el) => {
    if (!media.has(el)) media.set(el, { since: null, offset: 0 });
    return media.get(el);
  };
  let playedAt = null;
  const proto = HTMLMediaElement.prototype;
  proto.load = function () {};
  proto.play = function () {
    const m = track(this);
    if (m.since === null) {
      m.since = now;
      if (playedAt === null) playedAt = now;
      this.dispatchEvent(new Event('play'));
      this.dispatchEvent(new Event('playing'));
    }
    return Promise.resolve();
  };
  proto.pause = function () {
    const m = track(this);
    if (m.since === null) return;
    m.offset += (now - m.since) / 1000;
    m.since = null;
    this.dispatchEvent(new Event('pause'));
  };
  Object.defineProperty(proto, 'paused', { get() { return track(this).since === null; } });
  Object.defineProperty(proto, 'currentTime', {
    get() { const m = track(this); return m.offset + (m.since === null ? 0 : (now - m.since) / 1000); },
    set(v) { const m = track(this); m.offset = Number(v) || 0; if (m.since !== null) m.since = now; },
  });

  // CSS animatsiya va transition'lar: har biri to'xtatilib, vaqti qo'lda suriladi
  const local = new WeakMap();
  const pausedByCss = (a) => {
    if (!a.animationName || !a.effect || !a.effect.target) return false;
    const style = getComputedStyle(a.effect.target, a.effect.pseudoElement || undefined);
    if (!style.animationPlayState.includes('paused')) return false;
    const names = style.animationName.split(', ');
    const states = style.animationPlayState.split(', ');
    return states[Math.max(0, names.indexOf(a.animationName)) % states.length] === 'paused';
  };
  const animate = (ms) => {
    for (const a of document.getAnimations()) {
      let s = local.get(a);
      if (!s) {
        s = { t: 0, done: false };
        local.set(a, s);
        a.pause();
        a.currentTime = 0;
        continue;
      }
      if (s.done || pausedByCss(a)) continue;
      // framer-motion animatsiyani keyinroq o'zi yurgizib yuborishi mumkin
      if (a.playState !== 'paused') a.pause();
      s.t += ms;
      const end = a.effect ? a.effect.getComputedTiming().endTime : 0;
      if (Number.isFinite(end) && s.t >= end) {
        s.done = true;
        a.finish();
      } else {
        a.currentTime = s.t;
      }
    }
  };

  window.__vt = {
    get now() { return now; },
    get playedAt() { return playedAt; },
    step(ms, scrollY) {
      const target = now + ms;
      for (;;) {
        let id = 0;
        let next = null;
        for (const [k, t] of timers) if (t.at <= target && (!next || t.at < next.at)) { id = k; next = t; }
        if (!next) break;
        now = Math.max(now, next.at);
        if (next.every) next.at += next.every;
        else timers.delete(id);
        call(next.fn, ...next.args);
      }
      now = target;
      if (typeof scrollY === 'number') window.scrollTo(0, scrollY);
      const due = frames;
      frames = new Map();
      for (const fn of due.values()) call(fn, perfBase + now);
      animate(ms);
    },
  };
})();`;
