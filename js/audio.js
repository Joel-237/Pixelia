/* =============================================================================
   THE PRIVATE PROTOCOL — WHITE EDITION
   audio.js — gestionnaire audio indépendant.

   • Une catégorie de musiques par séquence (intro, access, memories, message, finale).
   • Choix aléatoire "sac mélangé" : jamais deux fois de suite le même morceau,
     aucune répétition avant que toute la catégorie ait été jouée.
   • Un seul morceau à la fois : fondu de sortie COMPLET, puis fondu d'entrée.
   • Aucun son avant la première interaction volontaire (autoplay des navigateurs).
   • Erreurs de chargement : silencieuses (le morceau est simplement ignoré).
   • Effets sonores synthétisés par le navigateur (aucun fichier requis),
     ou remplacés par tes propres fichiers via config.js.
   • Volume réellement appliqué sur iPhone via Web Audio (gain), repli sur
     audio.volume ailleurs.

   API publique :
     const audio = new PrivateAudio(config.audio);
     audio.unlock();                // à appeler dans un geste utilisateur
     audio.playCategory("intro");   // change de catégorie avec fondus
     audio.sfx("confirm");          // effet sonore ponctuel
     audio.setVolume(0.25) / audio.toggleMute() / audio.setMusicEnabled(bool) / audio.setSfxEnabled(bool)
     audio.onChange(fn)             // fn(state) à chaque changement d'état
   ============================================================================= */

