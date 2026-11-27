(function () {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext || null;
  var BANK = window.DATANG_AUDIO_BANK || {};

  var ctx = null;
  var bgmGain = null;
  var voiceGain = null;
  var masterSfxGain = null;
  var rainGain = null;
  var windGain = null;

  var bgmSource = null;
  var bgmLoading = false;
  var voiceSource = null;
  var bufferCache = {};

  var muted = false;
  var unlocked = false;
  var pendingVoiceAfterUnlock = false;
  var isSpeaking = false;
  var inResultMode = false;
  var currentMood = 'lantern';

  var seqId = 0;
  var gapTimer = null;
  var unlockCheckTimer = null;
  var warDrumTimer = null;
  var currentSpec = null;
  var stateListeners = [];

  function emitState() {
    var snapshot = {
      muted: muted,
      unlocked: unlocked,
      pendingUnlock: pendingVoiceAfterUnlock && !muted,
      speaking: isSpeaking && !muted,
      mood: currentMood
    };
    for (var i = 0; i < stateListeners.length; i += 1) {
      try {
        stateListeners[i](snapshot);
      } catch (e) {}
    }
  }

  function targetBgmVolume() {
    if (muted) return 0;
    if (inResultMode) return 0.24;
    if (isSpeaking) return 0.17;
    if (currentMood === 'crimson' || currentMood === 'amber') return 0.3;
    if (currentMood === 'rain') return 0.28;
    return 0.36;
  }

  function updateBgmGain() {
    if (!ctx || !bgmGain) return;
    var goal = targetBgmVolume();
    try {
      bgmGain.gain.setTargetAtTime(goal, ctx.currentTime, 0.16);
    } catch (e) {
      bgmGain.gain.value = goal;
    }
  }

  function base64ToArrayBuffer(b64) {
    var bin = window.atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function decodeBankClip(key, onDone, onFail) {
    if (bufferCache[key]) {
      onDone(bufferCache[key]);
      return;
    }
    var c = ensureWebAudio();
    var b64 = BANK && BANK[key];
    if (!c || !b64) {
      if (onFail) onFail(new Error('Missing AudioContext or clip: ' + key));
      return;
    }
    var ab;
    try {
      ab = base64ToArrayBuffer(b64);
    } catch (err) {
      if (onFail) onFail(err);
      return;
    }
    try {
      c.decodeAudioData(
        ab,
        function (decoded) {
          bufferCache[key] = decoded;
          onDone(decoded);
        },
        function (err) {
          if (onFail) onFail(err);
        }
      );
    } catch (err2) {
      if (onFail) onFail(err2);
    }
  }

  function ensureWebAudio() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (e) {
        ctx = null;
        return null;
      }

      bgmGain = ctx.createGain();
      bgmGain.gain.value = targetBgmVolume();
      bgmGain.connect(ctx.destination);

      voiceGain = ctx.createGain();
      voiceGain.gain.value = muted ? 0 : 0.98;
      voiceGain.connect(ctx.destination);

      masterSfxGain = ctx.createGain();
      masterSfxGain.gain.value = muted ? 0 : 1;
      masterSfxGain.connect(ctx.destination);

      // 3 秒粉红噪声缓冲：马嵬坡夜雨声、潼关朔风声与长安静夜空气层
      var sr = ctx.sampleRate || 24000;
      var len = sr * 3;
      var buf = ctx.createBuffer(1, len, sr);
      var ch = buf.getChannelData(0);
      var b0 = 0;
      var b1 = 0;
      var b2 = 0;
      for (var i = 0; i < len; i += 1) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        ch[i] = (b0 + b1 + b2 + white * 0.018) * 0.35;
      }

      var noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buf;
      noiseSource.loop = true;

      var rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1750;
      rainFilter.Q.value = 0.75;

      rainGain = ctx.createGain();
      rainGain.gain.value = 0;

      var windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 320;

      windGain = ctx.createGain();
      windGain.gain.value = 0.014;

      noiseSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterSfxGain);

      noiseSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterSfxGain);

      try {
        noiseSource.start(0);
      } catch (e) {}

      ctx.onstatechange = function () {
        if (ctx && ctx.state === 'running') {
          unlocked = true;
          emitState();
        }
      };
    }

    if (ctx.state === 'suspended') {
      try {
        var rp = ctx.resume();
        if (rp && typeof rp.catch === 'function') {
          rp.catch(function () {});
        }
      } catch (e) {}
    }
    return ctx;
  }

  function updateWeatherLayers() {
    if (!ctx || !rainGain || !windGain) return;
    var now = ctx.currentTime;
    var rTarget = 0;
    var wTarget = 0.012;

    if (!muted && !inResultMode) {
      if (currentMood === 'rain') {
        rTarget = isSpeaking ? 0.075 : 0.125;
        wTarget = 0.036;
      } else if (currentMood === 'crimson' || currentMood === 'amber') {
        rTarget = 0.012;
        wTarget = isSpeaking ? 0.034 : 0.055;
      } else if (currentMood === 'dawn') {
        rTarget = 0;
        wTarget = 0.016;
      } else {
        rTarget = 0;
        wTarget = 0.014;
      }
    }

    try {
      rainGain.gain.setTargetAtTime(rTarget, now, 0.32);
      windGain.gain.setTargetAtTime(wTarget, now, 0.32);
      if (masterSfxGain) {
        masterSfxGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.06);
      }
      if (voiceGain) {
        voiceGain.gain.setTargetAtTime(muted ? 0 : 0.98, now, 0.05);
      }
    } catch (e) {
      rainGain.gain.value = rTarget;
      windGain.gain.value = wTarget;
    }
    updateBgmGain();
  }

  function startBgmBufferLoop() {
    if (muted || document.hidden || bgmSource || bgmLoading) return;
    var c = ensureWebAudio();
    if (!c || c.state !== 'running') return;

    bgmLoading = true;
    decodeBankClip(
      'bgm-changan',
      function (buf) {
        bgmLoading = false;
        if (muted || document.hidden || bgmSource || !ctx || ctx.state !== 'running') return;
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(bgmGain);
        updateBgmGain();
        try {
          src.start(0);
          bgmSource = src;
        } catch (e) {}
      },
      function () {
        bgmLoading = false;
      }
    );
  }

  function stopBgmBufferLoop() {
    if (bgmSource) {
      try {
        bgmSource.stop(0);
        bgmSource.disconnect();
      } catch (e) {}
      bgmSource = null;
    }
  }

  function ensureAmbientPlaying() {
    if (muted || document.hidden) return;
    var c = ensureWebAudio();
    if (!c) return;
    updateWeatherLayers();
    if (c.state === 'running') {
      unlocked = true;
      startBgmBufferLoop();
    } else {
      try {
        var rp = c.resume();
        if (rp && typeof rp.then === 'function') {
          rp.then(function () {
            if (ctx && ctx.state === 'running' && !muted) {
              unlocked = true;
              startBgmBufferLoop();
              emitState();
            }
          }).catch(function () {});
        }
      } catch (e) {}
    }
  }

  function triggerWarDrumPulse() {
    if (muted || document.hidden || inResultMode) return;
    if (currentMood !== 'amber' && currentMood !== 'crimson') return;
    var c = ensureWebAudio();
    if (!c || c.state !== 'running') return;

    var now = c.currentTime;
    var baseAmp = isSpeaking ? 0.048 : 0.095;
    var hits = currentMood === 'crimson' ? [0, 0.24] : [0];

    for (var i = 0; i < hits.length; i += 1) {
      var t0 = now + hits[i];
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, t0);
      osc.frequency.exponentialRampToValueAtTime(36, t0 + 0.22);
      var amp = i === 0 ? baseAmp : baseAmp * 0.62;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      osc.connect(g);
      g.connect(masterSfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    }
  }

  function syncWarDrumSchedule() {
    if (warDrumTimer) {
      clearInterval(warDrumTimer);
      warDrumTimer = null;
    }
    if (!muted && !inResultMode && (currentMood === 'amber' || currentMood === 'crimson')) {
      triggerWarDrumPulse();
      warDrumTimer = setInterval(triggerWarDrumPulse, currentMood === 'crimson' ? 1850 : 2300);
    }
  }

  function playTempleBell(baseFreq, peakGain) {
    if (muted || document.hidden) return;
    var c = ensureWebAudio();
    if (!c || c.state !== 'running') return;

    var now = c.currentTime;
    var partials = [1, 2.01, 2.98, 4.12];
    var weights = [0.55, 0.26, 0.14, 0.07];
    var f0 = baseFreq || 392;
    var vol = peakGain || 0.07;

    for (var i = 0; i < partials.length; i += 1) {
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * partials[i], now);
      var dur = 2.6 / (1 + i * 0.55);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * weights[i], now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(masterSfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  function playSlipTap() {
    if (muted) return;
    var c = ensureWebAudio();
    if (!c || c.state !== 'running') return;

    var now = c.currentTime;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(masterSfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playCeremonySeal() {
    if (muted) return;
    var c = ensureWebAudio();
    if (!c || c.state !== 'running') return;

    playTempleBell(587.33, 0.085);

    var t1 = c.currentTime + 0.34;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t1);
    osc.frequency.exponentialRampToValueAtTime(34, t1 + 0.32);
    g.gain.setValueAtTime(0.0001, t1);
    g.gain.linearRampToValueAtTime(0.22, t1 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.36);
    osc.connect(g);
    g.connect(masterSfxGain);
    osc.start(t1);
    osc.stop(t1 + 0.38);
  }

  function setSpeakingState(val) {
    if (isSpeaking === val) return;
    isSpeaking = val;
    updateWeatherLayers();
    emitState();
  }

  function cancelFallbackSynth() {
    if (window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  function haltVoiceInternal() {
    if (gapTimer) {
      clearTimeout(gapTimer);
      gapTimer = null;
    }
    if (unlockCheckTimer) {
      clearTimeout(unlockCheckTimer);
      unlockCheckTimer = null;
    }
    cancelFallbackSynth();
    if (voiceSource) {
      voiceSource.onended = null;
      try {
        voiceSource.stop(0);
        voiceSource.disconnect();
      } catch (e) {}
      voiceSource = null;
    }
    setSpeakingState(false);
  }

  function speakFallbackWebSpeech(text, mySeq) {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      setSpeakingState(false);
      return;
    }
    cancelFallbackSynth();
    var u = new window.SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = currentMood === 'amber' || currentMood === 'crimson' || currentMood === 'rain' ? 1.06 : 0.96;
    u.onstart = function () {
      if (mySeq !== seqId || muted) return;
      setSpeakingState(true);
    };
    u.onend = function () {
      if (mySeq !== seqId) return;
      setSpeakingState(false);
    };
    u.onerror = function () {
      if (mySeq !== seqId) return;
      setSpeakingState(false);
    };
    try {
      window.speechSynthesis.speak(u);
    } catch (e) {
      setSpeakingState(false);
    }
  }

  function runSpecPlayback(spec) {
    if (!spec || muted || document.hidden) return;
    var c = ensureWebAudio();
    seqId += 1;
    var mySeq = seqId;
    haltVoiceInternal();

    var fullFallbackText = (spec.bridgeText ? spec.bridgeText + '。' : '') + (spec.introText || '');
    if (!c) {
      speakFallbackWebSpeech(fullFallbackText, mySeq);
      return;
    }

    var queue = [];
    if (spec.actIndex > 0 && spec.prevOptId) {
      queue.push('bridge-' + spec.prevOptId);
    }
    queue.push('intro-' + (spec.actIndex + 1));
    var stepIdx = 0;

    function playStep() {
      if (mySeq !== seqId || muted || document.hidden) return;
      if (stepIdx >= queue.length) {
        setSpeakingState(false);
        return;
      }
      var clipKey = queue[stepIdx];
      decodeBankClip(
        clipKey,
        function (buf) {
          if (mySeq !== seqId || muted || document.hidden || !ctx) return;
          if (ctx.state !== 'running') {
            pendingVoiceAfterUnlock = true;
            setSpeakingState(false);
            emitState();
            return;
          }
          unlocked = true;
          pendingVoiceAfterUnlock = false;
          startBgmBufferLoop();

          var src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(voiceGain);
          src.onended = function () {
            if (voiceSource === src) voiceSource = null;
            if (mySeq !== seqId || muted) return;
            stepIdx += 1;
            if (stepIdx < queue.length) {
              gapTimer = setTimeout(playStep, 120);
            } else {
              setSpeakingState(false);
            }
          };
          voiceSource = src;
          setSpeakingState(true);
          try {
            src.start(0);
          } catch (e) {
            voiceSource = null;
            speakFallbackWebSpeech(fullFallbackText, mySeq);
          }
        },
        function () {
          if (mySeq !== seqId || muted) return;
          speakFallbackWebSpeech(fullFallbackText, mySeq);
        }
      );
    }

    if (c.state === 'running') {
      unlocked = true;
      pendingVoiceAfterUnlock = false;
      startBgmBufferLoop();
      playStep();
      return;
    }

    // 尝试恢复 AudioContext；若因浏览器首屏未交互仍保持 suspended，则置为待解锁态
    var settled = false;
    try {
      var rp = c.resume();
      if (rp && typeof rp.then === 'function') {
        rp.then(function () {
          if (settled || mySeq !== seqId || muted) return;
          if (ctx && ctx.state === 'running') {
            settled = true;
            if (unlockCheckTimer) {
              clearTimeout(unlockCheckTimer);
              unlockCheckTimer = null;
            }
            unlocked = true;
            pendingVoiceAfterUnlock = false;
            startBgmBufferLoop();
            playStep();
          }
        }).catch(function () {});
      }
    } catch (e) {}

    unlockCheckTimer = setTimeout(function () {
      unlockCheckTimer = null;
      if (settled || mySeq !== seqId || muted) return;
      if (ctx && ctx.state === 'running') {
        settled = true;
        unlocked = true;
        pendingVoiceAfterUnlock = false;
        startBgmBufferLoop();
        playStep();
      } else {
        settled = true;
        pendingVoiceAfterUnlock = true;
        setSpeakingState(false);
        emitState();
      }
    }, 160);
  }

  function speakAct(actIndex, prevOptId, bridgeText, introText) {
    inResultMode = false;
    currentSpec = {
      actIndex: actIndex,
      prevOptId: prevOptId || '',
      bridgeText: bridgeText || '',
      introText: introText || ''
    };
    if (muted) {
      seqId += 1;
      haltVoiceInternal();
      emitState();
      return;
    }
    ensureAmbientPlaying();
    runSpecPlayback(currentSpec);
  }

  function replayOrToggleActVoice() {
    if (muted) {
      setMuted(false);
      return 'unmuted';
    }
    var c = ensureWebAudio();
    unlocked = true;
    pendingVoiceAfterUnlock = false;
    var activelyPlaying = isSpeaking || gapTimer !== null || voiceSource !== null;
    if (activelyPlaying) {
      seqId += 1;
      haltVoiceInternal();
      ensureAmbientPlaying();
      emitState();
      return 'paused';
    }
    ensureAmbientPlaying();
    if (currentSpec && !inResultMode) {
      if (c && c.state !== 'running') {
        try {
          var rp = c.resume();
          if (rp && typeof rp.then === 'function') {
            rp.then(function () {
              startBgmBufferLoop();
              runSpecPlayback(currentSpec);
            }).catch(function () {});
            return 'playing';
          }
        } catch (e) {}
      }
      runSpecPlayback(currentSpec);
      return 'playing';
    }
    return 'idle';
  }

  function stopVoice() {
    seqId += 1;
    pendingVoiceAfterUnlock = false;
    haltVoiceInternal();
    emitState();
  }

  function setMood(mood) {
    var prevMood = currentMood;
    currentMood = mood || 'lantern';
    inResultMode = false;
    ensureAmbientPlaying();
    updateWeatherLayers();
    syncWarDrumSchedule();
    if (currentMood === 'dawn' && prevMood !== 'dawn' && unlocked && !muted) {
      playTempleBell(440, 0.075);
    }
    emitState();
  }

  function enterResultAtmosphere(withCeremony) {
    seqId += 1;
    pendingVoiceAfterUnlock = false;
    haltVoiceInternal();
    inResultMode = true;
    if (warDrumTimer) {
      clearInterval(warDrumTimer);
      warDrumTimer = null;
    }
    ensureAmbientPlaying();
    updateWeatherLayers();
    if (withCeremony) {
      playCeremonySeal();
    }
    emitState();
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
    if (muted) {
      seqId += 1;
      pendingVoiceAfterUnlock = false;
      haltVoiceInternal();
      if (warDrumTimer) {
        clearInterval(warDrumTimer);
        warDrumTimer = null;
      }
      stopBgmBufferLoop();
      updateWeatherLayers();
    } else {
      unlocked = true;
      pendingVoiceAfterUnlock = false;
      var c = ensureWebAudio();
      updateWeatherLayers();
      syncWarDrumSchedule();
      if (c && c.state !== 'running') {
        try {
          var rp = c.resume();
          if (rp && typeof rp.then === 'function') {
            rp.then(function () {
              if (muted) return;
              startBgmBufferLoop();
              if (!inResultMode && currentSpec) {
                runSpecPlayback(currentSpec);
              }
              emitState();
            }).catch(function () {});
            emitState();
            return;
          }
        } catch (e) {}
      }
      startBgmBufferLoop();
      if (!inResultMode && currentSpec) {
        runSpecPlayback(currentSpec);
      }
    }
    emitState();
  }

  function toggleMuted() {
    var c = ctx;
    var notYetRunning = !c || c.state !== 'running' || (!bgmSource && !voiceSource);
    if (!muted && (!unlocked || pendingVoiceAfterUnlock) && notYetRunning) {
      setMuted(false);
      return false;
    }
    setMuted(!muted);
    return muted;
  }

  function pauseForHidden() {
    seqId += 1;
    haltVoiceInternal();
    if (warDrumTimer) {
      clearInterval(warDrumTimer);
      warDrumTimer = null;
    }
    stopBgmBufferLoop();
    if (ctx && ctx.state === 'running') {
      try {
        ctx.suspend();
      } catch (e) {}
    }
  }

  function resumeFromVisible() {
    if (muted || !unlocked) return;
    ensureAmbientPlaying();
    syncWarDrumSchedule();
  }

  function bindAutoUnlockGesture() {
    function onFirstGesture(e) {
      if (muted) return;
      var target = e && e.target;
      var isChoiceOrNav = false;
      var isAudioControl = false;
      var node = target;
      while (node && node !== document) {
        if (node.id === 'btn-audio-toggle' || node.id === 'btn-audio-toggle-res' || node.id === 'btn-guide-voice') {
          isAudioControl = true;
          break;
        }
        if (
          (node.classList && node.classList.contains('edict-slip')) ||
          node.id === 'btn-prev-act' ||
          node.id === 'btn-restart'
        ) {
          isChoiceOrNav = true;
          break;
        }
        node = node.parentNode;
      }

      if (isAudioControl) {
        return;
      }

      var wasLocked = !unlocked || pendingVoiceAfterUnlock || !ctx || ctx.state !== 'running';
      unlocked = true;
      ensureAmbientPlaying();

      if (wasLocked && pendingVoiceAfterUnlock && !isChoiceOrNav && !inResultMode && currentSpec) {
        pendingVoiceAfterUnlock = false;
        runSpecPlayback(currentSpec);
      } else if (isChoiceOrNav) {
        pendingVoiceAfterUnlock = false;
        emitState();
      }
    }

    document.addEventListener('pointerdown', onFirstGesture, true);
    document.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    document.addEventListener('keydown', onFirstGesture, true);
  }

  bindAutoUnlockGesture();

  window.DATANG_AUDIO = {
    speakAct: speakAct,
    stopVoice: stopVoice,
    replayOrToggleActVoice: replayOrToggleActVoice,
    setMood: setMood,
    enterResultAtmosphere: enterResultAtmosphere,
    playSlipTap: playSlipTap,
    playCeremonySeal: playCeremonySeal,
    setMuted: setMuted,
    toggleMuted: toggleMuted,
    pauseForHidden: pauseForHidden,
    resumeFromVisible: resumeFromVisible,
    isMuted: function () {
      return muted;
    },
    onStateChange: function (fn) {
      if (typeof fn === 'function') stateListeners.push(fn);
    }
  };
})();
