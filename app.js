(function () {
  'use strict';

  var DATA = window.DATANG_DATA;
  var PLATFORM = window.DATANG_PLATFORM;
  var POSTER = window.DATANG_POSTER;
  var AUDIO = window.DATANG_AUDIO;

  var CODEX_KEY = 'datang_codex_v2';
  var SESSION_KEY = 'datang_session_v2';

  var CN_NUMS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒'];

  var SCENE_POSITIONS = [
    '50% 38%',
    '52% 46%',
    '46% 42%',
    '48% 36%',
    '54% 40%',
    '50% 48%',
    '50% 44%'
  ];

  var STAT_READINGS = [
    '傲骨铮铮不随俗流，乱局里易招暗箭，却最得青史敬重。',
    '善审时度势、藏锋待机，若能守住本心，可成执棋大器。',
    '灵思锦绣、眼界极高，最忌曲高和寡，逢知音则光芒万丈。',
    '临危敢断、锐气逼人，颇有天策破阵之风，唯须防刚极易折。',
    '心有明月不被虚名困锁，纵在红尘险处，亦能全身而退。'
  ];

  var PATH_CYCLE = ['court', 'frontier', 'poet', 'hermit'];

  var state = {
    picks: [],
    choiceMemory: [],
    actIndex: 0,
    locked: false,
    advanceTimer: null,
    pendingAdvanceFn: null,
    guideAsideOpen: false,
    peekPathIdx: -1,
    activeArtSlot: 'a',
    currentSceneSrc: './assets/ui/changan-stage.webp',
    currentMood: 'lantern',
    speechTimer: null,
    speechBridgeFull: '',
    speechPromptFull: '',
    isStreamingSpeech: false,
    result: null,
    viewingCodexOnly: false,
    unlocked: {},
    newlyUnlockedId: null,
    posters: null,
    activePosterIdx: 0
  };

  var toastTimer = null;
  var emberRaf = null;
  var particles = [];
  var mistBands = [];

  function $(id) {
    return document.getElementById(id);
  }

  function setBackgroundInert(isModalOpen) {
    var shell = $('app-shell');
    if (!shell) return;
    if (isModalOpen) {
      shell.setAttribute('aria-hidden', 'true');
      shell.inert = true;
    } else {
      shell.removeAttribute('aria-hidden');
      shell.inert = false;
    }
  }

  function detectFlexGap() {
    if (!document.body) return;
    var flex = document.createElement('div');
    flex.style.position = 'absolute';
    flex.style.visibility = 'hidden';
    flex.style.display = 'flex';
    flex.style.flexDirection = 'column';
    flex.style.rowGap = '1px';
    flex.appendChild(document.createElement('div'));
    flex.appendChild(document.createElement('div'));
    document.body.appendChild(flex);
    var supported = flex.scrollHeight === 1;
    if (flex.parentNode) flex.parentNode.removeChild(flex);
    if (supported) {
      document.documentElement.classList.add('supports-flex-gap');
    }
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isInstantSpeechQuery() {
    return !!(window.location && String(window.location.search || '').indexOf('instant=1') !== -1);
  }

  function showToast(msg) {
    var el = $('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2800);
  }

  // ==========================================================================
  // 分幕沉浸式气象与流雾粒子层（宫灯流萤 / 烽火急火星 / 马嵬斜风夜雨 / 终南破晓云雾）
  // ==========================================================================
  function initWeatherParticles() {
    particles = [];
    mistBands = [];
    var i;
    for (i = 0; i < 36; i += 1) {
      particles.push({
        x: Math.random() * 400,
        y: Math.random() * 380,
        r: 0.9 + Math.random() * 1.9,
        len: 12 + Math.random() * 18,
        speed: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2
      });
    }
    for (i = 0; i < 3; i += 1) {
      mistBands.push({
        x: i * 160 - 60,
        y: 120 + i * 68,
        rx: 130 + i * 28,
        ry: 38 + i * 12,
        vx: 0.16 + i * 0.06,
        phase: i * 1.7
      });
    }
  }

  function startEmberCanvas() {
    if (prefersReducedMotion()) return;
    var canvas = $('ember-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!particles.length) initWeatherParticles();
    if (emberRaf) cancelAnimationFrame(emberRaf);

    function tick() {
      if (document.hidden || $('view-play').hidden) {
        emberRaf = null;
        return;
      }
      var W = 400;
      var H = 390;
      var mood = state.currentMood || 'lantern';
      ctx.clearRect(0, 0, W, H);

      // 1. 流动夜雾/烟霭/云海层（向下漫延包裹器物栏与司辰舞台）
      var m;
      for (m = 0; m < mistBands.length; m += 1) {
        var mb = mistBands[m];
        mb.x += mood === 'crimson' || mood === 'amber' ? mb.vx * 1.9 : mb.vx;
        mb.phase += 0.015;
        if (mb.x - mb.rx > W + 40) mb.x = -mb.rx - 30;

        var mistGrad = ctx.createRadialGradient(mb.x, mb.y, 8, mb.x, mb.y, mb.rx);
        var mAlpha = (0.06 + 0.04 * Math.sin(mb.phase)).toFixed(3);
        if (mood === 'crimson' || mood === 'amber') {
          mistGrad.addColorStop(0, 'rgba(214, 72, 48, ' + mAlpha + ')');
        } else if (mood === 'rain') {
          mistGrad.addColorStop(0, 'rgba(110, 146, 184, ' + mAlpha + ')');
        } else if (mood === 'dawn') {
          mistGrad.addColorStop(0, 'rgba(116, 198, 180, ' + mAlpha + ')');
        } else {
          mistGrad.addColorStop(0, 'rgba(236, 188, 96, ' + mAlpha + ')');
        }
        mistGrad.addColorStop(1, 'rgba(14, 17, 22, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.arc(mb.x, mb.y, mb.rx, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 分幕粒子：马嵬夜雨画斜风银雨丝，潼关烽火画疾飞赤金火星，静夜与破晓画流萤金尘
      var j;
      if (mood === 'rain') {
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        for (j = 0; j < particles.length; j += 1) {
          var rp = particles[j];
          rp.x -= 1.3 + rp.speed * 0.9;
          rp.y += 5.4 + rp.speed * 3.8;
          if (rp.y > H + 20 || rp.x < -20) {
            rp.y = -18 - Math.random() * 40;
            rp.x = Math.random() * (W + 80);
          }
          var rAlpha = rp.y > 290 ? 0.12 : 0.28 + (rp.speed * 0.16);
          ctx.strokeStyle = 'rgba(186, 212, 238, ' + rAlpha.toFixed(2) + ')';
          ctx.beginPath();
          ctx.moveTo(rp.x, rp.y);
          ctx.lineTo(rp.x - rp.len * 0.24, rp.y + rp.len);
          ctx.stroke();
        }
      } else {
        var count = mood === 'crimson' || mood === 'amber' ? 28 : 20;
        for (j = 0; j < count; j += 1) {
          var p = particles[j];
          p.phase += mood === 'crimson' ? 0.08 : 0.04;
          if (mood === 'crimson' || mood === 'amber') {
            p.x += 0.45 + p.speed * 0.6;
            p.y -= 0.7 + p.speed * 0.95;
          } else {
            p.x += Math.sin(p.phase * 0.7) * 0.22;
            p.y -= 0.22 + p.speed * 0.34;
          }
          if (p.y < -8) {
            p.y = H - 20;
            p.x = Math.random() * W;
          }
          if (p.x < -8) p.x = W + 6;
          if (p.x > W + 8) p.x = -6;

          var fadeBottom = p.y > 300 ? Math.max(0.05, 1 - (p.y - 300) / 90) : 1;
          var alpha = (0.2 + 0.48 * (0.5 + 0.5 * Math.sin(p.phase))) * fadeBottom;
          if (mood === 'crimson' || mood === 'amber') {
            ctx.fillStyle = 'rgba(255, 132, 84, ' + alpha.toFixed(2) + ')';
          } else if (mood === 'dawn') {
            ctx.fillStyle = 'rgba(182, 238, 220, ' + alpha.toFixed(2) + ')';
          } else {
            ctx.fillStyle = 'rgba(246, 217, 142, ' + alpha.toFixed(2) + ')';
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      emberRaf = requestAnimationFrame(tick);
    }
    emberRaf = requestAnimationFrame(tick);
  }

  function stopEmberCanvas() {
    if (emberRaf) {
      cancelAnimationFrame(emberRaf);
      emberRaf = null;
    }
  }

  // 双缓冲平滑叠化章节主景（预加载新图完成后再淡入，绝不闪黑或白底）
  function transitionSceneArt(targetSrc, objPos) {
    var imgA = $('stage-art-a');
    var imgB = $('stage-art-b');
    if (!imgA || !imgB) return;

    var curImg = state.activeArtSlot === 'a' ? imgA : imgB;
    var nextImg = state.activeArtSlot === 'a' ? imgB : imgA;

    if (state.currentSceneSrc === targetSrc) {
      curImg.style.objectPosition = objPos || '50% 42%';
      return;
    }

    state.currentSceneSrc = targetSrc;
    var applySwap = function () {
      nextImg.style.objectPosition = objPos || '50% 42%';
      nextImg.classList.add('is-visible');
      curImg.classList.remove('is-visible');
      state.activeArtSlot = state.activeArtSlot === 'a' ? 'b' : 'a';
    };

    nextImg.onload = applySwap;
    nextImg.src = targetSrc;
    if (nextImg.complete) {
      nextImg.onload = null;
      applySwap();
    }
  }

  function preloadChapterScenes() {
    var urls = [
      './assets/ui/stage-feast.webp',
      './assets/ui/stage-war.webp',
      './assets/ui/stage-rain.webp',
      './assets/ui/stage-dawn.webp',
      './assets/ui/guide-urgent.webp'
    ];
    for (var i = 0; i < urls.length; i += 1) {
      var im = new Image();
      im.src = urls[i];
    }
  }

  // ==========================================================================
  // 司辰人声呼吸感逐字倾诉引擎（预占位 0px 零跳动，随时可直选下方选项不阻断）
  // ==========================================================================
  function clearSpeechTimer() {
    if (state.speechTimer) {
      clearTimeout(state.speechTimer);
      state.speechTimer = null;
    }
  }

  function renderSpokenSlice(el, fullStr, count, withCaret) {
    if (!el) return;
    if (!fullStr) {
      el.textContent = '';
      return;
    }
    if (count >= fullStr.length && !withCaret) {
      el.textContent = fullStr;
      return;
    }
    el.innerHTML = '';
    var frag = document.createDocumentFragment();
    var freshStart = Math.max(0, count - 2);
    var solidPart = fullStr.slice(0, freshStart);
    var freshPart = fullStr.slice(freshStart, count);
    var ghostPart = fullStr.slice(count);

    if (solidPart) {
      frag.appendChild(document.createTextNode(solidPart));
    }
    if (freshPart) {
      var freshSpan = document.createElement('span');
      freshSpan.className = 'speech-fresh';
      freshSpan.textContent = freshPart;
      frag.appendChild(freshSpan);
    }
    if (withCaret) {
      var caretSpan = document.createElement('span');
      caretSpan.className = 'speech-caret';
      caretSpan.setAttribute('aria-hidden', 'true');
      frag.appendChild(caretSpan);
    }
    if (ghostPart) {
      var ghostSpan = document.createElement('span');
      ghostSpan.className = 'speech-ghost';
      ghostSpan.setAttribute('aria-hidden', 'true');
      ghostSpan.textContent = ghostPart;
      frag.appendChild(ghostSpan);
    }
    el.appendChild(frag);
  }

  function charCadenceDelay(ch) {
    if (!ch) return 52;
    if ('。！？'.indexOf(ch) !== -1) return 280;
    if ('，；：'.indexOf(ch) !== -1) return 195;
    if (ch === '—') return 110;
    if ('、「」'.indexOf(ch) !== -1) return 85;
    return 52;
  }

  function completeGuideSpeechNow() {
    clearSpeechTimer();
    state.isStreamingSpeech = false;
    var guideStage = $('guide-stage');
    if (guideStage) guideStage.classList.remove('is-speaking');
    var bridgeEl = $('guide-bridge-text');
    var promptEl = $('q-title-text');
    if (bridgeEl && state.speechBridgeFull) {
      bridgeEl.textContent = state.speechBridgeFull;
    }
    if (promptEl && state.speechPromptFull) {
      promptEl.textContent = state.speechPromptFull;
    }
  }

  function streamGuideSpeech(bridgeStr, promptStr, instant) {
    clearSpeechTimer();
    state.speechBridgeFull = bridgeStr || '';
    state.speechPromptFull = promptStr || '';

    var bridgeEl = $('guide-bridge-text');
    var promptEl = $('q-title-text');
    var guideStage = $('guide-stage');

    if (bridgeEl) {
      if (state.speechBridgeFull) {
        bridgeEl.hidden = false;
        bridgeEl.setAttribute('aria-label', state.speechBridgeFull);
      } else {
        bridgeEl.hidden = true;
        bridgeEl.removeAttribute('aria-label');
      }
    }
    if (promptEl) {
      promptEl.setAttribute('aria-label', state.speechPromptFull);
    }

    if (instant || prefersReducedMotion() || isInstantSpeechQuery()) {
      completeGuideSpeechNow();
      return;
    }

    state.isStreamingSpeech = true;
    if (guideStage) guideStage.classList.add('is-speaking');

    var bLen = state.speechBridgeFull.length;
    var pLen = state.speechPromptFull.length;
    var bIdx = 0;
    var pIdx = 0;

    // 预占位：第 0 毫秒即锁定完整折行与高度，下方三枚牙牌全程 0px 不抖动
    if (bLen > 0) {
      renderSpokenSlice(bridgeEl, state.speechBridgeFull, 0, true);
      renderSpokenSlice(promptEl, state.speechPromptFull, 0, false);
    } else {
      renderSpokenSlice(promptEl, state.speechPromptFull, 0, true);
    }

    function step() {
      if (!state.isStreamingSpeech) return;

      if (bIdx < bLen) {
        bIdx += 1;
        var bCh = state.speechBridgeFull.charAt(bIdx - 1);
        var bDone = bIdx >= bLen;
        renderSpokenSlice(bridgeEl, state.speechBridgeFull, bIdx, !bDone);
        if (bDone) {
          renderSpokenSlice(promptEl, state.speechPromptFull, 0, true);
          state.speechTimer = setTimeout(step, 260);
        } else {
          state.speechTimer = setTimeout(step, charCadenceDelay(bCh));
        }
        return;
      }

      if (pIdx < pLen) {
        pIdx += 1;
        var pCh = state.speechPromptFull.charAt(pIdx - 1);
        var pDone = pIdx >= pLen;
        renderSpokenSlice(promptEl, state.speechPromptFull, pIdx, true);
        if (pDone) {
          state.speechTimer = setTimeout(function () {
            completeGuideSpeechNow();
          }, 260);
        } else {
          state.speechTimer = setTimeout(step, charCadenceDelay(pCh));
        }
      } else {
        completeGuideSpeechNow();
      }
    }

    state.speechTimer = setTimeout(step, 70);
  }

  function calcPolygonCoords(cx, cy, maxR, stats) {
    var coords = [];
    for (var i = 0; i < 5; i += 1) {
      var val = Math.max(28, Math.min(100, stats[i] || 50)) / 100;
      var ang = -Math.PI / 2 + (Math.PI * 2 * i) / 5;
      coords.push({
        x: Number((cx + Math.cos(ang) * maxR * val).toFixed(1)),
        y: Number((cy + Math.sin(ang) * maxR * val).toFixed(1))
      });
    }
    return coords;
  }

  function calcPolygonPoints(cx, cy, maxR, stats) {
    var coords = calcPolygonCoords(cx, cy, maxR, stats);
    var pts = [];
    for (var i = 0; i < coords.length; i += 1) {
      pts.push(coords[i].x + ',' + coords[i].y);
    }
    return pts.join(' ');
  }

  function formatVerticalSeal(name) {
    var chars = POSTER.getSealChars(name);
    return {
      rightCol: chars.charAt(0) + chars.charAt(1),
      leftCol: chars.charAt(2) + chars.charAt(3)
    };
  }

  function getStatGrade(score) {
    if (score >= 95) return { text: '冠绝', isPeak: true };
    if (score >= 88) return { text: '极臻', isPeak: true };
    if (score >= 78) return { text: '上乘', isPeak: false };
    return { text: '清通', isPeak: false };
  }

  function updateCodexBadge() {
    var count = Object.keys(state.unlocked).length;
    var label = '风骨录 ' + count + '/' + DATA.HEROES.length;
    var t1 = $('codex-count-text');
    var t2 = $('codex-count-text-res');
    if (t1) t1.textContent = label;
    if (t2) t2.textContent = label;
  }

  function setWhisperText(text, flash) {
    var wrap = $('ward-whisper');
    var txt = $('whisper-text');
    if (!wrap || !txt) return;
    txt.textContent = text;
    if (flash) {
      wrap.classList.add('is-flash');
      setTimeout(function () {
        wrap.classList.remove('is-flash');
      }, 900);
    }
  }

  function updateHorizonStops(actIdx) {
    var stops = document.querySelectorAll('#ward-map-svg .route-stop');
    for (var i = 0; i < stops.length; i += 1) {
      var cls = 'route-stop';
      if (i < actIdx) cls += ' is-done';
      else if (i === actIdx) cls += ' is-current';
      stops[i].className = cls;
    }
  }

  function previewOptionOnAstrolabe(optId) {
    var previewPoly = $('preview-radar-poly');
    if (!previewPoly) return;
    if (!optId) {
      previewPoly.setAttribute('opacity', '0');
      return;
    }
    var hypPicks = state.picks.slice(0, state.actIndex);
    hypPicks.push(optId);
    var hyp = DATA.computeLiveState(hypPicks);
    previewPoly.setAttribute('points', calcPolygonPoints(80, 80, 31, hyp.stats));
    previewPoly.setAttribute('opacity', '1');
  }

  function findOptObj(qIdx, optId) {
    var q = DATA.QUESTIONS[qIdx];
    if (!q) return null;
    for (var i = 0; i < q.options.length; i += 1) {
      if (q.options[i].id === optId) return q.options[i];
    }
    return null;
  }

  function buildGuideAsideText(live) {
    if (state.actIndex === 0) {
      return '司辰批命：五维星盘尚在混沌，今夜落子先看你重权柄、重情义还是重自由。';
    }
    var topIdx = 0;
    var lowIdx = 0;
    for (var i = 1; i < 5; i += 1) {
      if (live.stats[i] > live.stats[topIdx]) topIdx = i;
      if (live.stats[i] < live.stats[lowIdx]) lowIdx = i;
    }
    return (
      '司辰批命：你「' +
      DATA.STAT_LABELS[topIdx] +
      '」最盛而「' +
      DATA.STAT_LABELS[lowIdx] +
      '」内敛——' +
      STAT_READINGS[topIdx]
    );
  }

  function syncGuideAsideUI(live) {
    var asideEl = $('guide-aside-text');
    var btnEl = $('btn-guide-aside');
    if (!asideEl) return;
    if (state.guideAsideOpen) {
      asideEl.textContent = buildGuideAsideText(live);
      asideEl.hidden = false;
      if (btnEl) {
        btnEl.textContent = '收起 ▴';
        btnEl.classList.add('is-open');
      }
    } else {
      asideEl.hidden = true;
      if (btnEl) {
        btnEl.textContent = '观相 ▾';
        btnEl.classList.remove('is-open');
      }
    }
  }

  function renderStageAndAct(renderOpts) {
    var opts = renderOpts || {};
    var q = DATA.QUESTIONS[state.actIndex];
    if (!q) return;
    var activePicks = state.picks.slice(0, state.actIndex);
    var live = DATA.computeLiveState(activePicks);

    state.currentMood = q.mood || 'lantern';
    var playEl = $('view-play');
    if (playEl) {
      playEl.className = 'play-layout stage-mood-' + state.currentMood;
    }
    if (document.body) {
      document.body.setAttribute('data-mood', state.currentMood);
    }

    var eraSub = $('brand-era-sub');
    if (eraSub) {
      eraSub.textContent = q.year || '长安十二时辰 · 七幕生死抉择';
    }

    transitionSceneArt(
      q.sceneImage || './assets/ui/changan-stage.webp',
      SCENE_POSITIONS[state.actIndex] || '50% 42%'
    );
    state.rumorCycleIdx = state.actIndex;
    setWhisperText(q.rumor, false);

    var deg = q.shichenIdx * 30;
    var needle = $('sundial-needle');
    if (needle) {
      needle.setAttribute('transform', 'rotate(' + deg + ' 80 80)');
    }

    var livePoly = $('live-radar-poly');
    if (livePoly) {
      livePoly.setAttribute('points', calcPolygonPoints(80, 80, 31, live.stats));
    }
    previewOptionOnAstrolabe(null);

    var total = DATA.QUESTIONS.length;
    var stepRatio = state.actIndex / (total - 1);
    var offsetPx = Math.round(3 + stepRatio * 15);
    $('fish-sprite-l').style.left = offsetPx + 'px';
    $('fish-sprite-r').style.right = offsetPx + 'px';

    var claspHint = state.actIndex === total - 1 ? '双鲤将合' : state.actIndex >= 3 ? '双鲤渐近' : '双鲤待合';
    $('tally-count-label').textContent = claspHint + ' · ' + (CN_NUMS[state.actIndex] || '壹') + '之柒';

    var leadBadge = $('lead-path-badge');
    if (leadBadge) {
      leadBadge.textContent = state.actIndex === 0 ? '初入长安' : DATA.PATHS[live.leadPath].name;
    }

    $('btn-prev-act').hidden = state.actIndex === 0;
    $('q-act-name').textContent = q.actLabel + ' · ' + q.shichen;
    $('q-loc-name').textContent = q.location;

    var isUrgent = q.guideMood === 'urgent';
    var guideStage = $('guide-stage');
    var guideImg = $('guide-portrait-img');
    var guideRole = $('guide-role-pill');
    if (guideStage) {
      var keepVoicing = guideStage.classList.contains('is-voicing');
      guideStage.className = 'guide-stage' + (isUrgent ? ' is-urgent' : '') + (keepVoicing ? ' is-voicing' : '');
    }
    if (guideImg) {
      guideImg.src = isUrgent ? './assets/ui/guide-urgent.webp' : './assets/ui/guide-calm.webp';
      guideImg.alt = isUrgent ? '钦天监执灯司辰烽火急报肖像' : '钦天监执灯司辰静夜执灯肖像';
    }
    if (guideRole) {
      guideRole.textContent = isUrgent ? '烽火急报 · 钦天监司辰' : '执灯引路 · 钦天监司辰';
    }

    var bridgeText = '';
    var prevOptId = '';
    if (state.actIndex > 0 && state.picks[state.actIndex - 1]) {
      prevOptId = state.picks[state.actIndex - 1];
      var prevOpt = findOptObj(state.actIndex - 1, prevOptId);
      if (prevOpt && prevOpt.bridge) {
        bridgeText = prevOpt.bridge;
      }
    }

    streamGuideSpeech(bridgeText, q.guideIntro, !!opts.instantSpeech);
    if (AUDIO) {
      AUDIO.setMood(state.currentMood);
      if (!opts.silentAudio) {
        AUDIO.speakAct(state.actIndex, prevOptId, bridgeText, q.guideIntro);
      }
    }
    syncGuideAsideUI(live);

    var rememberedId = state.choiceMemory[state.actIndex] || null;
    var list = $('slips-list');
    list.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < q.options.length; i += 1) {
      var opt = q.options[i];
      var isRemembered = rememberedId === opt.id;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'edict-slip' + (isRemembered ? ' was-picked' : '');
      btn.setAttribute('data-opt-id', opt.id);

      var seal = document.createElement('span');
      seal.className = 'slip-seal';
      seal.setAttribute('aria-hidden', 'true');
      seal.textContent = isRemembered ? '已选' : opt.seal || '甲';

      var body = document.createElement('span');
      body.className = 'slip-body';

      var cue = document.createElement('span');
      cue.className = 'slip-cue';
      cue.textContent = opt.cue || '';

      var txt = document.createElement('span');
      txt.className = 'slip-text';
      txt.textContent = opt.text;

      body.appendChild(cue);
      body.appendChild(txt);
      btn.appendChild(seal);
      btn.appendChild(body);
      frag.appendChild(btn);
    }
    list.appendChild(frag);
  }

  function renderResultView(result) {
    var hero = result.hero;
    var pathInfo = result.pathInfo;

    $('res-hero-img').src = hero.image;
    $('res-hero-img').alt = hero.name + '敦煌重彩画卷';
    $('res-path-pill').textContent = pathInfo.badge;
    $('res-match-pill').textContent = '契合度 ' + result.matchPct + '%';
    $('res-hero-name').textContent = hero.name;
    $('res-hero-courtesy').textContent = hero.courtesy;
    $('res-hero-role').textContent = hero.role;

    var sealCols = formatVerticalSeal(hero.name);
    $('seal-col-left').textContent = sealCols.leftCol;
    $('seal-col-right').textContent = sealCols.rightCol;

    $('res-era-scene').textContent = '历史镜像 · ' + hero.eraScene;
    $('res-hero-quote').textContent = '「' + hero.quote + '」';
    $('res-hero-verdict').textContent = hero.verdict;

    var coords = calcPolygonCoords(60, 60, 48, result.stats);
    var polyPts = [];
    var dotEls = document.querySelectorAll('#res-radar-dots .res-radar-dot');
    for (var d = 0; d < coords.length; d += 1) {
      polyPts.push(coords[d].x + ',' + coords[d].y);
      if (dotEls[d]) {
        dotEls[d].setAttribute('cx', String(coords[d].x));
        dotEls[d].setAttribute('cy', String(coords[d].y));
      }
    }
    $('res-radar-poly').setAttribute('points', polyPts.join(' '));

    var ledgerWrap = $('res-stats-bars');
    ledgerWrap.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < DATA.STAT_LABELS.length; i += 1) {
      var score = result.stats[i];
      var grade = getStatGrade(score);
      var row = document.createElement('div');
      row.className = 'stat-row';

      var nm = document.createElement('span');
      nm.className = 'stat-name';
      nm.textContent = DATA.STAT_LABELS[i];

      var gr = document.createElement('span');
      gr.className = 'stat-grade' + (grade.isPeak ? ' is-peak' : '');
      gr.textContent = grade.text;

      var val = document.createElement('span');
      val.className = 'stat-val';
      val.textContent = String(score);

      row.appendChild(nm);
      row.appendChild(gr);
      row.appendChild(val);
      frag.appendChild(row);
    }
    ledgerWrap.appendChild(frag);

    $('res-ally-rel').textContent = '盛唐知音 · ' + hero.ally.relation.split(' · ')[0];
    $('res-ally-name').textContent = hero.ally.name;
    $('res-ally-callout').textContent = hero.ally.callout;

    $('res-rival-rel').textContent = '宿命镜像 · ' + hero.rival.relation;
    $('res-rival-name').textContent = hero.rival.name;
    $('res-rival-note').textContent = hero.rival.note;

    var resumeBtn = $('btn-resume-quiz');
    if (state.viewingCodexOnly && state.picks.length < DATA.QUESTIONS.length) {
      resumeBtn.hidden = false;
      resumeBtn.textContent = '← 返回' + (DATA.QUESTIONS[state.actIndex].actLabel || '当前幕') + '继续抉择';
    } else {
      resumeBtn.hidden = true;
    }
  }

  async function saveProgress() {
    await PLATFORM.setStorageData(CODEX_KEY, state.unlocked);
    await PLATFORM.setStorageData(SESSION_KEY, {
      picks: state.picks,
      choiceMemory: state.choiceMemory,
      actIndex: state.actIndex,
      finished: !!(state.result && !state.viewingCodexOnly),
      heroId: state.result && !state.viewingCodexOnly ? state.result.hero.id : null
    });
  }

  async function enterResultPhase(result, options) {
    var opts = options || {};
    var skipCeremony = !!opts.skipCeremony;
    var codexInspect = !!opts.codexInspect;

    completeGuideSpeechNow();
    stopEmberCanvas();
    if (AUDIO) {
      AUDIO.enterResultAtmosphere(!skipCeremony && !prefersReducedMotion());
    }
    state.result = result;
    state.viewingCodexOnly = codexInspect;
    state.posters = null;

    var heroId = result.hero.id;
    if (!codexInspect) {
      if (!state.unlocked[heroId]) {
        state.newlyUnlockedId = heroId;
      }
      state.unlocked[heroId] = {
        ts: Date.now(),
        matchPct: result.matchPct,
        stats: result.stats.slice(),
        pathRatios: result.pathRatios
      };
      updateCodexBadge();
      await saveProgress();
    }

    if (!skipCeremony && !prefersReducedMotion()) {
      $('view-play').hidden = true;
      $('view-result').hidden = true;
      $('view-ceremony').hidden = false;
      PLATFORM.hapticHeavySeal();
      await new Promise(function (resolve) {
        setTimeout(resolve, 1280);
      });
    }

    renderResultView(result);
    $('view-play').hidden = true;
    $('view-ceremony').hidden = true;
    $('view-result').hidden = false;
    state.locked = false;
    window.scrollTo(0, 0);

    PLATFORM.startCardGyro(function (tx, ty) {
      var stage = $('hero-portrait-stage');
      if (!stage) return;
      var sx = Math.round(50 + tx * 34);
      var sy = Math.round(38 + ty * 26);
      stage.style.setProperty('--sheen-x', sx + '%');
      stage.style.setProperty('--sheen-y', sy + '%');
    });

    setTimeout(function () {
      if (state.result === result && !state.posters) {
        POSTER.generateDualPosters(result, DATA.STAT_LABELS)
          .then(function (res) {
            if (state.result === result) state.posters = res;
          })
          .catch(function () {});
      }
    }, 100);
  }

  async function ensurePosters() {
    if (state.posters) return state.posters;
    if (!state.result) return null;
    state.posters = await POSTER.generateDualPosters(state.result, DATA.STAT_LABELS);
    return state.posters;
  }

  function stampSquareSeal(btnEl) {
    if (!btnEl || prefersReducedMotion()) return;
    var seal = document.createElement('span');
    seal.className = 'tap-wax-seal';
    seal.setAttribute('aria-hidden', 'true');
    seal.textContent = '批红';
    btnEl.appendChild(seal);
  }

  function pulseFishChamber() {
    var fc = $('fish-chamber');
    if (!fc) return;
    fc.classList.add('is-gleam');
    setTimeout(function () {
      fc.classList.remove('is-gleam');
    }, 360);
  }

  function flushPendingAdvance() {
    if (state.advanceTimer) {
      clearTimeout(state.advanceTimer);
      state.advanceTimer = null;
    }
    var fn = state.pendingAdvanceFn;
    state.pendingAdvanceFn = null;
    if (typeof fn === 'function') {
      fn();
    }
  }

  function handleOptionPick(optId, btnEl) {
    if (state.locked) return;
    var optObj = findOptObj(state.actIndex, optId);
    if (!optObj) return;
    state.locked = true;

    // 即使司辰尚未说完或正在播报，用户随时点击牙牌立即切断旧语音并响应，绝不阻断选择
    completeGuideSpeechNow();
    if (AUDIO) {
      AUDIO.stopVoice();
      AUDIO.playSlipTap();
    }

    var allSlips = $('slips-list').children;
    for (var i = 0; i < allSlips.length; i += 1) {
      if (allSlips[i] === btnEl) {
        allSlips[i].classList.remove('was-picked');
        allSlips[i].classList.add('is-picked');
      } else {
        allSlips[i].classList.add('is-fading');
      }
    }

    stampSquareSeal(btnEl);
    pulseFishChamber();
    PLATFORM.hapticTap('medium');

    state.picks[state.actIndex] = optId;
    state.picks.length = state.actIndex + 1;
    state.choiceMemory[state.actIndex] = optId;

    var newLive = DATA.computeLiveState(state.picks);
    $('live-radar-poly').setAttribute('points', calcPolygonPoints(80, 80, 31, newLive.stats));
    previewOptionOnAstrolabe(null);

    var total = DATA.QUESTIONS.length;
    var nextStepRatio = Math.min(1, (state.actIndex + 1) / (total - 1));
    var nextOffsetPx = Math.round(3 + nextStepRatio * 15);
    $('fish-sprite-l').style.left = nextOffsetPx + 'px';
    $('fish-sprite-r').style.right = nextOffsetPx + 'px';

    var isFinalAct = state.actIndex >= total - 1;
    if (prefersReducedMotion()) {
      if (isFinalAct) {
        enterResultPhase(DATA.evaluateFate(state.picks), { skipCeremony: true, codexInspect: false });
      } else {
        state.actIndex += 1;
        renderStageAndAct({ instantSpeech: true });
        saveProgress();
        state.locked = false;
      }
      return;
    }

    state.pendingAdvanceFn = function () {
      if (isFinalAct) {
        var finalRes = DATA.evaluateFate(state.picks);
        enterResultPhase(finalRes, { skipCeremony: false, codexInspect: false });
        return;
      }
      var edictStage = $('edict-stage');
      if (edictStage) edictStage.classList.add('is-switching');
      state.actIndex += 1;
      renderStageAndAct({ instantSpeech: false });
      saveProgress();
      state.locked = false;
      requestAnimationFrame(function () {
        if (edictStage) edictStage.classList.remove('is-switching');
      });
    };

    state.advanceTimer = setTimeout(flushPendingAdvance, 210);
  }

  function handlePrevAct() {
    if (state.pendingAdvanceFn) flushPendingAdvance();
    if (state.locked || state.actIndex <= 0) return;
    PLATFORM.hapticTap('light');
    state.actIndex -= 1;
    state.picks = state.choiceMemory.slice(0, state.actIndex);
    renderStageAndAct({ instantSpeech: false });
    saveProgress();
  }

  function toggleGuideAside() {
    PLATFORM.hapticTap('light');
    state.guideAsideOpen = !state.guideAsideOpen;
    var live = DATA.computeLiveState(state.picks.slice(0, state.actIndex));
    syncGuideAsideUI(live);
  }

  function resumeActiveQuiz() {
    if (state.locked) return;
    PLATFORM.stopCardGyro();
    PLATFORM.hapticTap('light');
    state.viewingCodexOnly = false;
    state.result = null;
    state.posters = null;
    $('view-result').hidden = true;
    $('view-ceremony').hidden = true;
    $('view-play').hidden = false;
    renderStageAndAct({ instantSpeech: true });
    startEmberCanvas();
    window.scrollTo(0, 0);
  }

  function restartJourney() {
    if (state.locked) return;
    PLATFORM.stopCardGyro();
    PLATFORM.hapticTap('light');
    state.picks = [];
    state.choiceMemory = [];
    state.actIndex = 0;
    state.guideAsideOpen = false;
    state.result = null;
    state.viewingCodexOnly = false;
    state.posters = null;
    $('view-result').hidden = true;
    $('view-ceremony').hidden = true;
    $('view-play').hidden = false;
    renderStageAndAct({ instantSpeech: false });
    startEmberCanvas();
    saveProgress();
    window.scrollTo(0, 0);
  }

  function openCodexModal() {
    if (state.pendingAdvanceFn) flushPendingAdvance();
    var grid = $('codex-grid');
    grid.innerHTML = '';
    var unlockedCount = Object.keys(state.unlocked).length;
    $('codex-summary-text').textContent =
      '已点亮 ' + unlockedCount + ' / ' + DATA.HEROES.length + ' 位大唐人物 · 轻触画卷可览命笺';

    var frag = document.createDocumentFragment();
    var targetScrollItem = null;
    for (var i = 0; i < DATA.HEROES.length; i += 1) {
      var h = DATA.HEROES[i];
      var record = state.unlocked[h.id];
      var isUnlocked = !!record;
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'codex-item' + (isUnlocked ? '' : ' is-locked');
      item.setAttribute('data-codex-hero', h.id);

      var wrap = document.createElement('div');
      wrap.className = 'codex-thumb-wrap';
      var img = document.createElement('img');
      img.className = 'codex-thumb';
      img.src = h.image;
      img.alt = isUnlocked ? h.name : '未解锁人物剪影';
      wrap.appendChild(img);

      if (!isUnlocked) {
        var lockTag = document.createElement('span');
        lockTag.className = 'codex-lock-badge';
        lockTag.textContent = '待相逢';
        wrap.appendChild(lockTag);
      } else if (state.newlyUnlockedId === h.id) {
        var newTag = document.createElement('span');
        newTag.className = 'codex-new-badge';
        newTag.textContent = '新识';
        wrap.appendChild(newTag);
        targetScrollItem = item;
      }

      var meta = document.createElement('div');
      meta.className = 'codex-meta';
      var nm = document.createElement('div');
      nm.className = 'codex-hero-name';
      nm.textContent = isUnlocked ? h.name : '？？？';
      var pt = document.createElement('div');
      pt.className = 'codex-hero-path';
      pt.textContent = DATA.PATHS[h.path].short + ' · ' + (isUnlocked ? h.role.split(' · ')[0] : '未知命格');

      meta.appendChild(nm);
      meta.appendChild(pt);
      item.appendChild(wrap);
      item.appendChild(meta);
      frag.appendChild(item);
    }
    grid.appendChild(frag);
    setBackgroundInert(true);
    $('modal-codex').hidden = false;

    if (targetScrollItem && typeof targetScrollItem.scrollIntoView === 'function') {
      setTimeout(function () {
        targetScrollItem.scrollIntoView({ block: 'nearest' });
      }, 40);
    }
  }

  function closeCodexModal() {
    $('modal-codex').hidden = true;
    if ($('modal-poster').hidden) {
      setBackgroundInert(false);
    }
  }

  function syncPosterTabUI(idx) {
    state.activePosterIdx = idx;
    var t1 = $('tab-poster-1');
    var t2 = $('tab-poster-2');
    if (idx === 0) {
      t1.classList.add('is-active');
      t1.setAttribute('aria-selected', 'true');
      t2.classList.remove('is-active');
      t2.setAttribute('aria-selected', 'false');
      if (state.posters) $('poster-preview-img').src = state.posters.mainPoster;
    } else {
      t1.classList.remove('is-active');
      t1.setAttribute('aria-selected', 'false');
      t2.classList.add('is-active');
      t2.setAttribute('aria-selected', 'true');
      if (state.posters) $('poster-preview-img').src = state.posters.calloutPoster;
    }
  }

  function openPosterModal(posters, startIdx, modeTip) {
    state.posters = posters;
    syncPosterTabUI(startIdx || 0);
    $('poster-modal-tip').textContent = modeTip || '长按或右键上方画卷即可存图';
    setBackgroundInert(true);
    $('modal-poster').hidden = false;
  }

  function closePosterModal() {
    $('modal-poster').hidden = true;
    if ($('modal-codex').hidden) {
      setBackgroundInert(false);
    }
  }

  async function onPublishClick() {
    if (!state.result) return;
    var btn = $('btn-publish-note');
    btn.disabled = true;
    btn.textContent = '正在绘制泥金双图笺…';
    try {
      var posters = await ensurePosters();
      var res = await PLATFORM.publishTangNote(posters.mainPoster, posters.calloutPoster, state.result.hero);
      if (!res.ok) {
        openPosterModal(posters, 0, '长按或右键上方画卷可存图');
      }
    } catch (err) {
      showToast('战报绘制受阻，请稍后再试');
    } finally {
      btn.disabled = false;
      btn.textContent = '晒出长安命笺 · 双图发笔记';
    }
  }

  async function onSaveAlbumClick() {
    if (!state.result) return;
    try {
      var posters = await ensurePosters();
      var res = await PLATFORM.saveToAlbum(posters.mainPoster);
      if (res.ok) {
        showToast('本命风骨笺已存入系统相册');
      } else {
        openPosterModal(posters, 0, '长按或右键上方画卷即可存图');
      }
    } catch (err) {
      showToast('保存未完成，请重试');
    }
  }

  async function onCommentCallClick() {
    if (!state.result) return;
    try {
      var posters = await ensurePosters();
      var res = await PLATFORM.openCommentCallout(posters.calloutPoster, state.result.hero);
      if (!res.ok) {
        openPosterModal(posters, 1, '长按或右键寻人帖即可存图');
      }
    } catch (err) {
      showToast('唤起评论区未成功，请重试');
    }
  }

  function bindEvents() {
    var slipsList = $('slips-list');
    slipsList.addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== this) {
        if (target.classList && target.classList.contains('edict-slip')) {
          var optId = target.getAttribute('data-opt-id');
          if (optId) handleOptionPick(optId, target);
          return;
        }
        target = target.parentNode;
      }
    });

    slipsList.addEventListener('pointerover', function (e) {
      if (state.locked) return;
      var target = e.target;
      while (target && target !== this) {
        if (target.classList && target.classList.contains('edict-slip')) {
          previewOptionOnAstrolabe(target.getAttribute('data-opt-id'));
          return;
        }
        target = target.parentNode;
      }
    });
    slipsList.addEventListener('pointerleave', function () {
      if (!state.locked) previewOptionOnAstrolabe(null);
    });

    $('btn-guide-portrait').addEventListener('click', toggleGuideAside);
    $('btn-guide-aside').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleGuideAside();
    });

    function syncAudioControlsUI(st) {
      var btns = [$('btn-audio-toggle'), $('btn-audio-toggle-res')];
      var soundActive = !st.muted && !st.pendingUnlock;
      for (var i = 0; i < btns.length; i += 1) {
        var b = btns[i];
        if (!b) continue;
        b.classList.toggle('is-muted', !!st.muted);
        b.classList.toggle('is-pending', !!st.pendingUnlock && !st.muted);
        b.classList.toggle('is-speaking', !!st.speaking);
        b.setAttribute('aria-pressed', soundActive ? 'true' : 'false');
        b.setAttribute(
          'aria-label',
          st.muted || st.pendingUnlock ? '开启氛围音与司辰播报' : '关闭氛围音与司辰播报'
        );
      }
      var voiceBtn = $('btn-guide-voice');
      var voiceLbl = $('guide-voice-label');
      var guideStage = $('guide-stage');
      if (voiceBtn) {
        voiceBtn.classList.toggle('is-voicing', !!st.speaking);
        voiceBtn.classList.toggle('is-muted', !!st.muted);
      }
      if (voiceLbl) {
        if (st.muted) voiceLbl.textContent = '静音';
        else if (st.speaking) voiceLbl.textContent = '播报中';
        else if (st.pendingUnlock) voiceLbl.textContent = '听音';
        else voiceLbl.textContent = '重播';
      }
      if (guideStage) {
        guideStage.classList.toggle('is-voicing', !!st.speaking);
      }
    }

    function onAudioToggleClick() {
      if (!AUDIO) return;
      PLATFORM.hapticTap('light');
      var nowMuted = AUDIO.toggleMuted();
      showToast(nowMuted ? '已静音长安声境与司辰播报' : '已开启长安声境与司辰播报');
    }

    if ($('btn-audio-toggle')) {
      $('btn-audio-toggle').addEventListener('click', onAudioToggleClick);
    }
    if ($('btn-audio-toggle-res')) {
      $('btn-audio-toggle-res').addEventListener('click', onAudioToggleClick);
    }
    if ($('btn-guide-voice')) {
      $('btn-guide-voice').addEventListener('click', function (e) {
        e.stopPropagation();
        if (!AUDIO) return;
        PLATFORM.hapticTap('light');
        AUDIO.replayOrToggleActVoice();
      });
    }
    if (AUDIO) {
      AUDIO.onStateChange(syncAudioControlsUI);
    }

    // 轻触台词文本区：若司辰正在慢慢倾诉，可一键立即显全整句（不阻断，照顾急性子读者）
    $('guide-dialogue').addEventListener('click', function (e) {
      var tgt = e.target;
      while (tgt && tgt !== this) {
        if (tgt.id === 'btn-guide-aside' || tgt.id === 'btn-guide-voice') return;
        tgt = tgt.parentNode;
      }
      if (state.isStreamingSpeech) {
        completeGuideSpeechNow();
      }
    });

    // 轻触风声夜报条可轮览长安七处坊驿暗流
    $('ward-whisper').addEventListener('click', function () {
      var cur = typeof state.rumorCycleIdx === 'number' ? state.rumorCycleIdx : state.actIndex;
      var nextIdx = (cur + 1) % DATA.QUESTIONS.length;
      state.rumorCycleIdx = nextIdx;
      var rq = DATA.QUESTIONS[nextIdx];
      if (rq) {
        PLATFORM.hapticTap('light');
        setWhisperText('【' + rq.location + '】' + rq.rumor, true);
      }
    });

    $('sundial-dock').addEventListener('click', function () {
      PLATFORM.hapticTap('light');
      state.peekPathIdx = (state.peekPathIdx + 1) % PATH_CYCLE.length;
      var pk = PATH_CYCLE[state.peekPathIdx];
      var pInfo = DATA.PATHS[pk];
      setWhisperText('【' + pInfo.name + '】' + pInfo.desc, true);
    });

    var touchStartX = 0;
    var touchStartY = 0;
    var edictStage = $('edict-stage');
    edictStage.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    edictStage.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
      if (dx > 64 && dy < 42 && state.actIndex > 0 && !state.locked) {
        handlePrevAct();
      }
    }, { passive: true });

    $('btn-prev-act').addEventListener('click', handlePrevAct);
    $('btn-resume-quiz').addEventListener('click', resumeActiveQuiz);
    $('btn-restart').addEventListener('click', restartJourney);
    $('btn-open-codex').addEventListener('click', openCodexModal);
    $('btn-open-codex-res').addEventListener('click', openCodexModal);
    $('btn-close-codex').addEventListener('click', closeCodexModal);

    $('modal-codex').addEventListener('click', function (e) {
      if (e.target === this) {
        closeCodexModal();
        return;
      }
      var node = e.target;
      while (node && node !== this) {
        if (node.hasAttribute && node.hasAttribute('data-codex-hero')) {
          var hid = node.getAttribute('data-codex-hero');
          var savedSnap = state.unlocked[hid];
          if (!savedSnap) {
            showToast('此人物尚未相逢，重入长安走出不同抉择即可点亮');
            return;
          }
          var hero = DATA.getHeroById(hid);
          if (hero) {
            var isMidQuiz = $('view-result').hidden || state.viewingCodexOnly;
            var snapObj = typeof savedSnap === 'object' ? savedSnap : {};
            closeCodexModal();
            enterResultPhase(
              {
                hero: hero,
                pathInfo: DATA.PATHS[hero.path],
                stats: Array.isArray(snapObj.stats) ? snapObj.stats.slice() : hero.baseStats.slice(),
                matchPct: typeof snapObj.matchPct === 'number' ? snapObj.matchPct : 95,
                pathRatios: snapObj.pathRatios || { court: 25, frontier: 25, poet: 25, hermit: 25 }
              },
              { skipCeremony: true, codexInspect: isMidQuiz && state.picks.length < DATA.QUESTIONS.length }
            );
          }
          return;
        }
        node = node.parentNode;
      }
    });

    $('btn-publish-note').addEventListener('click', onPublishClick);
    $('btn-save-album').addEventListener('click', onSaveAlbumClick);
    $('btn-comment-call').addEventListener('click', onCommentCallClick);

    $('btn-close-poster').addEventListener('click', closePosterModal);
    $('modal-poster').addEventListener('click', function (e) {
      if (e.target === this) closePosterModal();
    });
    $('tab-poster-1').addEventListener('click', function () {
      syncPosterTabUI(0);
    });
    $('tab-poster-2').addEventListener('click', function () {
      syncPosterTabUI(1);
    });
    $('btn-modal-action').addEventListener('click', async function () {
      if (PLATFORM.hasHostContainer() && state.posters && state.result) {
        var r = await PLATFORM.publishTangNote(state.posters.mainPoster, state.posters.calloutPoster, state.result.hero);
        if (r.ok) closePosterModal();
      } else {
        showToast('请在小红书内打开小工具一键发笔记；当前可长按或右键画卷存图');
      }
    });

    var pStage = $('hero-portrait-stage');
    pStage.addEventListener('pointermove', function (e) {
      var rect = pStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = Math.max(10, Math.min(90, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
      var py = Math.max(10, Math.min(85, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
      pStage.style.setProperty('--sheen-x', px + '%');
      pStage.style.setProperty('--sheen-y', py + '%');
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        PLATFORM.stopCardGyro();
        stopEmberCanvas();
        if (AUDIO) AUDIO.pauseForHidden();
      } else {
        if (AUDIO) AUDIO.resumeFromVisible();
        if (!$('view-play').hidden) {
          startEmberCanvas();
        }
      }
    });
  }

  async function init() {
    var forceFresh = window.location && String(window.location.search || '').indexOf('fresh=1') !== -1;
    detectFlexGap();
    bindEvents();
    renderStageAndAct({ instantSpeech: false, silentAudio: true });
    startEmberCanvas();
    setTimeout(preloadChapterScenes, 150);

    await PLATFORM.applyWindowInsets();
    if (document.documentElement.style.getPropertyValue('--host-top-inset')) {
      document.documentElement.classList.add('has-host-inset');
    }

    if (forceFresh) {
      if (AUDIO && DATA.QUESTIONS[0]) {
        AUDIO.setMood(state.currentMood);
        AUDIO.speakAct(0, '', '', DATA.QUESTIONS[0].guideIntro);
      }
      await saveProgress();
      return;
    }

    var codexRes = await PLATFORM.getStorageData(CODEX_KEY);
    if (codexRes && codexRes.value && typeof codexRes.value === 'object') {
      state.unlocked = codexRes.value;
    }
    updateCodexBadge();

    var sessRes = await PLATFORM.getStorageData(SESSION_KEY);
    var restoredMidQuiz = false;
    if (sessRes && sessRes.value && Array.isArray(sessRes.value.picks)) {
      var saved = sessRes.value;
      state.choiceMemory = Array.isArray(saved.choiceMemory) ? saved.choiceMemory.slice() : saved.picks.slice();
      if (saved.finished && saved.picks.length === DATA.QUESTIONS.length) {
        state.picks = saved.picks.slice();
        state.actIndex = DATA.QUESTIONS.length - 1;
        await enterResultPhase(DATA.evaluateFate(state.picks), { skipCeremony: true, codexInspect: false });
        return;
      }
      if (!saved.finished && saved.picks.length > 0 && saved.picks.length < DATA.QUESTIONS.length) {
        state.picks = saved.picks.slice();
        state.actIndex = typeof saved.actIndex === 'number' ? saved.actIndex : saved.picks.length;
        restoredMidQuiz = true;
        renderStageAndAct({ instantSpeech: true });
      }
    }

    var snap = PLATFORM.readLaunchSnapshot();
    if (snap && snap.fromCommentHero && state.unlocked[snap.fromCommentHero]) {
      var h = DATA.getHeroById(snap.fromCommentHero);
      var rec = state.unlocked[snap.fromCommentHero];
      if (h) {
        await enterResultPhase(
          {
            hero: h,
            pathInfo: DATA.PATHS[h.path],
            stats: rec && Array.isArray(rec.stats) ? rec.stats.slice() : h.baseStats.slice(),
            matchPct: rec && typeof rec.matchPct === 'number' ? rec.matchPct : 95,
            pathRatios: (rec && rec.pathRatios) || { court: 25, frontier: 25, poet: 25, hermit: 25 }
          },
          { skipCeremony: true, codexInspect: false }
        );
        return;
      }
    }

    if (!restoredMidQuiz && AUDIO && DATA.QUESTIONS[0]) {
      AUDIO.setMood(state.currentMood);
      AUDIO.speakAct(0, '', '', DATA.QUESTIONS[0].guideIntro);
    }
  }

  init();
})();