(function (global) {
  'use strict';

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var wait  = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  var store = {
    get: function (k) { try { return global.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { global.localStorage.setItem(k, v); } catch (e) { /* stockage indisponible : on continue */ } }
  };

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function PrivateAudio(cfg) {
    cfg = cfg || {};
    this.cfg       = cfg;
    this.music     = cfg.music || {};
    this.fadeInMs  = cfg.fadeInMs  != null ? cfg.fadeInMs  : 2200;
    this.fadeOutMs = cfg.fadeOutMs != null ? cfg.fadeOutMs : 1100;
    this.sfxFiles  = cfg.sfx || {};
    this.fallback  = cfg.fallback || {};

    this.volume   = clamp(cfg.initialVolume != null ? cfg.initialVolume : 0.25, 0, 1);
    this.muted    = false;
    this.musicOn  = true;
    this.sfxOn    = cfg.sfxEnabled !== false;

    // Réglages mémorisés sur CET appareil (le volume de départ reste celui de config.js tant qu'on ne le change pas)
    try {
      var saved = JSON.parse(store.get('pp.audio') || 'null');
      if (saved) {
        if (typeof saved.volume === 'number') this.volume = clamp(saved.volume, 0, 1);
        if (typeof saved.muted === 'boolean')   this.muted   = saved.muted;
        if (typeof saved.musicOn === 'boolean') this.musicOn = saved.musicOn;
        if (typeof saved.sfxOn === 'boolean')   this.sfxOn   = saved.sfxOn;
      }
    } catch (e) { /* ignore */ }

    this.ctx = null; this.master = null; this.musicBus = null; this.sfxBus = null;
    this.routeMusic = false;          // musique passée dans Web Audio (gain) ?
    this.unlocked = false;

    this.category = null;             // catégorie voulue
    this.playingCategory = null;      // catégorie réellement en lecture
    this.current = null;              // piste en cours
    this.token = 0;                   // invalide les opérations asynchrones périmées
    this.bags = {};
    this.lastTrack = null;
    this.bad = {};                    // pistes introuvables / illisibles
    this.pendingGesture = false;      // le navigateur a refusé : on réessaiera au prochain geste
    this.listeners = [];
    this._fadeTimers = [];

    var self = this;
    this._onVis = function () { self._visibility(); };
    document.addEventListener('visibilitychange', this._onVis);
    this._gesture = function () { self._retryAfterGesture(); };
    ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) {
      document.addEventListener(ev, self._gesture, { passive: true });
    });
  }

  var P = PrivateAudio.prototype;

  /* ── état & évènements ─────────────────────────────────────────────────── */
  P.state = function () {
    return {
      volume: this.volume, muted: this.muted, musicOn: this.musicOn, sfxOn: this.sfxOn,
      playing: !!(this.current && this.current.el && !this.current.el.paused && this.current.started),
      category: this.playingCategory, unlocked: this.unlocked
    };
  };
  P.onChange = function (fn) { this.listeners.push(fn); };
  P._emit = function () {
    var s = this.state();
    this.listeners.forEach(function (fn) { try { fn(s); } catch (e) { /* ignore */ } });
  };
  P._persist = function () {
    store.set('pp.audio', JSON.stringify({ volume: this.volume, muted: this.muted, musicOn: this.musicOn, sfxOn: this.sfxOn }));
  };
  P._effective = function () { return this.muted ? 0 : this.volume; };

  /* ── déverrouillage (premier geste volontaire) ─────────────────────────── */
  P.unlock = function () {
    if (this.unlocked) { this._resumeCtx(); return; }
    this.unlocked = true;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (AC) {
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this._effective();
        this.master.connect(this.ctx.destination);
        this.musicBus = this.ctx.createGain();
        this.musicBus.connect(this.master);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 1.0;               // effets volontairement discrets
        this.sfxBus.connect(this.master);
        // Le routage par MediaElementSource est bloqué en file:// (origine opaque) : repli sur element.volume
        this.routeMusic = global.location.protocol !== 'file:';
      } catch (e) { this.ctx = null; this.routeMusic = false; }
    }
    this._resumeCtx();
    this._emit();
  };
  P._resumeCtx = function () {
    if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { /* ignore */ } }
  };

  /* ── musique ───────────────────────────────────────────────────────────── */
  P._pick = function (cat) {
    var self = this;
    var all = (this.music[cat] || []).filter(function (s) { return s && !self.bad[s]; });
    if (!all.length) return null;
    var bag = (this.bags[cat] || []).filter(function (s) { return !self.bad[s]; });
    if (!bag.length) {
      bag = shuffle(all.slice());
      if (all.length > 1 && bag[0] === this.lastTrack) { var t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t; }
    }
    var src = bag.shift();
    this.bags[cat] = bag;
    this.lastTrack = src;
    return src;
  };

  P.playCategory = function (cat) {
    this.category = cat;
    if (!this.unlocked || !this.musicOn) return Promise.resolve();
    if (this.current && this.playingCategory === cat) return Promise.resolve();   // déjà la bonne ambiance
    return this._switchTo(cat);
  };

  P._switchTo = function (cat) {
    var self = this;
    var tok = ++this.token;
    var prev = this.current;
    this.current = null;
    this.playingCategory = null;
    var chain = prev ? this._retire(prev, this.fadeOutMs) : Promise.resolve();
    // NB : sans morceau précédent, la lecture démarre synchroniquement (exigé par Safari dans un geste)
    if (!prev) return this._startNext(cat, tok);
    return chain.then(function () { return tok === self.token ? self._startNext(cat, tok) : null; });
  };

  /* `asked` = catégorie demandée par le site ; `cat` = catégorie réellement jouée (repli éventuel) */
  P._startNext = function (cat, tok, asked) {
    var self = this;
    asked = asked || cat;
    var total = (this.music[cat] || []).length;
    var fallbackOrEnd = function () {
      var fb = self.fallback[cat];
      if (tok === self.token && fb && fb !== cat && cat === asked) return self._startNext(fb, tok, asked);
      self._emit(); return Promise.resolve();
    };
    var attempt = function (n) {
      if (tok !== self.token) { self._emit(); return Promise.resolve(); }
      if (n >= total) return fallbackOrEnd();
      var src = self._pick(cat);
      if (!src) return fallbackOrEnd();
      return self._play(src, cat, tok, asked).then(function (res) {
        if (res === 'bad') { self.bad[src] = true; return attempt(n + 1); }
        return null;
      });
    };
    return attempt(0);
  };

  /* Retourne 'ok' | 'bad' | 'blocked' | 'stale' */
  P._play = function (src, cat, tok, asked) {
    var self = this;
    var el = new Audio();
    el.preload = 'auto';
    el.loop = ((this.music[cat] || []).filter(function (s) { return !self.bad[s]; }).length <= 1);
    el.src = src;

    var track = { el: el, src: src, cat: cat, asked: asked || cat, gain: null, node: null, level: 0, started: false, ending: false, dead: false, tok: tok };

    if (this.routeMusic && this.ctx) {
      try {
        track.node = this.ctx.createMediaElementSource(el);
        track.gain = this.ctx.createGain();
        track.gain.gain.value = 0;
        track.node.connect(track.gain);
        track.gain.connect(this.musicBus);
        el.volume = 1;
      } catch (e) { track.node = null; track.gain = null; el.volume = 0; }
    } else {
      el.volume = 0;
    }

    el.addEventListener('ended', function () { self._trackEnded(track); });
    el.addEventListener('error', function () { self._trackError(track); });
    el.addEventListener('timeupdate', function () {
      if (track.dead || track.ending || !track.started || !isFinite(el.duration) || el.loop) return;
      if (el.duration - el.currentTime <= self.fadeOutMs / 1000 + 0.15) { track.ending = true; self._ramp(track, 0, self.fadeOutMs); }
    });

    var p;
    try { p = el.play(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(function () {
      if (tok !== self.token) { self._dispose(track); return 'stale'; }
      track.started = true;
      self.current = track;
      self.playingCategory = track.asked;
      self._ramp(track, 1, self.fadeInMs);
      self._emit();
      return 'ok';
    }, function (err) {
      self._dispose(track);
      if (err && err.name === 'NotAllowedError') {          // autoplay bloqué : pas d'erreur visible, on réessaiera
        self.pendingGesture = true;
        return 'blocked';
      }
      if (tok !== self.token) return 'stale';
      return 'bad';
    });
  };

  P._trackEnded = function (track) {
    if (track.dead || track !== this.current) return;
    var cat = track.asked || track.cat, self = this;
    this.current = null; this.playingCategory = null;
    this._dispose(track);
    var tok = ++this.token;
    wait(600).then(function () { if (tok === self.token && self.musicOn) self._startNext(cat, tok); });
    this._emit();
  };
  P._trackError = function (track) {
    if (track.dead) return;
    this.bad[track.src] = true;
    if (track === this.current) { this._trackEnded(track); }
  };

  /* Fondu de sortie puis arrêt complet (jamais deux morceaux en même temps) */
  P._retire = function (track, ms) {
    var self = this;
    if (!track || track.dead) return Promise.resolve();
    track.ending = true;
    var d = track.started ? ms : 0;
    return this._ramp(track, 0, d).then(function () { self._dispose(track); self._emit(); });
  };

  P._dispose = function (track) {
    if (!track || track.dead) return;
    track.dead = true;
    try { track.el.pause(); } catch (e) { /* ignore */ }
    try { if (track.node) track.node.disconnect(); if (track.gain) track.gain.disconnect(); } catch (e2) { /* ignore */ }
    try { track.el.removeAttribute('src'); track.el.load(); } catch (e3) { /* ignore */ }
    if (track.timer) { clearInterval(track.timer); track.timer = null; }
  };

  /* Fondu vers `target` (0-1) en `ms` — Web Audio si possible, sinon pas à pas */
  P._ramp = function (track, target, ms) {
    var self = this;
    if (track.timer) { clearInterval(track.timer); track.timer = null; }
    ms = Math.max(0, ms);
    if (track.gain && this.ctx) {
      var now = this.ctx.currentTime, g = track.gain.gain;
      try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(target, now + ms / 1000);
      } catch (e) { g.value = target; }
      track.level = target;
      return wait(ms + 30);
    }
    // repli : on pilote element.volume
    var from = track.level, start = Date.now();
    return new Promise(function (resolve) {
      if (ms === 0) { track.level = target; self._applyLevel(track); return resolve(); }
      track.timer = setInterval(function () {
        var k = Math.min(1, (Date.now() - start) / ms);
        track.level = from + (target - from) * k;
        self._applyLevel(track);
        if (k >= 1) { clearInterval(track.timer); track.timer = null; resolve(); }
      }, 40);
    });
  };
  P._applyLevel = function (track) {
    if (track.gain) return;
    try { track.el.volume = clamp(track.level * this._effective(), 0, 1); } catch (e) { /* ignore */ }
  };

  P._retryAfterGesture = function () {
    if (!this.pendingGesture || !this.unlocked) return;
    this.pendingGesture = false;
    this._resumeCtx();
    if (this.musicOn && this.category && !this.current) { this._switchTo(this.category); }
  };

  P._visibility = function () {
    var t = this.current;
    if (document.hidden) {
      if (t && !t.dead) { try { t.el.pause(); } catch (e) { /* ignore */ } }
    } else if (t && !t.dead && this.musicOn) {
      this._resumeCtx();
      try { var p = t.el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
    }
    this._emit();
  };

  /* ── réglages ──────────────────────────────────────────────────────────── */
  P._applyMaster = function () {
    var v = this._effective();
    if (this.master && this.ctx) {
      try { this.master.gain.cancelScheduledValues(this.ctx.currentTime); this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.04); } catch (e) { this.master.gain.value = v; }
    }
    if (this.current) this._applyLevel(this.current);
  };
  P.setVolume = function (v) {
    this.volume = clamp(+v || 0, 0, 1);
    if (this.volume > 0 && this.muted) this.muted = false;      // bouger le curseur = on veut entendre
    this._applyMaster(); this._persist(); this._emit();
  };
  P.setMuted = function (m) { this.muted = !!m; this._applyMaster(); this._persist(); this._emit(); };
  P.toggleMute = function () { this.setMuted(!this.muted); return this.muted; };

  P.setMusicEnabled = function (on) {
    this.musicOn = !!on;
    this._persist();
    if (!this.musicOn) {
      var t = this.current; this.current = null; this.playingCategory = null; this.token++;
      if (t) this._retire(t, Math.min(this.fadeOutMs, 700));
    } else if (this.unlocked && this.category) {
      this._switchTo(this.category);
    }
    this._emit();
  };
  P.setSfxEnabled = function (on) { this.sfxOn = !!on; this._persist(); this._emit(); };

  /* ── effets sonores ────────────────────────────────────────────────────── */
  P.sfx = function (name) {
    if (!this.sfxOn || this.muted || !this.unlocked) return;
    var file = this.sfxFiles[name];
    if (file) { this._sfxFile(file, name); return; }
    this._synth(name);
  };

  P._sfxFile = function (file, name) {
    var self = this;
    try {
      var a = new Audio(file);
      a.volume = clamp(this._effective(), 0, 1);
      var p = a.play();
      if (p && p.catch) p.catch(function () { self._synth(name); });
    } catch (e) { this._synth(name); }
  };

  /* Note douce : attaque lente + filtre passe-bas (pas de son « piquant ») */
  P._tone = function (freq, at, dur, gain, type, attack) {
    var c = this.ctx; if (!c) return;
    var t = c.currentTime + at;
    var atk = attack != null ? attack : 0.07;
    var o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass'; lp.frequency.value = Math.min(1800, freq * 2.2); lp.Q.value = 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  };

  /* Souffle d'air très léger (bruit filtré, passe-bas) */
  P._swoosh = function (at, dur, gain, f0, f1) {
    var c = this.ctx; if (!c) return;
    var t = c.currentTime + at;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
    var src = c.createBufferSource(); src.buffer = buf;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
    lp.frequency.setValueAtTime(f0, t); lp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp); lp.connect(g); g.connect(this.sfxBus);
    src.start(t); src.stop(t + dur + 0.05);
  };

  P._synth = function (name) {
    if (!this.ctx) return;
    this._resumeCtx();
    switch (name) {
      case 'confirm':       // validation : deux notes rondes et basses
        this._tone(523.25, 0.00, 0.7, 0.065, 'sine', 0.05);
        this._tone(659.25, 0.12, 0.9, 0.050, 'sine', 0.06);
        break;
      case 'transition':    // changement de séquence : à peine un souffle
        this._swoosh(0, 1.1, 0.012, 500, 1300);
        this._tone(392.00, 0.20, 1.2, 0.035, 'sine', 0.2);
        break;
      case 'open':          // ouverture : accord grave qui s'ouvre doucement
        this._swoosh(0, 1.3, 0.010, 400, 1100);
        this._tone(261.63, 0.00, 2.4, 0.045, 'sine', 0.22);
        this._tone(329.63, 0.14, 2.3, 0.040, 'sine', 0.22);
        this._tone(392.00, 0.28, 2.2, 0.040, 'sine', 0.22);
        break;
      case 'celebrate':     // anniversaire : petit carillon tendre
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          this._tone(f, i * 0.17, 2.4, 0.045, 'sine', 0.09);
        }, this);
        break;
      case 'reveal':        // révélation finale : arpège lent et chaud
        [392.00, 523.25, 659.25, 783.99].forEach(function (f, i) {
          this._tone(f, i * 0.2, 2.6, 0.05, 'sine', 0.12);
        }, this);
        break;
      default: break;
    }
  };

  global.PrivateAudio = PrivateAudio;
})(window);
