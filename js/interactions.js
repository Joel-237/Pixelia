/* =============================================================================
   THE PRIVATE PROTOCOL — WHITE EDITION
   interactions.js — briques d'interaction réutilisables :
   Timeline · Sequencer · SoundUI · Gallery · AnswerForm · helpers WhatsApp.
   (L'enchaînement des séquences est dans app.js.)
   ============================================================================= */

(function (global) {
  'use strict';

  var doc = document;
  var $  = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var reduceMotion = function () { return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* Remplace {me} / {her} puis nettoie les espaces laissés par un prénom vide */
  function fmt(str, names) {
    names = names || {};
    return String(str == null ? '' : str)
      .replace(/\{me\}/g,  names.me  || '')
      .replace(/\{her\}/g, names.her || '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +([,.])/g, '$1')            // (on garde l'espace avant : ; ! ? — typographie française)
      .replace(/^[ \t]+|[ \t]+$/g, '');
  }

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(markup, cls) {          // petites icônes statiques (markup interne, jamais issu de la config)
    var s = doc.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    s.innerHTML = markup;
    return s;
  }

  /* ───────────────────────── Timeline : minuteries annulables ───────────── */
  function Timeline() { this.ids = []; this.dead = false; }
  Timeline.prototype.at = function (ms, fn) {
    var self = this;
    var id = setTimeout(function () {
      self.ids = self.ids.filter(function (x) { return x !== id; });
      if (!self.dead) fn();
    }, ms);
    this.ids.push(id);
    return id;
  };
  Timeline.prototype.cancel = function () { this.dead = true; this.ids.forEach(clearTimeout); this.ids = []; };

  /* ───────────────────────── Sequencer : étapes à rythme lisible ────────── */
  /* steps = [{ run: fn, wait: ms }]. Un tap sur l'écran (skip) passe à l'étape suivante. */
  function Sequencer(tl, startDelay) {
    this.tl = tl; this.steps = []; this.timer = null; this.done = null; this.running = false; this.startDelay = startDelay || 0;
  }
  Sequencer.prototype.play = function (steps, onDone) {
    var self = this;
    this.steps = steps.slice(); this.done = onDone || null; this.running = true;
    this.timer = this.tl.at(reduceMotion() ? 0 : this.startDelay, function () { self._next(); });
  };
  Sequencer.prototype._next = function () {
    var self = this;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.steps.length) {
      this.running = false;
      if (this.done) { var d = this.done; this.done = null; d(); }
      return;
    }
    var s = this.steps.shift();
    try { s.run(); } catch (e) { if (global.console) console.warn('[sequence]', e); }
    this.timer = this.tl.at(reduceMotion() ? 0 : (s.wait || 0), function () { self._next(); });
  };
  Sequencer.prototype.skip = function () { if (this.running) this._next(); };

  /* ───────────────────────── SoundUI : commandes du son ─────────────────── */
  function SoundUI(audio, texts) {
    var self = this;
    this.audio = audio; this.t = texts || {};
    this.root = $('#sound');
    this.btn = $('#sound-toggle'); this.settings = $('#sound-settings'); this.panel = $('#sound-panel');
    this.vol = $('#sound-volume'); this.out = $('#sound-volume-out');
    this.music = $('#sound-music'); this.sfx = $('#sound-sfx');
    if (!this.root) return;

    this.btn.addEventListener('click', function () { audio.unlock(); audio.toggleMute(); if (!audio.muted && audio.category) audio.playCategory(audio.category); });
    this.settings.addEventListener('click', function () { self.togglePanel(); });
    this.vol.addEventListener('input', function () { audio.unlock(); audio.setVolume(self.vol.value / 100); });
    this.music.addEventListener('change', function () { audio.unlock(); audio.setMusicEnabled(self.music.checked); });
    this.sfx.addEventListener('change', function () { audio.unlock(); audio.setSfxEnabled(self.sfx.checked); });

    doc.addEventListener('pointerdown', function (e) {
      if (!self.panel.hidden && !self.root.contains(e.target)) self.togglePanel(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !self.panel.hidden) { self.togglePanel(false); self.settings.focus(); }
    });
    audio.onChange(function (s) { self.sync(s); });
    this.sync(audio.state());
  }
  SoundUI.prototype.togglePanel = function (force) {
    var open = typeof force === 'boolean' ? force : this.panel.hidden;
    this.panel.hidden = !open;
    this.settings.setAttribute('aria-expanded', String(open));
  };
  SoundUI.prototype.sync = function (s) {
    var silent = s.muted || s.volume === 0;
    this.root.classList.toggle('is-muted', silent);
    this.root.classList.toggle('is-playing', !!s.playing && !silent && s.musicOn);
    this.btn.setAttribute('aria-pressed', String(silent));
    this.btn.setAttribute('aria-label', silent ? (this.t.toggleOff || 'Activer le son') : (this.t.toggleOn || 'Couper le son'));
    this.settings.setAttribute('aria-label', this.t.settings || 'Réglages du son');
    var pct = Math.round(s.volume * 100);
    if (doc.activeElement !== this.vol) this.vol.value = String(pct);
    this.out.textContent = String(pct);
    this.vol.style.setProperty('--p', pct + '%');
    this.music.checked = s.musicOn; this.sfx.checked = s.sfxOn;
  };

  /* ───────────────────────── Gallery : quatre photos, une à la fois ─────── */
  function Gallery(o) {
    var self = this;
    this.root = o.root; this.photos = o.photos || []; this.t = o.texts || {};
    this.prevBtn = o.prev; this.nextBtn = o.next; this.nextLabel = o.nextLabel; this.dotsBox = o.dots;
    this.onFinish = o.onFinish || function () {}; this.onShow = o.onShow || function () {};
    this.i = -1; this.busy = false; this.active = false; this.tl = null;
    this.slides = []; this.dots = [];

    var n = this.photos.length;
    this.photos.forEach(function (p, idx) {
      var art = el('article', 'slide');
      art.dataset.v = String((idx % 4) + 1);
      art.setAttribute('role', 'group');
      art.setAttribute('aria-roledescription', 'photo');
      art.setAttribute('aria-label', (idx + 1) + ' / ' + n);
      art.setAttribute('aria-hidden', 'true');

      var frame = el('div', 'frame');
      var img = new Image();
      img.alt = p.alt || '';
      img.decoding = 'async';
      img.draggable = false;
      img.addEventListener('error', function () { frame.classList.add('is-missing'); });
      img.src = p.src;
      var base = String(p.src || '').split('/').pop();
      frame.appendChild(img);
      frame.appendChild(el('span', 'frame__missing', base));

      var text = el('div', 'slide__text');
      var num = el('span', 'slide__num', ('0' + (idx + 1)).slice(-2) + ' / ' + ('0' + n).slice(-2));
      num.setAttribute('aria-hidden', 'true');
      text.appendChild(num);
      text.appendChild(el('p', 'slide__cap', p.caption || ''));

      art.appendChild(frame); art.appendChild(text);
      self.root.appendChild(art);
      self.slides.push(art);

      var d = el('button', 'dot'); d.type = 'button';
      d.setAttribute('aria-label', String(self.t.dotAria || 'Photo {n} sur {total}').replace('{n}', idx + 1).replace('{total}', n));
      d.addEventListener('click', function () { self.go(idx); });
      self.dotsBox.appendChild(d); self.dots.push(d);
    });

    this.prevBtn.setAttribute('aria-label', this.t.prevAria || 'Photo précédente');
    this.nextBtn.setAttribute('aria-label', this.t.nextAria || 'Photo suivante');
    this.prevBtn.addEventListener('click', function () { self.go(self.i - 1); });
    this.nextBtn.addEventListener('click', function () { self.next(); });

    // Balayage tactile (gauche = suivante, droite = précédente)
    var sx = 0, sy = 0, tracking = false;
    this.root.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; }, { passive: true });
    this.root.addEventListener('touchend', function (e) {
      if (!tracking) return; tracking = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { dx < 0 ? self.next() : self.go(self.i - 1); }
    }, { passive: true });

    doc.addEventListener('keydown', function (e) {
      if (!self.active) return;
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA/.test(tag)) return;
      if (e.key === 'ArrowRight') { self.next(); } else if (e.key === 'ArrowLeft') { self.go(self.i - 1); }
    });
  }

  Gallery.prototype.activate = function () { this.active = true; this.i = -1; this.go(0, true); };
  Gallery.prototype.deactivate = function () { this.active = false; };

  Gallery.prototype.next = function () {
    if (this.busy) return;
    if (this.i >= this.slides.length - 1) { this.onFinish(); } else { this.go(this.i + 1); }
  };

  Gallery.prototype.go = function (idx, force) {
    var self = this;
    if (idx < 0 || idx >= this.slides.length) return;
    if (idx === this.i) return;
    if (this.busy && !force) return;
    this.i = idx;
    this.busy = true;
    var lock = reduceMotion() ? 0 : 750;
    setTimeout(function () { self.busy = false; }, lock);

    this.slides.forEach(function (s, k) {
      s.classList.toggle('is-current', k === idx);
      s.setAttribute('aria-hidden', k === idx ? 'false' : 'true');
      s.style.setProperty('--dx', k < idx ? '-16px' : (k > idx ? '16px' : '0px'));
    });
    this.dots.forEach(function (d, k) { if (k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    this.prevBtn.disabled = idx === 0;
    var last = idx === this.slides.length - 1;
    this.nextLabel.textContent = last ? (this.t.last || 'CONTINUER') : (this.t.next || 'SUIVANT');
    this.onShow(idx, last);
  };

  /* ───────────────────────── Confettis doux (un seul passage) ───────────── */
  function confetti(layer, opts) {
    if (!layer || reduceMotion()) return;
    opts = opts || {};
    var small = global.innerWidth < 640;
    var n = opts.count || (small ? 34 : 56);
    var colors = ['#F7DDE5', '#F9C6D4', '#E8799B', '#F28B78', '#FFAD75', '#FFD9BF'];
    var r = function (a, b) { return a + Math.random() * (b - a); };
    layer.textContent = '';
    var frag = doc.createDocumentFragment(), maxEnd = 0;
    for (var i = 0; i < n; i++) {
      var second = i >= Math.round(n * 0.7);                  // deuxième vague, plus légère
      var delay = second ? r(2.4, 4.2) : r(0, 1.8);
      var dur = r(7, 11);
      var kind = Math.random();
      var w, h, br;
      if (kind < 0.45)      { w = r(6, 9);  h = r(10, 14); br = '2px'; }   // petit rectangle
      else if (kind < 0.8)  { w = h = r(6, 9);             br = '50%'; }   // rond
      else                  { w = r(2.5, 3.5); h = r(14, 20); br = '2px'; } // ruban fin
      var p = doc.createElement('span');
      p.className = 'confetti__p';
      var st = p.style;
      st.setProperty('--l', r(2, 98).toFixed(1) + '%');
      st.setProperty('--x', Math.round(r(-110, 110)) + 'px');
      st.setProperty('--rot', Math.round(r(300, 900)) + 'deg');
      st.setProperty('--w', w.toFixed(1) + 'px');
      st.setProperty('--h', h.toFixed(1) + 'px');
      st.setProperty('--br', br);
      st.setProperty('--c', colors[Math.floor(Math.random() * colors.length)]);
      st.setProperty('--d', dur.toFixed(2) + 's');
      st.setProperty('--delay', delay.toFixed(2) + 's');
      maxEnd = Math.max(maxEnd, delay + dur);
      frag.appendChild(p);
    }
    layer.appendChild(frag);
    setTimeout(function () { layer.textContent = ''; }, Math.ceil(maxEnd * 1000) + 600);   // plus rien ne tourne ensuite
  }

  /* ───────────────────────── Montage : 4 photos, proportions d'origine ──── */
  function buildMontage(box, photos) {
    var cols = [el('div', 'montage__col'), el('div', 'montage__col')];
    var tilts = ['-2.2deg', '1.8deg', '1.5deg', '-1.8deg'];
    var tiles = [];
    photos.forEach(function (p, i) {
      var fig = el('figure', 'tile');
      fig.style.setProperty('--r', tilts[i % tilts.length]);
      var img = new Image();
      img.alt = p.alt || '';
      img.decoding = 'async';
      img.draggable = false;
      img.addEventListener('error', function () { fig.classList.add('is-missing'); });
      img.src = p.src;
      fig.appendChild(img);
      fig.appendChild(el('span', 'tile__ph', String(p.src || '').split('/').pop()));
      cols[i % 2].appendChild(fig);
      tiles.push(fig);
    });
    cols.forEach(function (c) { box.appendChild(c); });
    return tiles;
  }

  /* ───────────────────────── WhatsApp ───────────────────────────────────── */
  function buildWhatsAppMessage(cfg, choiceText, userText) {
    var tpl = (cfg.whatsapp && cfg.whatsapp.template) || '{choice}\n\n{message}';
    var names = cfg.names || {};
    var msg = String(tpl)
      .replace(/\{me\}/g,  function () { return names.me  || ''; })
      .replace(/\{her\}/g, function () { return names.her || ''; })
      .replace(/\{choice\}/g,  function () { return choiceText || ''; })
      .replace(/\{message\}/g, function () { return (userText || '').trim(); });   // en dernier : le texte libre n'est jamais ré-interprété
    return msg.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function buildWhatsAppUrl(cfg, choiceText, userText) {
    var number = String((cfg.whatsapp && cfg.whatsapp.number) || '').replace(/\D/g, '');
    var text = buildWhatsAppMessage(cfg, choiceText, userText);
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  }

  /* ───────────────────────── AnswerForm : trois réponses + texte libre ──── */
  function AnswerForm(o) {
    var self = this;
    this.cfg = o.cfg; this.t = o.cfg.texts.final; this.names = o.cfg.names || {};
    this.form = o.form; this.box = o.choicesBox; this.reply = o.reply; this.field = o.field;
    this.err = o.error; this.done = o.done; this.reopen = o.reopen; this.audio = o.audio;
    this.onSent = o.onSent || function () {};
    this.selected = null; this.items = [];

    this.t.choices.forEach(function (c, idx) {
      var b = el('button', 'choice'); b.type = 'button';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.tabIndex = idx === 0 ? 0 : -1;
      b.dataset.id = c.id;
      var mark = el('span', 'choice__mark'); mark.setAttribute('aria-hidden', 'true');
      mark.appendChild(svg('<path d="M5 12.5 10 17.5 19 7.5"/>'));
      b.appendChild(mark);
      b.appendChild(el('span', 'choice__text', fmt(c.label, self.names)));
      b.addEventListener('click', function () { self.select(c.id, true); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, d = 0;
        if (k === 'ArrowDown' || k === 'ArrowRight') d = 1; else if (k === 'ArrowUp' || k === 'ArrowLeft') d = -1; else return;
        e.preventDefault();
        var j = (idx + d + self.items.length) % self.items.length;
        self.items[j].focus(); self.select(self.t.choices[j].id, true);
      });
      self.box.appendChild(b); self.items.push(b);
    });

    this.form.addEventListener('submit', function (e) { e.preventDefault(); self.send(); });
  }

  AnswerForm.prototype.select = function (id, userAction) {
    var self = this;
    this.selected = id;
    this.items.forEach(function (b) {
      var on = b.dataset.id === id;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    this.err.hidden = true;
    var wasHidden = this.reply.hidden;
    this.reply.hidden = false;
    if (userAction && this.audio) this.audio.sfx('confirm');
    if (wasHidden) {
      setTimeout(function () {
        try { self.reply.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { /* ignore */ }
      }, 120);
    }
  };

  AnswerForm.prototype.choice = function () {
    var id = this.selected;
    return this.t.choices.filter(function (c) { return c.id === id; })[0] || null;
  };

  AnswerForm.prototype.send = function () {
    var c = this.choice();
    if (!c) {                                    // validation : aucune réponse choisie
      this.err.textContent = fmt(this.t.errorNoChoice, this.names);
      this.err.hidden = false;
      this.box.classList.remove('is-nudge'); void this.box.offsetWidth; this.box.classList.add('is-nudge');
      if (this.items[0]) this.items[0].focus();
      try { this.box.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }); } catch (e) { /* ignore */ }
      return false;
    }
    var url = buildWhatsAppUrl(this.cfg, fmt(c.whatsapp, this.names), this.field.value);
    this.reopen.href = url;
    this.lastUrl = url;
    // Ouvre WhatsApp avec le message PRÉREMPLI. Rien n'est envoyé : elle confirme dans WhatsApp.
    this.reopen.click();
    if (this.audio) this.audio.sfx('confirm');
    this.form.hidden = true;
    this.done.hidden = false;
    this.onSent(url);
    var self = this;
    setTimeout(function () { try { self.done.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }); } catch (e) { /* ignore */ } }, 100);
    return true;
  };

  global.PPInteractions = {
    $: $, $$: $$, el: el, svg: svg, fmt: fmt, clamp: clamp, reduceMotion: reduceMotion,
    Timeline: Timeline, Sequencer: Sequencer, confetti: confetti, buildMontage: buildMontage, SoundUI: SoundUI, Gallery: Gallery, AnswerForm: AnswerForm,
    buildWhatsAppMessage: buildWhatsAppMessage, buildWhatsAppUrl: buildWhatsAppUrl
  };
})(window);
