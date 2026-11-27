(function (global) {
  'use strict';

  var W = 900;
  var H = 1200;
  var imageCache = {};

  function loadImage(src) {
    if (imageCache[src]) return Promise.resolve(imageCache[src]);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        imageCache[src] = img;
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('Image load failed: ' + src));
      };
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var chars = String(text || '');
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i += 1) {
      var ch = chars.charAt(i);
      if (ch === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        // 避免句末标点孤落行首
        if ('，。！？；：」』）'.indexOf(ch) !== -1) {
          line = test;
          continue;
        }
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    // 防止末行出现单字孤行：将上一行末字下移合并
    if (lines.length >= 2 && lines[lines.length - 1].length <= 2 && lines[lines.length - 2].length >= 5) {
      var prev = lines[lines.length - 2];
      var moveCh = prev.slice(-1);
      lines[lines.length - 2] = prev.slice(0, -1);
      lines[lines.length - 1] = moveCh + lines[lines.length - 1];
    }
    return lines;
  }

  function getSealChars(name) {
    var raw = String(name || '大唐风骨');
    if (raw.length === 2) return raw + '之印';
    if (raw.length === 3) return raw + '印';
    if (raw.length >= 5) return raw.slice(0, 3) + '印';
    return raw.slice(0, 4);
  }

  function drawLacquerFrame(ctx, accentColor) {
    var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#0E1116');
    bgGrad.addColorStop(0.55, '#131B24');
    bgGrad.addColorStop(1, '#0C1015');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    var topGlow = ctx.createRadialGradient(W * 0.5, 250, 30, W * 0.5, 290, 540);
    topGlow.addColorStop(0, 'rgba(226, 180, 90, 0.17)');
    topGlow.addColorStop(0.55, 'rgba(46, 139, 120, 0.08)');
    topGlow.addColorStop(1, 'rgba(14, 17, 22, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 780);

    ctx.strokeStyle = 'rgba(226, 180, 90, 0.44)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.strokeStyle = accentColor || 'rgba(60, 164, 142, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    var corners = [
      [28, 28, 1, 1],
      [W - 28, 28, -1, 1],
      [28, H - 28, 1, -1],
      [W - 28, H - 28, -1, -1]
    ];
    ctx.strokeStyle = '#E2B45A';
    ctx.lineWidth = 3.2;
    for (var i = 0; i < corners.length; i += 1) {
      var cx = corners[i][0];
      var cy = corners[i][1];
      var sx = corners[i][2];
      var sy = corners[i][3];
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 36);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 36, cy);
      ctx.stroke();

      ctx.fillStyle = '#E2B45A';
      ctx.beginPath();
      ctx.arc(cx + sx * 12, cy + sy * 12, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCinnabarSeal(ctx, x, y, size, text) {
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(-0.055);
    var half = size / 2;

    ctx.fillStyle = 'rgba(176, 44, 31, 0.95)';
    roundRectPath(ctx, -half, -half, size, size, 8);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245, 239, 226, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([size * 0.42, 4, size * 0.28, 3]);
    roundRectPath(ctx, -half + 5, -half + 5, size - 10, size - 10, 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#F5EFE2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var chars = getSealChars(text);
    ctx.font = '700 ' + Math.round(size * 0.32) + 'px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    var step = size * 0.22;
    ctx.fillText(chars.charAt(0), step, -step);
    ctx.fillText(chars.charAt(1), step, step);
    ctx.fillText(chars.charAt(2), -step, -step);
    ctx.fillText(chars.charAt(3), -step, step);
    ctx.restore();
  }

  function drawPosterRadar(ctx, cx, cy, radius, stats, labels) {
    var count = 5;
    var rLevels = [0.42, 0.72, 1.0];
    var i;
    var lv;
    ctx.save();
    for (lv = 0; lv < rLevels.length; lv += 1) {
      ctx.beginPath();
      for (i = 0; i < count; i += 1) {
        var ang = -Math.PI / 2 + (Math.PI * 2 * i) / count;
        var rr = radius * rLevels[lv];
        var px = cx + Math.cos(ang) * rr;
        var py = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = lv === 2 ? 'rgba(226, 180, 90, 0.4)' : 'rgba(226, 180, 90, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (i = 0; i < count; i += 1) {
      var a2 = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a2) * radius, cy + Math.sin(a2) * radius);
      ctx.strokeStyle = 'rgba(226, 180, 90, 0.2)';
      ctx.stroke();
    }

    ctx.beginPath();
    for (i = 0; i < count; i += 1) {
      var val = Math.max(28, Math.min(100, stats[i] || 60)) / 100;
      var a3 = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      var vx = cx + Math.cos(a3) * radius * val;
      var vy = cy + Math.sin(a3) * radius * val;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(46, 139, 120, 0.38)';
    ctx.fill();
    ctx.strokeStyle = '#F6D98E';
    ctx.lineWidth = 3;
    ctx.stroke();

    for (i = 0; i < count; i += 1) {
      var v2 = Math.max(28, Math.min(100, stats[i] || 60)) / 100;
      var a4 = -Math.PI / 2 + (Math.PI * 2 * i) / count;
      var dx = cx + Math.cos(a4) * radius * v2;
      var dy = cy + Math.sin(a4) * radius * v2;
      ctx.fillStyle = '#F6D98E';
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      var cosA = Math.cos(a4);
      var sinA = Math.sin(a4);
      var lx = cx + cosA * (radius + 16);
      var ly = cy + sinA * (radius + 24);
      if (Math.abs(cosA) < 0.2) {
        ctx.textAlign = 'center';
      } else if (cosA > 0) {
        ctx.textAlign = 'left';
      } else {
        ctx.textAlign = 'right';
      }
      ctx.textBaseline = 'middle';
      ctx.font = '700 25px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = '#F5EFE2';
      ctx.fillText(labels[i] + ' ' + stats[i], lx, ly);
    }
    ctx.restore();
  }

  // 图一：凝练藏经笺海报版式（对称泥金框、汉字数字呼吸间距、引号视觉悬挂）
  async function renderMainPoster(result, statLabels) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var hero = result.hero;
    var pathInfo = result.pathInfo;

    drawLacquerFrame(ctx, pathInfo.color);

    ctx.fillStyle = '#E2B45A';
    ctx.font = '700 29px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('大唐本命风骨笺', 64, 86);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#49B39D';
    ctx.font = '700 29px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('命格契合 ' + result.matchPct + '%', W - 64, 86);

    var imgX = 64;
    var imgY = 114;
    var imgW = 374;
    var imgH = 520;

    ctx.save();
    roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
    ctx.clip();
    try {
      var portrait = await loadImage(hero.image);
      ctx.drawImage(portrait, imgX, imgY, imgW, imgH);
    } catch (e) {
      ctx.fillStyle = '#18222E';
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
    var btmFade = ctx.createLinearGradient(0, imgY + imgH * 0.74, 0, imgY + imgH);
    btmFade.addColorStop(0, 'rgba(14, 17, 22, 0)');
    btmFade.addColorStop(1, 'rgba(14, 17, 22, 0.78)');
    ctx.fillStyle = btmFade;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(226, 180, 90, 0.48)';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
    ctx.stroke();

    // 印章向内留足圆角呼吸余量
    drawCinnabarSeal(ctx, imgX + imgW - 112, imgY + imgH - 112, 90, hero.name);

    var rightX = 468;
    roundRectPath(ctx, rightX, 118, 368, 50, 25);
    ctx.fillStyle = 'rgba(20, 82, 69, 0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 180, 90, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#F6D98E';
    ctx.textAlign = 'center';
    ctx.font = '700 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(pathInfo.badge, rightX + 184, 152);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F5EFE2';
    var nameFontSize = hero.name.length >= 4 ? 62 : 76;
    ctx.font = '700 ' + nameFontSize + 'px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText(hero.name, rightX, 254);

    ctx.fillStyle = '#E2B45A';
    ctx.font = '600 28px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(hero.courtesy, rightX, 302);

    ctx.fillStyle = '#C5CFDC';
    ctx.font = '600 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(hero.role.split(' · ')[0], rightX, 344);

    drawPosterRadar(ctx, rightX + 186, 504, 74, result.stats, statLabels);

    var quoteY = 664;
    roundRectPath(ctx, 64, quoteY, W - 128, 224, 18);
    ctx.fillStyle = 'rgba(22, 30, 40, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 180, 90, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#49B39D';
    ctx.textAlign = 'center';
    ctx.font = '700 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(hero.eraScene, W / 2, quoteY + 52);

    ctx.strokeStyle = 'rgba(226, 180, 90, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(140, quoteY + 70);
    ctx.lineTo(W - 140, quoteY + 70);
    ctx.stroke();

    ctx.fillStyle = '#F6D98E';
    ctx.textAlign = 'left';
    ctx.font = '700 34px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    var qLines = wrapLines(ctx, hero.quote, W - 216).slice(0, 3);
    var curY = quoteY + 118;
    // 左引号视觉悬挂，正文首字与次行严丝合缝对齐
    ctx.fillText('「', 78, curY);
    for (var k = 0; k < qLines.length; k += 1) {
      var suffix = k === qLines.length - 1 ? '」' : '';
      ctx.fillText(qLines[k] + suffix, 108, curY);
      curY += 46;
    }

    var bondY = 916;
    roundRectPath(ctx, 64, bondY, 374, 156, 16);
    ctx.fillStyle = 'rgba(46, 139, 120, 0.2)';
    ctx.fill();
    ctx.fillStyle = '#49B39D';
    ctx.font = '700 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('盛唐知音', 90, bondY + 46);
    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 40px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText(hero.ally.name, 90, bondY + 102);
    ctx.fillStyle = '#C5CFDC';
    ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(hero.ally.relation, 90, bondY + 138);

    roundRectPath(ctx, 462, bondY, 374, 156, 16);
    ctx.fillStyle = 'rgba(209, 72, 54, 0.18)';
    ctx.fill();
    ctx.fillStyle = '#E88373';
    ctx.font = '700 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('宿命镜像', 488, bondY + 46);
    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 40px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText(hero.rival.name, 488, bondY + 102);
    ctx.fillStyle = '#C5CFDC';
    ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(hero.rival.relation, 488, bondY + 138);

    ctx.fillStyle = '#C5CFDC';
    ctx.textAlign = 'center';
    ctx.font = '600 27px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('小红书点左下角【大唐本命风骨录】测盛唐真身', W / 2, 1132);

    return canvas.toDataURL('image/jpeg', 0.92);
  }

  // 图二：长安花下寻人帖（透明去底双鲤鱼符 + 右侧知音真实墨影造像对等呈现）
  async function renderCalloutPoster(result) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var hero = result.hero;
    var dataApi = global.DATANG_DATA;
    var allyHero =
      (dataApi && hero.ally && hero.ally.id && dataApi.getHeroById(hero.ally.id)) || null;

    drawLacquerFrame(ctx, '#E2B45A');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E2B45A';
    ctx.font = '700 29px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('长安花下寻人帖 · 双鲤合契令', W / 2, 92);

    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 54px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText('我在大唐是【' + hero.name + '】', W / 2, 166);

    var cardY = 204;
    roundRectPath(ctx, 68, cardY, W - 136, 368, 20);
    ctx.fillStyle = 'rgba(21, 28, 36, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 180, 90, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 左圆：本命点亮彩绘
    ctx.save();
    ctx.beginPath();
    ctx.arc(228, cardY + 148, 98, 0, Math.PI * 2);
    ctx.clip();
    try {
      var heroImg = await loadImage(hero.image);
      ctx.drawImage(heroImg, 130, cardY + 34, 196, 260);
    } catch (e) {
      ctx.fillStyle = '#1D2733';
      ctx.fillRect(130, cardY + 34, 196, 260);
    }
    ctx.restore();
    ctx.strokeStyle = '#E2B45A';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(228, cardY + 148, 98, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 34px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText(hero.name, 228, cardY + 298);
    ctx.fillStyle = '#C5CFDC';
    ctx.font = '600 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('我的本命', 228, cardY + 338);

    // 中央：RGBA 净底双鲤鱼符 + 暖金背光圆晕（彻底消除黑底方框）
    var tallyGlow = ctx.createRadialGradient(W / 2, cardY + 148, 10, W / 2, cardY + 148, 78);
    tallyGlow.addColorStop(0, 'rgba(246, 217, 142, 0.32)');
    tallyGlow.addColorStop(0.6, 'rgba(46, 139, 120, 0.12)');
    tallyGlow.addColorStop(1, 'rgba(21, 28, 36, 0)');
    ctx.fillStyle = tallyGlow;
    ctx.beginPath();
    ctx.arc(W / 2, cardY + 148, 78, 0, Math.PI * 2);
    ctx.fill();

    try {
      var tallyImg = await loadImage('./assets/ui/fish-tally.webp');
      ctx.drawImage(tallyImg, W / 2 - 66, cardY + 82, 132, 132);
    } catch (e) {}
    ctx.fillStyle = '#F6D98E';
    ctx.font = '700 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('鱼符合契', W / 2, cardY + 244);

    // 右圆：待认领知音墨影造像（与左侧彩绘形成对称双圆人物呼应）
    var rx = W - 228;
    var ry = cardY + 148;
    ctx.save();
    ctx.beginPath();
    ctx.arc(rx, ry, 98, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#0F1820';
    ctx.fillRect(rx - 100, ry - 100, 200, 200);
    if (allyHero && allyHero.image) {
      try {
        var allyImg = await loadImage(allyHero.image);
        try {
          ctx.filter = 'grayscale(0.82) contrast(1.14) brightness(0.64)';
        } catch (fe) {}
        ctx.drawImage(allyImg, rx - 98, cardY + 34, 196, 260);
        ctx.filter = 'none';
      } catch (e2) {}
    }
    var veilGrad = ctx.createLinearGradient(0, ry - 98, 0, ry + 98);
    veilGrad.addColorStop(0, 'rgba(16, 36, 36, 0.24)');
    veilGrad.addColorStop(0.65, 'rgba(12, 24, 28, 0.48)');
    veilGrad.addColorStop(1, 'rgba(10, 20, 24, 0.88)');
    ctx.fillStyle = veilGrad;
    ctx.fillRect(rx - 100, ry - 100, 200, 200);

    // 圆底待点亮横签
    roundRectPath(ctx, rx - 62, ry + 42, 124, 38, 19);
    ctx.fillStyle = 'rgba(21, 74, 63, 0.94)';
    ctx.fill();
    ctx.fillStyle = '#F6D98E';
    ctx.font = '700 23px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('待认领', rx, ry + 69);
    ctx.restore();

    ctx.strokeStyle = '#49B39D';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(rx, ry, 98, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 34px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    ctx.fillText(hero.ally.name, rx, cardY + 298);
    ctx.fillStyle = '#49B39D';
    ctx.font = '600 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('评论区寻知音', rx, cardY + 338);

    // 召集金句区
    ctx.font = '700 35px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
    var cLines = wrapLines(ctx, '「' + hero.ally.callout + '」', W - 196).slice(0, 3);
    var callY = 602;
    var callH = cLines.length <= 2 ? 196 : 226;
    roundRectPath(ctx, 68, callY, W - 136, callH, 18);
    ctx.fillStyle = 'rgba(226, 180, 90, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 180, 90, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#F6D98E';
    ctx.textBaseline = 'middle';
    var lineGap = 50;
    var totalTextH = (cLines.length - 1) * lineGap;
    var cy = callY + callH / 2 - totalTextH / 2;
    var i;
    for (i = 0; i < cLines.length; i += 1) {
      ctx.fillText(cLines[i], W / 2, cy);
      cy += lineGap;
    }
    ctx.textBaseline = 'alphabetic';

    // 四条大唐人间道骨相（古雅方牌，零进度条）
    var barY = 856;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F5EFE2';
    ctx.font = '700 28px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('我的大唐人间道骨相', 74, barY);

    var pItems = [
      { key: 'court', label: '庙堂执棋', color: '#F6D98E' },
      { key: 'frontier', label: '万里封侯', color: '#E88373' },
      { key: 'poet', label: '谪仙狂歌', color: '#49B39D' },
      { key: 'hermit', label: '逆命破局', color: '#9CC4DA' }
    ];
    for (i = 0; i < pItems.length; i += 1) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = 74 + col * 388;
      var by = barY + 22 + row * 74;
      var pct = (result.pathRatios && result.pathRatios[pItems[i].key]) || 25;

      roundRectPath(ctx, bx, by, 364, 58, 12);
      ctx.fillStyle = 'rgba(22, 30, 40, 0.9)';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#DCE3EC';
      ctx.font = '600 26px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(pItems[i].label, bx + 20, by + 38);

      ctx.textAlign = 'right';
      ctx.fillStyle = pItems[i].color;
      ctx.font = '700 30px "Songti SC", "STSong", "Noto Serif CJK SC", serif';
      ctx.fillText(pct + '%', bx + 344, by + 39);
    }

    drawCinnabarSeal(ctx, W - 168, 1042, 92, '长安花帖');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F6D98E';
    ctx.font = '700 28px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('点左下角【大唐本命风骨录】测同款', 74, 1086);
    ctx.fillStyle = '#C5CFDC';
    ctx.font = '600 25px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('重走七幕长安生死局 · 寻你的盛唐知音', 74, 1126);

    return canvas.toDataURL('image/jpeg', 0.92);
  }

  async function generateDualPosters(result, statLabels) {
    var p1 = await renderMainPoster(result, statLabels);
    var p2 = await renderCalloutPoster(result);
    return { mainPoster: p1, calloutPoster: p2 };
  }

  global.DATANG_POSTER = {
    generateDualPosters: generateDualPosters,
    getSealChars: getSealChars
  };
})(window);
