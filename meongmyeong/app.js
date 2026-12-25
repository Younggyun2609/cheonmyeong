/* ================= 멍명록 무료 맛보기 — 화면 로직 ================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 카드·화면 하단에 찍히는 인스타 핸들. 2026-12-12 계정명을 @cheonmyeong.studio 로 바꿨다. 다른 계정을 쓰려면 window.__MM_ACCOUNT 로 넘기거나 이 한 줄만 바꾼다. */
  var ACCOUNT = (window.__MM_ACCOUNT || '@cheonmyeong.studio');
  /* ---------- 구매 링크 ----------
     멍명록 스마트스토어 상품은 이미 판매 중이다(상품번호 13942288672, 천명록 스토어 안).
     1견 12장 5,000원 / 보호자 궁합 합본 20장 9,000원은 상품 페이지의 '구성' 옵션에서 고르므로
     두 버튼 다 이 상품으로 보낸다. 상품 주소가 바뀌면 home 한 줄만 고치면 된다. */
  var BUY = {
    home: 'https://smartstore.naver.com/cheonmyeongrok/products/13942288672',
    '12': 'https://smartstore.naver.com/cheonmyeongrok/products/13942288672',
    '20': 'https://smartstore.naver.com/cheonmyeongrok/products/13942288672',
    '30': 'https://smartstore.naver.com/cheonmyeongrok/products/13942288672',
    add: 'https://smartstore.naver.com/cheonmyeongrok/products/13942288672',
    openNew: true
  };
  /* 냥명록 구매 링크 — 2026-12-11 스마트스토어에 냥명록 상품을 등록했다(상품번호 13943186492).
     1묘 12장 5,000원 / 집사 궁합 합본 20장 9,000원 / 다묘·가족 합본 12,000원은 상품 페이지의
     '구성' 옵션에서 고르므로 세 버튼 다 이 상품으로 보낸다. 상품 주소가 바뀌면 이 한 줄만 고친다. */
  var NYANG_BUY_URL = 'https://smartstore.naver.com/cheonmyeongrok/products/13943186492';
  function buyUrl(plan) {
    if (NYANG.isCat()) return NYANG_BUY_URL;
    return BUY[plan] || BUY.home;
  }
  var state = { cal: 's', ownerCal: 's', gender: '', result: null, input: null, plan: '12', cards: {}, photo: '' };

  /* ---------- 모드별 문장·데이터 (강아지 ↔ 고양이) ----------
     계산은 MEONG 하나만 쓰고, 화면에 찍히는 이름표와 문장만 여기서 갈라진다. */
  function petName() { return NYANG.isCat() ? '고양이' : '강아지'; }
  function statsList() { return NYANG.isCat() ? NYANG.stats : STATS; }
  function titleList() { return NYANG.isCat() ? NYANG.titles : TITLES; }
  function letterList() { return NYANG.isCat() ? NYANG.letter : LETTER_DOG2; }
  function tocList(n) { return NYANG.isCat() ? (n === 12 ? NYANG.toc12 : NYANG.toc20) : (n === 12 ? TOC12 : TOC20); }
  function L(s) { return NYANG.localize(s); }
  /* 수호 캐릭터 이름 — 고양이 모드에서는 '개'로 끝나는 12지 이름을 '고양이'로 바꾼다 */
  function gName(G) {
    var n = String(G && G.n || '');
    if (NYANG.isCat()) n = n.replace(/개$/, '고양이');
    return L(n);
  }
  function yearOneLine(M) {
    var arr = NYANG.isCat() ? NYANG.yearLineCat : NYANG.yearLineDog;
    return arr[M.year.stemEl] || arr[0];
  }
  var ART = 'art/zi_%s.webp';
  /* 개(戌)는 특정 견종 그림 대신 견종이 드러나지 않는 금박 엠블럼을 쓴다 */
  function artUrl(b) { return b === 10 ? 'art/emblem_dog.webp' : ART.replace('%s', (b < 10 ? '0' : '') + b); }

  /* ---------- 초기화 ---------- */
  function initHours() {
    var sel = $('#ownerHour');
    var opts = [['', '모름 (선택)']];
    var slots = [23, 0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    var label = { 23: '자시 23:00–23:59', 0: '자시 00:00–00:59', 1: '축시 01–02시', 3: '인시 03–04시', 5: '묘시 05–06시',
      7: '진시 07–08시', 9: '사시 09–10시', 11: '오시 11–12시', 13: '미시 13–14시', 15: '신시 15–16시',
      17: '유시 17–18시', 19: '술시 19–20시', 21: '해시 21–22시' };
    slots.forEach(function (h) { opts.push([String(h), label[h]]); });
    sel.innerHTML = opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
  }

  function bindSeg(sel) {
    $$(sel + ' button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$(sel + ' button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        if (sel === '#dogCal') state.cal = b.dataset.cal; else state.ownerCal = b.dataset.cal;
      });
    });
  }

  /* 성별 — 선택 사항. 한 번 누르면 선택, 선택된 걸 한 번 더 누르면 '선택 안 함'으로 돌아간다. */
  function bindGender() {
    var box = $('#dogGender');
    if (!box) return;
    var btns = $$('button', box);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.gender = state.gender === b.dataset.g ? '' : b.dataset.g;
        btns.forEach(function (x) {
          var on = x.dataset.g === state.gender;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.hidden = true; }, 2600);
  }

  function collect() {
    var noBirth = $('#noBirth').checked;
    var ownerNick = $('#ownerNick') ? $('#ownerNick').value.trim() : '';
    var ownerBirth = $('#ownerBirth').value;
    return {
      name: $('#dogName').value.trim(),
      birth: noBirth ? '' : $('#dogBirth').value,
      cal: state.cal,
      useAdopt: noBirth,
      breed: $('#breed').value.trim(),
      gender: state.gender,
      adopt: $('#adopt').value,
      /* 보호자 실명은 받지 않는다 — 애칭(호칭)을 이름 자리에 넣고, 비어 있으면 엔진이 '보호자'로 받는다 */
      owner: (ownerNick || ownerBirth) ? {
        name: ownerNick, nick: ownerNick,
        birth: ownerBirth, cal: state.ownerCal, hour: $('#ownerHour').value
      } : null
    };
  }

  /* ---------- 렌더 ---------- */
  function render(M, noScroll) {
    state.result = M;
    var G = M.guardian;
    $('#emblemImg').src = artUrl(G.art);
    $('#emblemImg').alt = gName(G);
    $('#rName').textContent = M.dog.name;
    $('#rTitle').textContent = '“' + titleList()[M.A.dmEl][M.topStat][0] + '”';
    $('#rArche').textContent = L(G.r + (M.dog.meta ? ' · ' + M.dog.meta : ''));
    $('#rKicker').textContent = '수호 캐릭터 · ' + gName(G);
    $('#rTags').innerHTML = G.g.map(function (t) { return '<span>#' + L(t) + '</span>'; }).join('');
    $('#rLine').textContent = L(G.l);
    $('#fIlju').textContent = MEONG.GANJI(M.A.p.day);
    $('#fDm').textContent = MEONG.EL[M.A.dmEl] + ' ' + MEONG.STEM_HAN[M.A.dm];
    $('#fYong').textContent = MEONG.EL[M.A.yong];
    $('#fYear').textContent = M.year.score;

    /* 원국 */
    var p = M.A.p;
    var box = function (label, pl, tg, day) {
      if (!pl) return '<div class="pl"><div class="k">' + label + '</div><div class="gz" style="opacity:.4">—</div><div class="el">미입력</div></div>';
      return '<div class="pl' + (day ? ' day' : '') + '"><div class="k">' + label + '</div><div class="tg">' + (tg || '&nbsp;') + '</div>' +
        '<div class="gz">' + MEONG.STEM_HAN[pl[0]] + MEONG.BRANCH_HAN[pl[1]] + '</div>' +
        '<div class="el">' + MEONG.EL[STEM_EL[pl[0]]] + ' · ' + MEONG.EL[BRANCH_EL[pl[1]]] + '</div></div>';
    };
    var sameAdopt = !!M.dog.adoptSame;
    $('#pillars').style.gridTemplateColumns = sameAdopt ? 'repeat(3,1fr)' : '';
    $('#pillars').innerHTML = box('연주', p.year, TG_NAME[tenGod(M.A.dm, p.year[0])]) +
      box('월주', p.month, TG_NAME[tenGod(M.A.dm, p.month[0])]) +
      box('일주', p.day, '나', true) +
      (sameAdopt ? '' : box(NYANG.isCat() ? '묘연일' : '인연일', M.dog.adoptDay, ''));
    /* 생일 = 인연일이면 일주가 그 기둥이라 +인연일을 더하지 않는다 */
    $('[data-tag="elems"]').textContent = sameAdopt
      ? '三柱 · ' + (NYANG.isCat() ? '묘연일' : '인연일') + ' = 생일'
      : '三柱 + ' + (NYANG.isCat() ? '묘연일' : '인연일');

    var max = Math.max.apply(null, M.A.cnt.concat([1]));
    var marks = [0, 0, 0, 0, 0];
    if (M.dog.adoptDay && !sameAdopt) { marks[STEM_EL[M.dog.adoptDay[0]]]++; marks[BRANCH_EL[M.dog.adoptDay[1]]]++; }
    $('#elems').innerHTML = M.A.cnt.map(function (v, i) {
      var cols = ['#7FA96A', '#E0705F', '#D6B98A', '#C3C8D2', '#6C9CC9'];
      return '<div class="ebar"><span>' + MEONG.EL[i] + '</span><span class="tr"><span class="fl" style="width:' +
        Math.max(6, Math.round(v / max * 100)) + '%;background:' + cols[i] + '"></span></span><span class="v">' + v +
        (marks[i] ? ' <span style="color:#E6C77D">+' + marks[i] + '</span>' : '') + '</span></div>';
    }).join('');

    /* 스탯 */
    $('#stats').innerHTML = M.order.map(function (k) {
      var st = statsList().filter(function (x) { return x.key === k; })[0];
      var v = M.stats[k], g = MEONG.gauge(v), cells = '';
      for (var i = 1; i <= 5; i++) cells += '<span class="b' + (i <= g ? ' on' : '') + '"></span>';
      return '<div class="stat"><span class="lb">' + st.n + '</span><span class="tr">' + cells + '</span><span class="vv">' + v + '</span></div>';
    }).join('');
    var topSt = statsList().filter(function (x) { return x.key === M.topStat; })[0];
    var bd = M.stats[M.topStat] >= 76 ? 'hi' : (M.stats[M.topStat] >= 52 ? 'mid' : 'lo');
    $('#statLine').textContent = '가장 크게 보이는 건 ' + topSt.n + ' ' + M.stats[M.topStat] + '. ' + L(topSt[bd]);

    /* 2027 한 줄 — 무료 결과에 늘 한 줄은 보이게 */
    if ($('#yearLine')) $('#yearLine').textContent = '2027 정미년 총운 ' + M.year.score + '점 — ' + yearOneLine(M);

    /* 케미 */
    if (M.compat) {
      $('#cScore').textContent = M.compat.score;
      $('#cScore2').textContent = M.compat.score;
      $('#cSub').textContent = (M.owner ? (M.owner.nick || M.owner.name) + '님과의 케미 점수' : '케미 점수');
      $('#bossLock').hidden = false;
      $('#bossMask').textContent = '○○○';
    } else {
      $('#cScore').textContent = '?';
      $('#cSub').textContent = (NYANG.isCat() ? '집사' : '보호자') + ' 정보를 넣으면 케미 점수가 열려요';
      $('#bossLock').hidden = true;
    }

    /* 길일 */
    var b3 = M.walks.best3, fw = M.walks.first;
    var firstLabel = NYANG.isCat() ? '2027 첫 교감 길일' : '2027 첫 산책 길일';
    $('#walkList').innerHTML = b3.map(function (w, i) {
      if (i === 0) return '<li><span class="d">' + (fw ? fw.m + '월 ' + fw.d + '일' : w.m + '월 ' + w.d + '일') + '</span><span class="t">' + firstLabel + '</span></li>';
      return '<li class="lock"><span class="d masked">' + w.m + '월 ?일</span><span class="t">유료 리포트에서 공개</span></li>';
    }).join('');

    /* 편지 미리보기 */
    var lines = letterList()[M.A.dmEl];
    $('#letterPreview').innerHTML = '<p>' + esc(lines[0]) + '</p><p class="blur">' + esc(lines[1]) + '<br>' + esc(lines[4]) + '</p>' +
      '<p class="sign">— ' + esc(M.dog.name) + ' 드림</p>';

    /* 목차 */
    var toc = function (arr, el) {
      $(el).innerHTML = arr.map(function (x) {
        return '<div class="it' + (x.lock ? ' lock' : '') + '"><span class="n">' + x.n + '</span><span class="t">' + x.t + '</span></div>';
      }).join('');
    };
    toc(tocList(12), '#toc12'); toc(tocList(20), '#toc20');

    /* 카드 미리보기 (스탯 카드만 무료) */
    drawCard('stats').then(function (url) {
      $('#prev1').src = url;
      state.cards.stats = url;
    });

    $('#result').hidden = false;
    $('#pricing').hidden = false;
    if (!noScroll) setTimeout(function () { $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- 카드 캔버스 ---------- */
  var FONT_SANS = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  var FONT_SERIF = '"Hahmiron","Nanum Myeongjo","AppleMyungjo",serif';
  var loaded = {};
  function loadImg(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
    return loaded[src];
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, maxW) {
    var out = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var t = line + text[i];
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = text[i]; }
      else line = t;
    }
    if (line) out.push(line);
    return out;
  }

  /* 편지 한 줄 = 한 문장 (PDF 편지와 같은 규칙) —
     낱말 사이 아무 데서나 끊기지 않게 문장 단위로 줄을 나눈다. */
  function sentLines(text) {
    var t = String(text == null ? '' : text);
    var out = t.match(/[^.?!…]+[.?!…]+["'’”)]*|[^.?!…]+$/g);
    if (!out) return [t];
    out = out.map(function (s) { return s.replace(/\s+$/, ''); }).filter(function (s) { return s.trim(); });
    return out.length ? out : [t];
  }

  function baseCard(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0B0D14'); g.addColorStop(.55, '#10131D'); g.addColorStop(1, '#0A0C12');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(W * .82, H * .04, 10, W * .82, H * .04, W * .9);
    rg.addColorStop(0, 'rgba(230,199,125,.20)'); rg.addColorStop(1, 'rgba(230,199,125,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    var rg2 = ctx.createRadialGradient(W * .1, H * .95, 10, W * .1, H * .95, W * .8);
    rg2.addColorStop(0, 'rgba(108,156,201,.13)'); rg2.addColorStop(1, 'rgba(108,156,201,0)');
    ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(201,166,92,.55)'; ctx.lineWidth = 2;
    roundRect(ctx, 34, 34, W - 68, H - 68, 26); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,199,125,.26)'; ctx.lineWidth = 1;
    roundRect(ctx, 48, 48, W - 96, H - 96, 20); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E6C77D';
    ctx.font = '600 46px ' + FONT_SERIF;
    ctx.letterSpacing = '10px';
    ctx.fillText(NYANG.isCat() ? '猫 命 錄' : '犬 命 錄', W / 2, 140);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = 'rgba(243,235,220,.45)';
    ctx.font = '500 17px ' + FONT_SANS;
    ctx.fillText(NYANG.isCat() ? 'N Y A N G M Y E O N G R O K' : 'M E O N G M Y E O N G R O K', W / 2, 176);
  }

  function footer(ctx, W, H, msg) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(230,199,125,.85)';
    ctx.font = '600 24px ' + FONT_SANS;
    ctx.fillText(ACCOUNT, W / 2, H - 86);
    ctx.fillStyle = 'rgba(243,235,220,.42)';
    ctx.font = '400 20px ' + FONT_SANS;
    ctx.fillText(msg || (NYANG.isCat() ? '우리 애도 뽑아 보기 · 냥명록' : '우리 애도 뽑아 보기 · 멍명록'), W / 2, H - 54);
  }

  function circleImage(ctx, im, cx, cy, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#080A10'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (im) {
      // 이미지는 검정 배경의 금박 그림 — 화면처럼 보이도록 그대로 채운다
      var s = Math.max((r * 2) / im.width, (r * 2) / im.height);
      ctx.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(230,199,125,.5)'; ctx.lineWidth = 2; ctx.stroke();
  }

  /* ---------- 카드 1 · 견생 스탯 (연속형 바 + 애착 최상단 + 사진 슬롯) ---------- */
  function cardStats(M) {
    var W = 1080, H = 1350, cv = $('#cardCanvas'), ctx = cv.getContext('2d');
    /* 사진이 없으면 견종이 드러나지 않는 금박 엠블럼 — 남의 견종 그림이 붙지 않게 */
    var portrait = state.photo ? loadImg(state.photo) : loadImg(artUrl(10));
    return portrait.then(function (im) {
      baseCard(ctx, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(230,199,125,.9)';
      ctx.font = '500 22px ' + FONT_SANS;
      ctx.fillText(M.dog.name + (NYANG.isCat() ? '의 묘생 스탯' : '의 견생 스탯'), W / 2, 236);

      ctx.fillStyle = '#F8F1E2';
      ctx.font = '600 78px ' + FONT_SERIF;
      ctx.fillText(M.dog.name, W / 2, 330);

      var title = titleList()[M.A.dmEl][M.topStat][0];
      ctx.fillStyle = '#E6C77D';
      ctx.font = '500 33px ' + FONT_SANS;
      ctx.fillText('“' + title + '”', W / 2, 384);

      circleImage(ctx, im, W / 2, 540, 112);

      ctx.fillStyle = 'rgba(243,235,220,.82)';
      ctx.font = '500 22px ' + FONT_SANS;
      var cap = M.dog.meta ? M.dog.meta + ' · ' + L(M.guardian.r) : '수호 · ' + gName(M.guardian);
      ctx.fillText(cap, W / 2, 694);
      ctx.fillStyle = 'rgba(243,235,220,.5)';
      ctx.font = '400 19px ' + FONT_SANS;
      ctx.fillText('일주 ' + MEONG.GANJI(M.A.p.day) + ' ' + MEONG.GANJI_KO(M.A.p.day) + ' · ' + gName(M.guardian), W / 2, 726);

      /* 애착을 맨 위에, 나머지는 값이 큰 순서로 — 5칸 대신 연속형 바 */
      var keys = ['attach'].concat(['eat', 'stub', 'charm', 'fear'].sort(function (a, b) { return M.stats[b] - M.stats[a]; }));
      var y0 = 792, gap = 64, barX = 300, barW = 560, barH = 16;
      keys.forEach(function (k, i) {
        var st = statsList().filter(function (x) { return x.key === k; })[0];
        var v = M.stats[k], y = y0 + i * gap;
        ctx.textAlign = 'left';
        ctx.fillStyle = k === 'attach' ? '#F0D89C' : '#EFE7D6';
        ctx.font = (k === 'attach' ? '600 ' : '500 ') + '25px ' + FONT_SANS;
        ctx.fillText(st.n, 120, y + 14);

        roundRect(ctx, barX, y, barW, barH, barH / 2);
        ctx.fillStyle = 'rgba(255,255,255,.09)';
        ctx.fill();
        var fw = Math.max(barH, barW * Math.max(0.04, Math.min(1, v / 100)));
        roundRect(ctx, barX, y, fw, barH, barH / 2);
        var lg = ctx.createLinearGradient(barX, y, barX + fw, y);
        if (k === 'attach') { lg.addColorStop(0, '#C9A65C'); lg.addColorStop(.5, '#F0D89C'); lg.addColorStop(1, '#E6C77D'); }
        else { lg.addColorStop(0, 'rgba(230,199,125,.55)'); lg.addColorStop(1, 'rgba(240,216,156,.95)'); }
        ctx.fillStyle = lg;
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = k === 'attach' ? '#F6EEDF' : '#E6C77D';
        ctx.font = '600 24px ' + FONT_SANS;
        ctx.fillText(String(v), W - 120, y + 15);
      });

      ctx.textAlign = 'center';
      var st0 = statsList().filter(function (x) { return x.key === M.topStat; })[0];
      var bl = M.stats[M.topStat] >= 76 ? 'hi' : (M.stats[M.topStat] >= 52 ? 'mid' : 'lo');
      ctx.fillStyle = 'rgba(243,235,220,.72)';
      ctx.font = '400 22px ' + FONT_SANS;
      var lines = wrap(ctx, st0[bl], W - 220).slice(0, 2);
      lines.forEach(function (l, i) { ctx.fillText(l, W / 2, 1150 + i * 32); });

      footer(ctx, W, H);
      return cv.toDataURL('image/png');
    });
  }

  /* ---------- 카드 2 · 이 집의 실세 (공식·본문·PDF와 같은 판정) ---------- */
  function cardBoss(M) {
    var W = 1080, H = 1350, cv = $('#cardCanvas'), ctx = cv.getContext('2d');
    var B = M.boss || { name: M.bossName, dogIsBoss: M.dogIsBoss, idx: 0 };
    var portrait = state.photo ? loadImg(state.photo) : loadImg(artUrl(10));
    return portrait.then(function (im) {
      baseCard(ctx, W, H);
      var C = M.compat;
      var T = MEONG.chemiTier(C.score), rel = { name: T.name, line: T.line };
      ctx.textAlign = 'center';

      ctx.fillStyle = 'rgba(243,235,220,.55)';
      ctx.font = '400 22px ' + FONT_SANS;
      ctx.fillText('우리 집 케미 ' + C.score + '점 · ' + rel.name, W / 2, 236);

      ctx.fillStyle = 'rgba(243,235,220,.62)';
      ctx.font = '400 26px ' + FONT_SANS;
      ctx.fillText('이 집의 실세는', W / 2, 330);

      ctx.fillStyle = '#F8F1E2';
      ctx.font = '600 96px ' + FONT_SERIF;
      ctx.fillText(B.name, W / 2, 446);

      ctx.fillStyle = '#E6C77D';
      ctx.font = '500 34px ' + FONT_SANS;
      ctx.fillText(L(MEONG.bossSub(M)), W / 2, 510);   /* PDF 15쪽과 같은 함수·같은 문구 */

      circleImage(ctx, im, W / 2, 690, 110);

      ctx.fillStyle = 'rgba(243,235,220,.74)';
      ctx.font = '400 23px ' + FONT_SANS;
      var ls = wrap(ctx, rel.line, W - 210).slice(0, 2);
      ls.forEach(function (l, i) { ctx.fillText(l, W / 2, 880 + i * 34); });

      /* 공식 줄은 PDF 15쪽에만 — 카드는 판정 결과만 (지수·공식은 싣지 않는다) */
      ctx.fillStyle = '#F6EEDF';
      ctx.font = '400 30px ' + FONT_SERIF;
      var tail = B.tail || '오늘도 결정은 ' + B.name;
      var tl = wrap(ctx, tail, W - 200).slice(0, 2);
      tl.forEach(function (l, i) { ctx.fillText(l, W / 2, 1000 + i * 42); });

      footer(ctx, W, H, '여러분 집은 누가 실세예요?');
      return cv.toDataURL('image/png');
    });
  }

  /* ---------- 카드 3 · 편지 단독 (길일은 작은 배지로) ---------- */
  function cardWalk(M) {
    var W = 1080, H = 1350, cv = $('#cardCanvas'), ctx = cv.getContext('2d');
    return loadImg(state.photo || artUrl(10)).then(function (im) {
      baseCard(ctx, W, H);
      ctx.textAlign = 'center';

      var first = M.walks.first;
      ctx.fillStyle = 'rgba(230,199,125,.9)';
      ctx.font = '500 21px ' + FONT_SANS;
      ctx.fillText((NYANG.isCat() ? '2027 첫 교감 길일 · ' : '2027 첫 산책 길일 · ') + (first ? first.m + '월 ' + first.d + '일' : '—'), W / 2, 236);

      ctx.fillStyle = 'rgba(243,235,220,.5)';
      ctx.font = '400 20px ' + FONT_SANS;
      ctx.fillText('— ' + MEONG.josa(M.dog.name, '이/가') + ' 보내는 편지', W / 2, 292);

      circleImage(ctx, im, W / 2, 420, 84);

      var lines = letterList()[M.A.dmEl];
      ctx.fillStyle = '#F6EEDF';
      ctx.font = '400 40px ' + FONT_SERIF;
      var y = 600;
      lines.forEach(function (l) {
        sentLines(l).forEach(function (sent) {
          var ws = wrap(ctx, sent, W - 220);
          ws.forEach(function (x) {
            ctx.fillText(x, W / 2, y);
            y += 56;
          });
          y += 18;
        });
      });

      ctx.fillStyle = '#E6C77D';
      ctx.font = '500 34px ' + FONT_SERIF;
      ctx.fillText('— ' + M.dog.name, W / 2, y + 22);

      /* 길일은 작은 서브배지로 — 편지 감성을 방해하지 않게 */
      var badgeY = 1146;
      ctx.strokeStyle = 'rgba(230,199,125,.28)'; ctx.lineWidth = 1;
      roundRect(ctx, W / 2 - 250, badgeY - 30, 500, 58, 29); ctx.stroke();
      ctx.fillStyle = 'rgba(230,199,125,.9)';
      ctx.font = '500 21px ' + FONT_SANS;
      ctx.fillText((NYANG.isCat() ? '2027 대표 교감 길일  ' : '2027 대표 산책 길일  ') + M.walks.best3.map(function (x) { return x.m + '.' + x.d; }).join('  ·  '), W / 2, badgeY + 8);

      footer(ctx, W, H, NYANG.isCat() ? '우리 애도 뽑아 보기 · 냥명록' : '우리 애도 뽑아 보기 · 멍명록');
      return cv.toDataURL('image/png');
    });
  }

  function esc0(s) { return s; }
  function refreshCard() {
    if (!state.result) return;
    drawCard('stats').then(function (url) {
      state.cards.stats = url;
      var el = $('#prev1');
      if (el) el.src = url;
    });
  }
  function drawCard(type) {
    if (!state.result) return Promise.resolve('');
    var M = state.result;
    if (type === 'stats') return cardStats(M);
    if (type === 'boss') return cardBoss(M);
    return cardWalk(M);
  }

  /* ---------- 다운로드 / 공유 ---------- */
  function download(dataUrl, name) {
    var a = document.createElement('a');
    a.href = dataUrl; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function saveCard(type, filename) {
    drawCard(type).then(function (url) {
      download(url, filename);
      toast('이미지를 저장했어요 · 사진첩에서 확인해 주세요');
    });
  }

  function shareCard() {
    var url = state.cards.stats;
    if (!url) return;
    fetch(url).then(function (r) { return r.blob(); }).then(function (blob) {
      var cat = NYANG.isCat();
      var file = new File([blob], (cat ? '냥명록_묘생스탯' : '멍명록_견생스탯') + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: cat ? '냥명록 · 묘생 스탯' : '멍명록 · 견생 스탯', text: '우리 아이 ' + (cat ? '묘생' : '견생') + ' 스탯이에요 🐾' }).catch(function () { });
      } else {
        download(url, cat ? '냥명록_묘생스탯.png' : '멍명록_견생스탯.png');
        toast('이미지를 저장했어요 · 인스타에 올려 보세요');
      }
    });
  }

  /* ---------- 강아지 ↔ 고양이 토글 ----------
     계산은 그대로 두고, 페이지에 찍힌 글자(data-dog/data-cat)와 스탯·칭호·목차·가격표만 바꾼다. */
  var pickPlanFn = null;
  var DOC = {
    dog: { t: '멍명록(犬命錄) · 강아지 사주 무료 맛보기',
           d: '멍명록(犬命錄) — 강아지 사주 삼주(三柱)와 인연일로 읽는 타고난 기질, 견생 스탯 5종, 2027 산책 길일. 무료 맛보기.' },
    cat: { t: '냥명록(猫命錄) · 고양이 사주 무료 맛보기',
           d: '냥명록(猫命錄) — 고양이 사주 삼주(三柱)와 묘연일로 읽는 타고난 기질, 묘생 스탯 5종, 2027 교감 길일. 무료 맛보기.' }
  };
  var BREEDS = {
    dog: ['말티즈', '푸들', '포메라니안', '치와와', '시츄', '비숑', '진돗개', '시바', '코기', '리트리버', '비글', '믹스'],
    cat: ['코리안숏헤어', '러시안블루', '스코티시폴드', '샴', '페르시안', '브리티시숏헤어', '먼치킨', '아비시니안', '랙돌', '노르웨이숲', '터키시앙고라', '믹스']
  };

  function applyCopy() {
    var m = NYANG.get();
    $$('[data-dog], [data-html-dog]').forEach(function (el) {
      var isHtml = el.hasAttribute('data-html-dog');
      var v = el.getAttribute(isHtml ? 'data-html-' + m : 'data-' + m);
      if (v == null) return;
      if (isHtml) el.innerHTML = v; else el.textContent = v;
    });
    $$('[data-ph-dog]').forEach(function (el) {
      var v = el.getAttribute('data-ph-' + m);
      if (v != null) el.setAttribute('placeholder', v);
    });
    $$('[data-al-dog]').forEach(function (el) {
      var v = el.getAttribute('data-al-' + m);
      if (v != null) el.setAttribute('aria-label', v);
    });
    var dl = $('#breedList');
    if (dl) dl.innerHTML = BREEDS[m].map(function (b) { return '<option value="' + b + '">'; }).join('');
    document.body.classList.toggle('is-cat', m === 'cat');
    document.title = DOC[m].t;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', DOC[m].d);
    if (pickPlanFn) pickPlanFn(state.plan || '12');
  }

  function syncSwitch() {
    $$('#petSwitch button').forEach(function (x) {
      var on = x.getAttribute('data-pet') === NYANG.get();
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setMode(m) {
    if (m === NYANG.get()) return;
    NYANG.set(m);
    syncSwitch();
    applyCopy();
    /* 이미 결과가 떠 있으면 같은 입력으로 다시 계산해 화면도 같이 바꿔 준다(계산값은 동일) */
    if (state.input && state.result) {
      var M = MEONG.build(state.input);
      if (!M.err) render(M, true);
    }
  }

  function bindPetSwitch() {
    var box = $('#petSwitch');
    syncSwitch();
    if (!box) return;
    $$('button', box).forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-pet')); });
    });
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    $('#goForm').addEventListener('click', function () { $('#formSection').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#noBirth').addEventListener('change', function () {
      var on = this.checked;
      $('#dogBirth').disabled = on;
      $('#birthHint').textContent = on
        ? '입양일을 태어난 날로 봅니다. 입양일을 꼭 넣어 주세요.'
        : petName() + '는 태어난 시각을 몰라도 괜찮아요. 삼주(三柱)로 봅니다.';
    });
    $('#dogForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = collect();
      var err = $('#errMsg');
      if (!input.name) { err.textContent = '반려견 이름을 넣어 주세요.'; err.hidden = false; return; }
      if (!input.birth && !input.adopt) { err.textContent = '생년월일이나 입양일 중 하나는 필요해요.'; err.hidden = false; return; }
      err.hidden = true;
      state.input = input;
      var M = MEONG.build(input);
      if (M.err) { err.textContent = M.err; err.hidden = false; return; }
      render(M);
    });
    $('#dl1').addEventListener('click', function () { saveCard('stats', (NYANG.isCat() ? '냥명록_묘생스탯_' : '멍명록_견생스탯_') + (state.result ? state.result.dog.name : 'card') + '.png'); });
    $('#shareBtn').addEventListener('click', shareCard);

    /* 강아지 사진 — 카드 원 안에 넣는다(선택). 없으면 수호 엠블럼. */
    var ph = $('#dogPhoto'), clr = $('#dogPhotoClear');
    if (ph) {
      ph.addEventListener('change', function () {
        var f = ph.files && ph.files[0];
        if (!f) return;
        if (!/^image\//.test(f.type)) { toast('이미지 파일만 넣을 수 있어요'); return; }
        var fr = new FileReader();
        fr.onload = function () {
          state.photo = String(fr.result);
          delete loaded[state.photo];   /* 같은 파일을 다시 골라도 새로 읽는다 */
          clr.hidden = false;
          refreshCard();
          toast('카드에 사진을 넣었어요');
        };
        fr.readAsDataURL(f);
      });
      clr.addEventListener('click', function () {
        state.photo = ''; ph.value = ''; clr.hidden = true;
        refreshCard();
      });
    }
    /* ---------- 리포트 구성(12·20·30장) 선택 → 노란 버튼 문구 갱신 ---------- */
    var PLANS = {
      '12': { head: '얼리버드 5,000원', cap: '1견 · PDF 12장 기준',
              cta: '내 아이 12장 5,000원으로 받기',
              fine: '상품 페이지에서 아이 정보 5칸을 적으면 ‘구성’이 열려요. ‘1견 기본(12장)’을 고르면 A5 PDF로 보내드려요.' },
      '20': { head: '얼리버드 9,000원', cap: '1견+보호자 · A5 20장 기준',
              cta: '보호자 궁합 합본 20장 9,000원으로 받기',
              fine: '상품 페이지에서 정보 5칸을 적으면 ‘구성’이 열려요. ‘보호자 궁합 합본(20장)’을 고르면 보호자 정보는 주문 후 톡톡으로 받아요.' },
      '30': { head: '얼리버드 12,000원', cap: '1견+가족 한 명 · A5 26~30장 기준',
              cta: '다견·가족 합본 12,000원으로 받기',
              fine: '상품 페이지에서 정보 5칸을 적으면 ‘구성’이 열려요. ‘다견·가족 합본(26~30장)’을 고르면 두 번째 아이 정보는 주문 후 톡톡으로 받아요.' }
    };
    var CAT_PLANS = {
      '12': { head: '얼리버드 5,000원', cap: '1묘 · PDF 12장 기준',
              cta: '내 아이 12장 5,000원으로 받기',
              fine: '상품 페이지에서 아이 정보 5칸을 적으면 ‘구성’이 열려요. ‘1묘 기본(12장)’을 고르면 A5 PDF로 보내드려요.' },
      '20': { head: '얼리버드 9,000원', cap: '1묘+집사 · A5 20장 기준',
              cta: '집사 궁합 합본 20장 9,000원으로 받기',
              fine: '상품 페이지에서 정보 5칸을 적으면 ‘구성’이 열려요. ‘집사 궁합 합본(20장)’을 고르면 집사 정보는 주문 후 톡톡으로 받아요.' },
      '30': { head: '얼리버드 12,000원', cap: '1묘+가족 한 명 · A5 26~30장 기준',
              cta: '다묘·가족 합본 12,000원으로 받기',
              fine: '상품 페이지에서 정보 5칸을 적으면 ‘구성’이 열려요. ‘다묘·가족 합본(26~30장)’을 고르면 두 번째 아이 정보는 주문 후 톡톡으로 받아요.' }
    };
    function plansFor() { return NYANG.isCat() ? CAT_PLANS : PLANS; }
    /* ---------- 얼리버드 50% → 정가 자동 전환 (2027-01-01 09:00 KST = 00:00 UTC) ----------
       천명록(index.html)의 NEWYEAR 전환과 같은 시각·규칙이다. 그 시각이 지나면 .eb 배지·.pk-old·<s> 취소선·
       얼리버드 문구를 걷어내고 구성 카드·구매 버튼·안내 문구를 정가 10,000 · 14,000 · 17,000원으로 바꾼다. */
    var NEWYEAR = Date.now() >= Date.UTC(2027, 0, 1, 0, 0);
    if (NEWYEAR) {
      var EARLY = { '12': '5,000', '20': '9,000', '30': '12,000' };
      var FULL = { '12': '10,000', '20': '14,000', '30': '17,000' };
      [PLANS, CAT_PLANS].forEach(function (set) {
        ['12', '20', '30'].forEach(function (k) {
          var x = set[k];
          x.cta = x.cta.replace(EARLY[k] + '원', FULL[k] + '원');
          x.head = FULL[k] + '원';
        });
      });
      $$('#packs .pk[data-plan]').forEach(function (c) {
        var k = c.getAttribute('data-plan');
        var p = c.querySelector('.pk-p'), old = c.querySelector('.pk-old');
        if (p) p.textContent = FULL[k] + '원';
        if (old) old.parentNode.removeChild(old);
      });
      var eb = $('.price-hero .eb');
      if (eb) eb.parentNode.removeChild(eb);
      var pnote = $('.pk-note');
      if (pnote) {
        ['data-html-dog', 'data-html-cat'].forEach(function (a) {
          var v = pnote.getAttribute(a);
          if (v) pnote.setAttribute(a, v.replace(/<br>(?:12\/31|1\/1|1월 1일)[\s\S]*$/, ''));
        });
      }
      /* 결과 화면 가격표(.pricing) — 기간 안내·얼리버드 뱃지·취소선을 걷고 정가만 남긴다 */
      $$('.pricing p.tiny.center').forEach(function (el) {
        if (/얼리버드|이후 정가/.test(el.textContent)) el.parentNode.removeChild(el);
      });
      $$('.pricing .price-card').forEach(function (card) {
        var b = card.querySelector('[data-plan]');
        var k = b ? b.getAttribute('data-plan') : '';
        if (!FULL[k]) return;
        var sale = card.querySelector('.sale');
        if (sale) sale.parentNode.removeChild(sale);
        var s = card.querySelector('.pc-price s');
        if (s) s.parentNode.removeChild(s);
        var p = card.querySelector('.pc-price b');
        if (p) p.textContent = FULL[k] + '원';
        if (!b) return;
        ['data-dog', 'data-cat'].forEach(function (a) {
          var v = b.getAttribute(a);
          if (v && v.indexOf(EARLY[k] + '원') >= 0) b.setAttribute(a, v.replace(EARLY[k] + '원', FULL[k] + '원'));
        });
        if (b.textContent.indexOf(EARLY[k] + '원') >= 0) b.textContent = b.textContent.replace(EARLY[k] + '원', FULL[k] + '원');
      });
    }
    var pkBtns = $$('.pk[data-plan]');
    var packsHead = $('#packsHead'), packsCap = $('#packsCap');
    var buyLabel = $('#buyLabel'), fineNote = $('#fineNote'), buyTop = $('#buyTop');

    function pickPlan(p) {
      var d = plansFor()[p];
      if (!d) return;
      state.plan = p;
      pkBtns.forEach(function (b) {
        var on = b.getAttribute('data-plan') === p;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      if (packsHead) packsHead.textContent = d.head;
      if (packsCap) packsCap.textContent = d.cap;
      if (buyLabel) buyLabel.textContent = d.cta;
      if (fineNote) fineNote.textContent = d.fine;
      if (buyTop) buyTop.setAttribute('data-plan', p);
    }
    pickPlanFn = pickPlan;

    pkBtns.forEach(function (b, i) {
      /* 카드 클릭은 선택만 한다 — 스마트스토어는 아래 노란 버튼을 눌렀을 때만 이동 */
      b.addEventListener('click', function () { pickPlan(b.getAttribute('data-plan')); });
      b.addEventListener('keydown', function (e) {
        var j = -1, n = pkBtns.length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
        if (j < 0) return;
        e.preventDefault();
        pickPlan(pkBtns[j].getAttribute('data-plan'));
        pkBtns[j].focus();
      });
    });
    if (pkBtns.length) pickPlan('12');

    /* ---------- 구매 버튼 — 노란 버튼(#buyTop)과 결과 안 구성 카드 버튼만 스마트스토어로 이동 ---------- */
    $$('[data-plan]').forEach(function (b) {
      if (b.classList.contains('pk')) return;   /* 구성 카드는 선택용 */
      b.addEventListener('click', function () {
        var url = buyUrl(b.getAttribute('data-plan'));
        if (BUY.openNew) window.open(url, '_blank', 'noopener');
        else location.href = url;
        toast('스마트스토어로 이동했어요');
      });
    });
  }

  function boot() {
    initHours(); bindSeg('#dogCal'); bindSeg('#ownerCal'); bindGender(); bind();
    applyCopy(); bindPetSwitch();
    // 데모 채우기 (주소에 ?demo=1)
    if (/[?&]demo=1/.test(location.search)) {
      $('#dogName').value = '콩이';
      $('#dogBirth').value = '2021-04-12';
      $('#breed').value = '말티즈';
      state.gender = '여아';
      $$('#dogGender button').forEach(function (b) {
        var on = b.dataset.g === state.gender;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $('#adopt').value = '2021-06-05';
      if ($('#ownerNick')) $('#ownerNick').value = '서연';
      $('#ownerBirth').value = '1992-08-22';
      $('#ownerHour').value = '7';
      $('#ownerBox').open = true;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 빌드 스크립트에서 카드 PNG를 뽑을 때 쓰는 창구 */
  window.__meong = {
    run: function (input) { var M = MEONG.build(input); render(M); return M; },
    card: function (type) { return drawCard(type); },
    state: state
  };
})();
