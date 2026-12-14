/* =============================================================================
   THE PRIVATE PROTOCOL — WHITE EDITION
   app.js — chef d'orchestre : injecte les textes de config.js, enchaîne les
   cinq séquences (transition réutilisable), pilote la musique et les effets.
   ============================================================================= */

(function () {
  'use strict';

  var CFG = window.PROTOCOL_CONFIG;
  var X   = window.PPInteractions;

  /* Erreurs JavaScript : jamais de message désagréable pour elle, seulement la console */
  window.addEventListener('error', function (e) { if (window.console) console.warn('[protocol]', e.message); });
  window.addEventListener('unhandledrejection', function (e) { if (window.console) console.warn('[protocol]', e.reason); });

  if (!CFG || !X) { if (window.console) console.error('[protocol] config.js ou interactions.js introuvable.'); return; }

  var $ = X.$, $$ = X.$$, el = X.el, fmt = function (s) { return X.fmt(s, CFG.names); };
  var T = CFG.texts, TM = CFG.timing || {};
  var reduce = X.reduceMotion();

  /* ───────────────────────── Textes ───────────────────────── */
  function lookup(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, T);
  }
  function bindTexts() {
    $$('[data-cfg]').forEach(function (n) {
      var v = lookup(n.getAttribute('data-cfg'));
      if (typeof v === 'string') n.textContent = fmt(v);
    });
    var ns = $('#noscript-msg'); if (ns && T.noscript) ns.textContent = T.noscript;
  }

  function normParagraph(p) { return typeof p === 'string' ? { text: p } : p; }
  function readTime(text) {
    var t = (TM.readBaseMs || 900) + String(text).length * (TM.readPerCharMs || 22);
    return Math.min(t, TM.readMaxMs || 3600);
  }
  function show(n) { if (n) n.classList.add('is-in'); }

  /* ───────────────────────── Construction du contenu ───────────────────────── */
  var inv = T.invitation;
  function buildInvitation() {
    var title = inv.title || ['THE', 'PRIVATE', 'PROTOCOL'];
    $('#t1').setAttribute('aria-label', title.join(' '));
    var the = $('#inv-the'), main = $('#inv-main');
    var hasThe = title.length > 1;
    the.textContent = hasThe ? title[0] : '';
    (hasThe ? title.slice(1) : title).forEach(function (w, i) {
      var line = el('span', 'line'), s = el('span', null, w);
      s.style.setProperty('--i', i);
      line.appendChild(s); main.appendChild(line);
    });
    var f = $('#inv-for');
    if (CFG.names && CFG.names.her) { f.textContent = fmt(inv.for || ''); f.hidden = false; }
  }

  var accessItems = [];
  function buildAccess() {
    var feed = $('#access-feed');
    T.access.items.forEach(function (it) {
      var li = el('li');
      var msg = el('div', 'msg msg--' + (it.type === 'notification' ? 'notification' : 'analysis'));
      var icon = el('span', 'msg__icon'); icon.setAttribute('aria-hidden', 'true');
      if (it.type === 'notification') {
        icon.appendChild(X.svg('<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'));
      } else {
        icon.appendChild(el('span', 'spin'));
        icon.appendChild(X.svg('<path d="M5.5 12.5 10 17l8.5-9.5"/>', 'tick'));
      }
      msg.appendChild(icon);
      msg.appendChild(el('p', 'msg__title', fmt(it.title)));
      var lines = el('div', 'msg__lines');
      var ps = (it.lines || []).map(function (l, i) {
        var p = el('p', i > 0 && it.type === 'notification' ? 'is-meta' : '', fmt(l));
        lines.appendChild(p); return p;
      });
      msg.appendChild(lines);
      li.appendChild(msg); feed.appendChild(li);
      accessItems.push({ li: li, msg: msg, cfg: it, lines: ps });
    });
  }

  var bd = T.birthday, tiles = [];
  function buildBirthday() {
    var title = bd.title || ['Joyeux', 'anniversaire'];
    var h = $('#t5');
    h.setAttribute('aria-label', title.join(' '));
    title.forEach(function (w, i) {
      var line = el('span', 'line'), sp = el('span', null, w);
      sp.setAttribute('aria-hidden', 'true');
      sp.style.setProperty('--i', i);
      line.appendChild(sp); h.appendChild(line);
    });
    var f = $('#bday-for');
    if (CFG.names && CFG.names.her) { f.textContent = fmt(bd.for || ''); f.hidden = false; }
    var from = $('#bday-from'), txt = CFG.names && CFG.names.me ? fmt(bd.from || '') : '';
    if (txt) from.textContent = txt; else from.hidden = true;
    tiles = X.buildMontage($('#montage'), CFG.photos || []);
  }

  var msgNodes = [];
  function buildMessage() {
    var body = $('#msg-body');
    T.message.paragraphs.map(normParagraph).forEach(function (p) {
      var n = el('p', 'rv' + (p.emphasis ? ' em' : ''), fmt(p.text));
      body.appendChild(n); msgNodes.push(n);
    });
  }

  var finalNodes = [];
  function buildFinal() {
    var body = $('#final-body');
    T.final.paragraphs.forEach(function (t) {
      var n = el('p', 'rv', fmt(t)); body.appendChild(n); finalNodes.push(n);
    });
    var q = el('p', 'rv question', fmt(T.final.question)); q.id = 'final-question';
    var form = $('#answer-form'); form.insertBefore(q, form.firstChild); finalNodes.push(q);
    $('#choices').setAttribute('aria-label', fmt(T.final.choicesAria || 'Ta réponse'));
    $('#reply-text').placeholder = fmt(T.final.placeholder || '');
  }

  /* ───────────────────────── Audio ───────────────────────── */
  var audio = new window.PrivateAudio(CFG.audio);
  var soundUI = new X.SoundUI(audio, T.sound);

  /* ───────────────────────── Galerie & formulaire ───────────────────────── */
  var gallery, answer;
  function buildGallery() {
    gallery = new X.Gallery({
      root: $('#gallery'), photos: CFG.photos, texts: T.memories,
      prev: $('#gal-prev'), next: $('#gal-next'), nextLabel: $('#gal-next-label'), dots: $('#gal-dots'),
      onFinish: function () { goTo(4); }
    });
  }
  function buildForm() {
    answer = new X.AnswerForm({
      cfg: CFG, form: $('#answer-form'), choicesBox: $('#choices'), reply: $('#reply'), field: $('#reply-text'),
      error: $('#form-error'), done: $('#done'), reopen: $('#reopen'), audio: audio
    });
  }

  /* ───────────────────────── Séquences : entrée / sortie ───────────────────────── */
  var seqs = [], current = 0, transitioning = false;
  var tl = null, seqr = null;
  var ENTER_DELAY = 650;      // laisse la séquence entrante apparaître avant de révéler son contenu

  function startSequencer(steps, done) {
    seqr = new X.Sequencer(tl, ENTER_DELAY);
    seqr.play(steps, done);
  }

  var ENTER = {
    1: function () {
      var discovered = false;
      var steps = [
        { run: function () { show($('#inv-for')); show($('#sound')); }, wait: 500 },
        { run: function () { show($('#inv-the')); }, wait: 450 },
        { run: function () { show($('#inv-main')); }, wait: 1500 },
        { run: function () { show($('.tagline', seqs[0])); }, wait: 750 },
        { run: function () { show($('.status', seqs[0])); }, wait: 900 },
        { run: function () { show($('.quote', seqs[0])); }, wait: 1100 },
        { run: function () { show($('#btn-discover')); }, wait: 700 },
        { run: function () { show($('#inv-hint')); }, wait: 0 }
      ];
      startSequencer(steps);

      var btn = $('#btn-discover');
      btn.onclick = function () {
        if (discovered) return;
        discovered = true;
        audio.unlock();                       // premier geste volontaire → le son est autorisé
        audio.sfx('open');
        audio.playCategory(seqs[0].dataset.music);
        var ms = reduce ? 900 : (TM.openingMs || 3600);
        $('.btn__progress', btn).style.transition = 'transform ' + ms + 'ms linear';
        btn.classList.add('is-loading');
        btn.setAttribute('aria-disabled', 'true');
        $('#inv-hint').hidden = true;
        var o = $('#inv-opening'); o.textContent = fmt(inv.opening || ''); o.hidden = false;
        tl.at(0, function () { $('.btn__progress', btn).style.transform = 'scaleX(1)'; });
        tl.at(ms, function () { goTo(2, { sfx: false }); });
      };
    },

    2: function () {
      var steps = [
        { run: function () { show($('.access', seqs[1])); }, wait: 900 },
        { run: function () { show($('.access__intro', seqs[1])); }, wait: readTime(T.access.intro) + 500 }
      ];
      accessItems.forEach(function (it) {
        steps.push({ run: function () { show(it.li); }, wait: it.cfg.type === 'analysis' ? (TM.analysisLoadMs || 1700) : 700 });
        if (it.cfg.type === 'analysis') steps.push({ run: function () { it.msg.classList.add('is-done'); }, wait: 450 });
        it.lines.forEach(function (p, i) {
          steps.push({ run: function () { show(p); }, wait: i === it.lines.length - 1 ? 900 : readTime(p.textContent) });
        });
      });
      steps.push({ run: function () { show($('#btn-access-next')); $('#btn-access-next').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }, wait: 0 });
      startSequencer(steps);
      $('#btn-access-next').onclick = function () { goTo(3); };
    },

    3: function () {
      steps_gallery();
    },

    4: function () {
      var steps = [
        { run: function () { show($('.rule', seqs[3])); show($('#t4')); }, wait: 800 }
      ];
      msgNodes.forEach(function (n) {
        steps.push({ run: function () { show(n); keepInView(n); }, wait: readTime(n.textContent) + (n.classList.contains('em') ? 700 : 400) });
      });
      steps.push({ run: function () { var b = $('#btn-message-next'); show(b); keepInView(b); }, wait: 0 });
      startSequencer(steps);
      $('#btn-message-next').onclick = function () { goTo(5); };
    },

    5: function () {
      var s5 = seqs[4];
      var steps = [
        { run: function () { show($('.eyebrow', s5)); }, wait: 500 },
        { run: function () { show($('#t5')); show($('#bday-for')); audio.sfx('celebrate'); X.confetti($('#confetti')); }, wait: 1500 }
      ];
      tiles.forEach(function (t) { steps.push({ run: function () { show(t); }, wait: 600 }); });
      steps.push({ run: function () { show($('.bday__msg', s5)); keepInView($('.bday__msg', s5)); }, wait: 1000 });
      steps.push({ run: function () { show($('#bday-from')); }, wait: 800 });
      steps.push({ run: function () { var b = $('#btn-birthday-next'); show(b); keepInView(b); }, wait: 0 });
      startSequencer(steps);
      $('#btn-birthday-next').onclick = function () { goTo(6); };
    },

    6: function () {
      audio.sfx('reveal');
      var s5 = seqs[5];
      var steps = [
        { run: function () { show($('.flower-mark', s5)); show($('.eyebrow', s5)); }, wait: 550 },
        { run: function () { show($('#t6')); }, wait: 1300 },
        { run: function () { show($('.subtitle', s5)); }, wait: 1100 }
      ];
      finalNodes.forEach(function (n) {
        steps.push({ run: function () { show(n); keepInView(n); }, wait: readTime(n.textContent) });
      });
      steps.push({ run: function () { show($('#choices')); keepInView($('#choices')); }, wait: 800 });
      steps.push({ run: function () { show($('#btn-send')); show($('.note', s5)); }, wait: 0 });
      startSequencer(steps);
    }
  };

  function steps_gallery() {
    var s3 = seqs[2];
    var nav = $('#gallery-nav');
    var steps = [
      { run: function () { show($('#t3')); }, wait: 700 },
      { run: function () { gallery.activate(); }, wait: 1900 },
      { run: function () { show(nav); }, wait: 0 }
    ];
    startSequencer(steps);
  }

  function keepInView(node) {
    setTimeout(function () {
      try { node.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { /* ignore */ }
    }, 120);
  }

  function leave(n) {
    if (tl) tl.cancel();
    seqr = null;
    if (n === 3 && gallery) gallery.deactivate();
    if (n === 5) { var cl = $('#confetti'); if (cl) cl.textContent = ''; }
  }

  /* ───────────────────────── Transition réutilisable ───────────────────────── */
  function goTo(n, opts) {
    opts = opts || {};
    if (n === current || n < 1 || n > seqs.length) return;
    if (transitioning && !opts.force) return;
    transitioning = true;

    var from = seqs[current - 1], to = seqs[n - 1];
    if (from) {
      leave(current);
      from.classList.remove('is-active');
      from.setAttribute('inert', ''); from.setAttribute('aria-hidden', 'true');
    }
    tl = new X.Timeline();
    to.removeAttribute('inert'); to.setAttribute('aria-hidden', 'false');
    to.classList.add('is-active');
    show($('#sound'));
    current = n;

    if (opts.sfx !== false && from) audio.sfx('transition');
    audio.playCategory(to.dataset.music);

    var head = $('[tabindex="-1"]', to);
    if (head) tl.at(900, function () { try { head.focus({ preventScroll: true }); } catch (e) { /* ignore */ } });

    ENTER[n]();
    setTimeout(function () { transitioning = false; }, reduce ? 200 : 1300);
  }

  /* Un tap sur le texte (hors boutons/champs) passe directement à l'étape suivante */
  function bindSkip() {
    $$('.seq__scroller').forEach(function (sc) {
      sc.addEventListener('click', function (e) {
        if (e.target.closest('button, a, input, textarea, label, select, [role="radio"], .card .btn')) return;
        if (seqr && sc.closest('.seq') === seqs[current - 1]) seqr.skip();
      });
    });
  }

  /* ───────────────────────── Démarrage ───────────────────────── */
  function init() {
    seqs = $$('.seq');
    bindTexts();
    buildInvitation(); buildAccess(); buildMessage(); buildBirthday(); buildFinal();
    buildGallery(); buildForm();
    bindSkip();

    var wanted = parseInt((location.search.match(/[?&]seq=(\d)/) || [])[1], 10);   // ?seq=3 : aller directement à une séquence (tests)
    var start = function () {
      if (wanted >= 2 && wanted <= seqs.length) {
        current = 1; $('#seq-1').classList.remove('is-active');
        goTo(wanted, { sfx: false, force: true });
      } else {
        current = 0; goTo(1, { sfx: false, force: true });
      }
    };

    // On attend (au plus 1,2 s) les polices pour éviter un changement de typographie visible
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1200); })]).then(start, start);

    // Pré-chargement des quatre photos
    (CFG.photos || []).forEach(function (p) { var i = new Image(); i.src = p.src; });

    window.__protocol = { goTo: goTo, audio: audio, gallery: gallery, answer: answer, cfg: CFG };   // utile pour les tests
  }

  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  } catch (err) {
    if (window.console) console.error('[protocol] initialisation impossible', err);
    $$('.rv, .rv-soft').forEach(function (n) { n.classList.add('is-in'); });
    var s1 = document.getElementById('seq-1'); if (s1) s1.classList.add('is-active');
  }
})();
