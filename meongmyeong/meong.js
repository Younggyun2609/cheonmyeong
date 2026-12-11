/* ================= 멍명록(犬命錄) — 강아지 삼주 + 인연일 엔진 ================= */
/* engine.js 의 만세력 계산(calcPillars·십신·관계)을 그대로 쓰고,
   강아지용 모델(스탯·칭호·2027 산책 길일·케미)을 얹는다.
   ※ 견종·성별은 계산에 넣지 않는다 — 표기(메타)와 문장 톤만 바꾼다.
     성별은 사주(삼주·인연일)·스탯·대운·길일 어디에도 더하거나 빼지 않는다.
     중성화 여부와도 무관하다 — 남아/여아는 이름표와 호칭에만 쓰인다. */

var MEONG = (function () {
  var ANIMAL_KO = ['쥐수호', '소수호', '호랑이수호', '토끼수호', '용수호', '뱀수호', '말수호', '양수호', '원숭이수호', '닭수호', '개수호', '돼지수호'];
  var ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEM_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCH_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var EL = ['목', '화', '토', '금', '수'];
  var EL_HAN = ['木', '火', '土', '金', '水'];
  var GANJI = function (p) { return STEM_HAN[p[0]] + BRANCH_HAN[p[1]]; };
  var GANJI_KO = function (p) { return STEM_KO[p[0]] + BRANCH_KO[p[1]]; };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ================= 한국어 조사 처리 =================
     josa('구름', '이/가') -> '구름이'   josa('콩이', '이/가') -> '콩이가'
     josa('경인', '은/는') -> '경인은'   josa('庚寅', '은/는') -> '庚寅은' (한자 마지막 글자의 한글 독음으로 판정)
     pair 는 "받침 있음/받침 없음" 순서. '으로/로' 는 ㄹ받침이면 '로'.
     PDF·웹·공유 카드가 모두 이 함수 하나만 쓴다 — '이(가)' 같은 깨짐 0건. */
  var HANJA_READ = {
    '甲': '갑', '乙': '을', '丙': '병', '丁': '정', '戊': '무', '己': '기', '庚': '경', '辛': '신', '壬': '임', '癸': '계',
    '子': '자', '丑': '축', '寅': '인', '卯': '묘', '辰': '진', '巳': '사', '午': '오', '未': '미', '申': '신', '酉': '유', '戌': '술', '亥': '해'
  };
  function lastReading(word) {
    var t = String(word == null ? '' : word).replace(/\s+$/, '');
    if (!t) return '';
    var c = t.charAt(t.length - 1);
    return HANJA_READ[c] || c;
  }
  function jongOf(s) {
    if (!s) return -1;
    var c = s.charAt(s.length - 1), code = c.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28;   /* 0=받침 없음 */
    if (c >= '0' && c <= '9') return '013678'.indexOf(c) >= 0 ? 1 : 0;    /* 영일삼육칠팔=받침 */
    if (/[A-Za-z]/.test(c)) return /[aeiouwy]/i.test(c) ? 0 : 1;
    var JA = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
    var i = JA.indexOf(c);
    if (i >= 0) return [1, 1, 4, 2, 2, 8, 8, 4, 4, 7, 7, 1, 0, 1, 1, 1, 16, 16, 17, 1][i] || 0;
    return -1;
  }
  /* pair 표기: '이/가'·'은/는'·'을/를'·'으로/로' 는 받침 있는 쪽이 앞.
     '와/과' 만 관용 표기가 반대(받침 없는 쪽이 앞)라 뒤집어 읽는다. */
  var JOSA_FLIP = { '와/과': 1 };
  function jpart(word, pair) {
    var parts = String(pair).split('/');
    var j = jongOf(lastReading(word));
    if (j < 0) return parts[0];
    var has = j !== 0;
    if (pair === '으로/로' && j === 8) has = false;   /* ㄹ받침은 '로' */
    var i = (JOSA_FLIP[pair] ? !has : has) ? 0 : 1;
    return parts[i] || parts[0];
  }
  function josa(word, pair) { return String(word == null ? '' : word) + jpart(word, pair); }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((s || '').trim());
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function toSolar(ymd, cal, leap) {
    if (!ymd) return null;
    if (cal === 'l') {
      var s = lunarToSolar(ymd.y, ymd.m, ymd.d, !!leap);
      return s || null;
    }
    return ymd;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function roundHalf(x) { return Math.floor(x + 0.5); }

  /* ---- 삼주 기반 분석 (시주 없음) ---- */
  function analyzeThree(birthSolar, hour) {
    var p = calcPillars(birthSolar.y, birthSolar.m, birthSolar.d, (hour === '' || hour == null) ? null : +hour, 0, { jaNext: true });
    var dm = p.day[0], dmEl = STEM_EL[dm];
    var slots = [{ k: 'year', s: p.year[0], b: p.year[1] }, { k: 'month', s: p.month[0], b: p.month[1] }, { k: 'day', s: p.day[0], b: p.day[1] }];
    if (p.hour) slots.push({ k: 'hour', s: p.hour[0], b: p.hour[1] });
    var cnt = [0, 0, 0, 0, 0];
    slots.forEach(function (x) { cnt[STEM_EL[x.s]]++; cnt[BRANCH_EL[x.b]]++; });
    var groups = [0, 0, 0, 0, 0];
    slots.forEach(function (x) {
      if (x.k !== 'day') groups[TG_GROUP[tenGod(dm, x.s)]]++;
      groups[TG_GROUP[tenGod(dm, BRANCH_MAIN[x.b])]]++;
    });
    var W = { year: [1, 1], month: [1.4, 3], day: [0, 2], hour: [1, 1] };
    var help = 0, harm = 0;
    slots.forEach(function (x) {
      var w = W[x.k];
      var eff = function (e, wt) { if (e === dmEl || (e + 1) % 5 === dmEl) help += wt; else harm += wt; };
      if (x.k !== 'day') eff(STEM_EL[x.s], w[0]);
      eff(BRANCH_EL[x.b], w[1]);
    });
    var ratio = help + harm > 0 ? help / (help + harm) : 0.5;
    var cls = ratio >= 0.48 ? 2 : (ratio <= 0.30 ? 0 : 1);
    var monthEl = BRANCH_EL[p.month[1]];
    var deuk = (monthEl === dmEl) || ((monthEl + 1) % 5 === dmEl);
    /* 용신: 신강이면 설기(관·식·재) 중 가장 약한 것, 신약이면 인·비 중 약한 것 */
    var yong;
    if (cls === 2) { var c1 = [(dmEl + 3) % 5, (dmEl + 1) % 5, (dmEl + 2) % 5]; yong = c1.reduce(function (a, b) { return cnt[b] < cnt[a] ? b : a; }, c1[0]); }
    else if (cls === 0) { var c2 = [(dmEl + 4) % 5, dmEl]; yong = c2.reduce(function (a, b) { return cnt[b] < cnt[a] ? b : a; }, c2[0]); }
    else { var lo = 99; for (var i = 0; i < 5; i++) if (cnt[i] < lo) { lo = cnt[i]; yong = i; } }
    return { p: p, dm: dm, dmEl: dmEl, slots: slots, cnt: cnt, groups: groups, help: help, harm: harm, ratio: ratio, cls: cls, deuk: deuk, yong: yong, xi: (yong + 4) % 5, gi: (yong + 3) % 5, gu: (yong + 2) % 5 };
  }

  /* ---- 견생 스탯 5종 ---- */
  function statsOf(A) {
    var g = A.groups, cnt = A.cnt, br = A.p.day[1];
    var yang = STEM_YY[A.dm] > 0;
    var eat = 24 + 15 * g[1] + 8 * cnt[2] + (A.deuk ? 7 : 0) + (BRANCH_EL[br] === 2 ? 8 : 0);
    var stub = 22 + 13 * g[0] + 10 * g[3] + 4 * cnt[2] + (A.cls === 2 ? 10 : 0) + (yang ? 5 : 0);
    var charm = 26 + 12 * g[1] + 9 * cnt[1] + (yang ? 0 : 7) + (br === 3 || br === 6 ? 6 : 0);
    var fear = 18 + 15 * g[3] + 7 * cnt[4] + (A.cls === 0 ? 15 : 0) + (BRANCH_EL[br] === 4 ? 6 : 0) - 4 * g[0];
    var attach = 28 + 12 * g[4] + Math.round(A.ratio * 24) + (A.cls === 0 ? 8 : 0) + (BRANCH_EL[br] === 2 ? 5 : 0);
    var raw = [eat, stub, charm, fear, attach];
    var out = {};
    ['eat', 'stub', 'charm', 'fear', 'attach'].forEach(function (k, i) {
      out[k] = clamp(roundHalf(raw[i]), 18, 96);
    });
    return out;
  }
  function gauge(v) { return clamp(Math.round(v / 20), 1, 5); }

  /* ---- 2027 정미년 ---- */
  function yearOf(A, Y) {
    Y = Y || 2027;
    var ys = ((Y - 4) % 10 + 10) % 10, yb = ((Y - 4) % 12 + 12) % 12;
    var st = stemRel(A.p.day[0], ys);
    var br = branchRel(A.p.day[1], yb);
    var fav = elemFav(STEM_EL[ys], A) + elemFav(BRANCH_EL[yb], A);
    var sc = 62 + Math.round((st.s * 0.5 + br.s * 0.9 + fav * 0.35) * 13);
    return {
      y: Y, stem: ys, branch: yb, stemEl: STEM_EL[ys], branchEl: BRANCH_EL[yb],
      tg: tenGod(A.p.day[0], ys), stemRel: st, branchRel: br, fav: fav,
      score: clamp(sc, 58, 97)
    };
  }

  /* 월별 키워드 점수 (2027) */
  function monthsOf(A, Y) {
    Y = Y || 2027;
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var mm = calcPillars(Y, m, 15, null, 0, { jaNext: true }).month;
      var fav = elemFav(STEM_EL[mm[0]], A) + elemFav(BRANCH_EL[mm[1]], A) * 1.2;
      var rel = branchRel(A.p.day[1], mm[1]).s;
      var sc = 60 + Math.round((fav * 0.55 + rel * 0.55) * 16);
      var walk = clamp(58 + Math.round(fav * 14 + rel * 16), 48, 96);
      var touch = clamp(60 + Math.round(fav * 12 + Math.abs(rel) * 6 + (A.cls === 2 ? 4 : 0)), 48, 96);
      var cond = clamp(60 + Math.round(fav * 15 - (rel < 0 ? 6 : 0)), 46, 96);
      out.push({ m: m, gz: GANJI(mm), stem: mm[0], branch: mm[1], stemEl: STEM_EL[mm[0]], branchEl: BRANCH_EL[mm[1]],
        score: clamp(sc, 55, 96), fav: fav, rel: rel, walk: walk, touch: touch, cond: cond });
    }
    return out;
  }

  /* 2027 산책 길일 — 월마다 1~2일, 하루의 일진과 강아지 일지의 합·오행을 본다 */
  /* 길일 최소 간격 — 10월 22일·23일처럼 붙은 날이 한 장에 나오지 않게 한다.
     같은 달 안에서는 WALK_GAP일 이상, 달이 바뀌는 자리에서도 WALK_EDGE일 이상 띄운다. */
  var WALK_GAP = 5, WALK_EDGE = 3;
  function pickSpaced(cand, prevAbs, gap, edge) {
    /* cand: 점수 내림차순. 첫 날은 앞 달 마지막 길일과 edge일 이상 떨어진 날 중 최고점 */
    var first = null;
    for (var i = 0; i < cand.length; i++) {
      if (prevAbs == null || cand[i].abs - prevAbs >= edge) { first = cand[i]; break; }
    }
    if (!first) first = cand[0];
    var pick = [first], best = null;
    for (var k = 0; k < cand.length; k++) {
      var x = cand[k];
      if (x === first) continue;
      if (Math.abs(x.abs - first.abs) < gap) continue;
      if (x.sc < first.sc - 8) continue;
      if (!best || Math.abs(x.abs - first.abs) > Math.abs(best.abs - first.abs)) best = x;
    }
    if (!best) {   /* 점수 조건에 맞는 날이 없으면, 간격만 지키는 날 중 가장 먼 쪽 */
      for (var q = 0; q < cand.length; q++) {
        if (cand[q] === first) continue;
        if (Math.abs(cand[q].abs - first.abs) < gap) continue;
        if (!best) best = cand[q];
      }
    }
    if (best) pick.push(best);
    pick.sort(function (a, b) { return a.d - b.d; });
    return pick;
  }

  function walkDays(A, Y, months) {
    Y = Y || 2027;
    var byMonth = {}, top = [], prevAbs = null;
    for (var m = 1; m <= 12; m++) {
      var last = new Date(Date.UTC(Y, m, 0)).getUTCDate();
      var cand = [];
      for (var d = 1; d <= last; d++) {
        var day = calcPillars(Y, m, d, null, 0, { jaNext: true }).day;
        var rel = branchRel(A.p.day[1], day[1]);
        var fav = elemFav(STEM_EL[day[0]], A);
        var sc = 50 + Math.round(rel.s * 22 + fav * 26);
        if (rel.t === '육합' || rel.t === '삼합') sc += 6;
        if (bridgeRelation(A.p.day[1], day[1])) sc += 3;
        /* 토·일요일은 산책 가기 좋으니 살짝 */
        var wd = new Date(Date.UTC(Y, m - 1, d)).getUTCDay();
        if (wd === 0 || wd === 6) sc += 2;
        cand.push({ m: m, d: d, sc: sc, gz: GANJI(day), rel: rel.t, wd: wd, fav: fav, abs: Math.round(Date.UTC(Y, m - 1, d) / 864e5) });
      }
      cand.sort(function (a, b) { return b.sc - a.sc || a.d - b.d; });
      var pick = pickSpaced(cand, prevAbs, WALK_GAP, WALK_EDGE);
      pick.sort(function (a, b) { return a.d - b.d; });
      prevAbs = pick[pick.length - 1].abs;
      byMonth[m] = pick;
      pick.forEach(function (x) { top.push(x); });
    }
    top.sort(function (a, b) { return b.sc - a.sc || (a.m - b.m) || (a.d - b.d); });
    var best3 = [];
    var used = {}, usedGz = {};
    top.forEach(function (x) {
      if (best3.length >= 3) return;
      if (used[x.m] || usedGz[x.gz]) return;
      used[x.m] = 1; usedGz[x.gz] = 1; best3.push(x);
    });
    top.forEach(function (x) {
      if (best3.length >= 3) return;
      if (used[x.m]) return;
      used[x.m] = 1; best3.push(x);
    });
    best3.sort(function (a, b) { return (a.m - b.m) || (a.d - b.d); });
    return { byMonth: byMonth, best3: best3, all: top };
  }
  function bridgeRelation(a, b) {
    /* 합은 아니지만 기운이 이어지는 자리(같은 오행 지지)까지는 살짝 가점 */
    return BRANCH_EL[a] === BRANCH_EL[b];
  }

  /* ---- 2027 둘의 공동 길일 — 보호자 일주 + 반려견 일주 + 각자의 용신을 같이 본다 ----
     p11 산책 길일(강아지 일지만)과 다른 날이 나오도록 점수 축을 바꿔 계산한다. */
  function dayFit(A, day) {
    var rel = branchRel(A.p.day[1], day[1]);
    var favS = elemFav(STEM_EL[day[0]], A), favB = elemFav(BRANCH_EL[day[1]], A);
    return 50 + rel.s * 20 + favS * 22 + favB * 10;
  }
  function coupleWalks(dogA, ownA, Y, dogWalks) {
    Y = Y || 2027;
    var byMonth = {}, all = [], prevAbs = null;
    if (!ownA) return { byMonth: {}, best3: [], all: [] };
    /* 11쪽 산책 길일과 같은 날이 뽑히지 않게 — 기준이 다르니 날짜도 달라야 한다 */
    var usedDog = {};
    if (dogWalks && dogWalks.byMonth) {
      Object.keys(dogWalks.byMonth).forEach(function (m) {
        dogWalks.byMonth[m].forEach(function (x) { usedDog[m + '-' + x.d] = 1; });
      });
    }
    for (var m = 1; m <= 12; m++) {
      var last = new Date(Date.UTC(Y, m, 0)).getUTCDate();
      var cand = [];
      for (var d = 1; d <= last; d++) {
        var day = calcPillars(Y, m, d, null, 0, { jaNext: true }).day;
        var ds = dayFit(dogA, day), os = dayFit(ownA, day);
        /* 둘 다 좋아야 '같이 걷기 좋은 날' — 낮은 쪽을 더 무겁게 */
        var sc = (ds + os) / 2 + Math.min(ds, os) * 0.35;
        if (ds > 62 && os > 62) sc += 3;
        var wd = new Date(Date.UTC(Y, m - 1, d)).getUTCDay();
        if (wd === 0 || wd === 6) sc += 2;
        /* 11쪽 산책 길일과 같은 날은 후보에서 빼고 고른다(그 달에 다른 날이 없을 때만 예외) */
        var relD = branchRel(dogA.p.day[1], day[1]), relO = branchRel(ownA.p.day[1], day[1]);
        cand.push({ m: m, d: d, sc: Math.round(sc), gz: GANJI(day), wd: wd, abs: Math.round(Date.UTC(Y, m - 1, d) / 864e5),
          dogRel: relD.t, ownRel: relO.t, dogFav: elemFav(STEM_EL[day[0]], dogA) + elemFav(BRANCH_EL[day[1]], dogA),
          ownFav: elemFav(STEM_EL[day[0]], ownA) + elemFav(BRANCH_EL[day[1]], ownA) });
      }
      var freeC = cand.filter(function (x) { return !usedDog[x.m + '-' + x.d]; });
      if (freeC.length) cand = freeC;
      cand.sort(function (a, b) { return b.sc - a.sc || a.d - b.d; });
      var pick = pickSpaced(cand, prevAbs, WALK_GAP, WALK_EDGE);
      pick.sort(function (a, b) { return a.d - b.d; });
      prevAbs = pick[pick.length - 1].abs;
      byMonth[m] = pick;
      pick.forEach(function (x) { all.push(x); });
    }
    all.sort(function (a, b) { return b.sc - a.sc || (a.m - b.m) || (a.d - b.d); });
    var best3 = [], used = {};
    all.forEach(function (x) {
      if (best3.length >= 3 || used[x.m]) return;
      used[x.m] = 1; best3.push(x);
    });
    best3.sort(function (a, b) { return (a.m - b.m) || (a.d - b.d); });
    return { byMonth: byMonth, best3: best3, all: all };
  }

  /* ---- 보호자 궁합 (최저 65점) ---- */
  function compatOf(dogA, ownA, dogStats) {
    if (!ownA) return null;
    var st = stemRel(dogA.p.day[0], ownA.p.day[0]);
    var br = branchRel(dogA.p.day[1], ownA.p.day[1]);
    var fill = 0, n = 0;
    ownA.slots.forEach(function (x) { fill += elemFav(STEM_EL[x.s], dogA) + elemFav(BRANCH_EL[x.b], dogA) * 0.6; n++; });
    fill = fill / Math.max(1, n);
    var raw = st.s * 0.42 + br.s * 0.42 + clamp(fill, -1, 1) * 0.16;
    var t = clamp((raw + 1) / 2, 0, 1);
    var score = 65 + Math.round(Math.pow(t, 1.18) * 32);
    return {
      score: clamp(score, 65, 97), stemRel: st, branchRel: br, fill: fill,
      band: score >= 93 ? 4 : (score >= 86 ? 3 : (score >= 78 ? 2 : (score >= 71 ? 1 : 0)))
    };
  }

  /* ---- 월별 톤 — 길일이 있는 달은 반드시 '밖으로 나가는' 키워드로 통일 ----
     (캘린더 키워드와 길일·카드 문구가 서로 어긋나지 않게 한 곳에서 만든다) */
  var MONTH_FLAVOR = ['겨울 한복판, 해가 짧은 달', '설 연휴, 손님이 오는 달', '봄바람, 산책 지형을 바꾸는 달',
    '꽃길 산책이 잘 맞는 달', '초여름, 물을 챙기는 달', '장마 사이 짧은 산책', '무더위, 시간대를 옮기는 달',
    '한여름, 해 뜨기 전 산책', '선선한 바람, 다시 걷는 달', '가을 소풍 달', '낮이 짧아지는 달', '한 해를 정리하는 달'];
  function monthMeta(mo, walks) {
    var days = (walks && walks.byMonth && walks.byMonth[mo.m]) ? walks.byMonth[mo.m] : [];
    var has = days.length > 0;
    /* 키워드는 그 달의 '산책' 점수를 기준으로 — 길일이 있는 달에 실내만 권하는 문구가 나오지 않게 */
    var key = mo.walk >= 80 ? '산책은 길게, 교감은 가까이'
      : mo.walk >= 70 ? '길일엔 밖으로, 나머지는 루틴'
        : mo.walk >= 60 ? '짧게 자주, 밖으로 나가는 달'
          : '짧은 산책이라도 매일 밖으로';
    return { key: key, flavor: MONTH_FLAVOR[mo.m - 1], has: has, days: days };
  }

  /* ---- 이름 오행 — 표준 한국 성명학의 초성 오행 ----
     기준은 **이름 첫 글자의 초성 하나**. (받침·모음·둘째 글자는 세지 않는다)
     ㄱ·ㅋ=목, ㄴ·ㄷ·ㄹ·ㅌ=화, ㅇ·ㅎ=토, ㅅ·ㅈ·ㅊ=금, ㅁ·ㅂ·ㅍ=수.
     사람 이름에서 opt.given 이면 성(첫 글자)을 빼고 이름의 첫 글자를 본다 — 김서연 → 서(ㅅ) 금.
     예: 서연 ㅅ→금 · 지훈 ㅈ→금 · 콩이 ㅋ→목 · 구름 ㄱ→목 */
  var INIT_EL = { 'ㄱ': 0, 'ㄲ': 0, 'ㅋ': 0, 'ㄴ': 1, 'ㄷ': 1, 'ㄸ': 1, 'ㄹ': 1, 'ㅌ': 1, 'ㅇ': 2, 'ㅎ': 2, 'ㅅ': 3, 'ㅆ': 3, 'ㅈ': 3, 'ㅉ': 3, 'ㅊ': 3, 'ㅁ': 4, 'ㅂ': 4, 'ㅃ': 4, 'ㅍ': 4 };
  var INIT_LIST = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var NAME_BASIS = '이름 오행은 이름 첫 글자의 초성 기준이에요 — ㄱ·ㅋ 목, ㄴ·ㄷ·ㄹ·ㅌ 화, ㅇ·ㅎ 토, ㅅ·ㅈ·ㅊ 금, ㅁ·ㅂ·ㅍ 수.';
  var NAME_BASIS_SHORT = '기준: 이름 첫 글자의 초성 — ㄱ·ㅋ 목, ㄴ·ㄷ·ㄹ·ㅌ 화, ㅇ·ㅎ 토, ㅅ·ㅈ·ㅊ 금, ㅁ·ㅂ·ㅍ 수.';
  function nameElement(name, opt) {
    opt = opt || {};
    var t = (name || '').trim();
    if (!t) return null;
    if (opt.given && t.length >= 3) t = t.slice(1);   /* 성(姓) 한 글자를 뺀 이름 */
    for (var i = 0; i < t.length; i++) {
      var code = t.charCodeAt(i);
      if (code < 0xAC00 || code > 0xD7A3) continue;
      var lead = Math.floor((code - 0xAC00) / 588);
      var c = INIT_LIST[lead], e = INIT_EL[c];
      if (e == null) return null;
      return {
        el: e, char: t.charAt(i), initial: c,
        label: t.charAt(i) + '(' + c + ') → ' + EL[e] + '(' + EL_HAN[e] + ')',
        basis: NAME_BASIS, given: !!opt.given
      };
    }
    return null;
  }

  /* ---- 이름 오행 해설 — 12p 11쪽과 20p 19쪽이 같은 문장을 쓰도록 한 곳에서 만든다 ----
     기준은 언제나 '이 아이에게 필요한 오행(용신)'. 이름이 용신과 같다고 이름값을 올리거나
     다르다고 이름을 바꾸라고 하지 않는다. */
  function nameTone(M) {
    var nm = M.nameEl;
    if (!nm) return null;
    var yong = M.A.yong, el = nm.el;
    var gen = (yong + 4) % 5, made = (yong + 1) % 5;
    var head = '이름 첫 글자 ' + nm.char + '의 초성은 ' + nm.initial + ', 기운은 ' + EL[el] + '(' + EL_HAN[el] + ')', need = '필요한 기운은 ' + EL[yong] + '(' + EL_HAN[yong] + ')';
    var body;
    if (el === yong) body = '이름이 필요한 기운을 그대로 담고 있어요. 이름을 부르는 것만으로도 이 아이의 빈자리가 조금씩 채워지는 셈이에요.';
    else if (el === gen) body = '이름의 ' + EL[el] + ' 기운이 필요한 ' + josa(EL[yong], '을/를') + ' 낳아 주는 자리예요. 그래서 이름 자체가 채워 주는 역할을 해요.';
    else if (el === made) body = '이름의 ' + josa(EL[el], '은/는') + ' 필요한 ' + josa(EL[yong], '이/가') + ' 만들어 낸 결과예요. 채워 주진 않지만 흐름은 이어져 있어요.';
    else body = '이름의 ' + josa(EL[el], '은/는') + ' 필요한 ' + josa(EL[yong], '와/과') + ' 결이 달라요. 이름을 바꿀 필요는 없고, 색과 방향으로 ' + josa(EL[yong], '을/를') + ' 채워 주면 충분해요.';
    return { head: head, need: need, body: body, tip: PALETTE_TIP[yong], basis: NAME_BASIS, label: nm.label, char: nm.char, initial: nm.initial };
  }
  var PALETTE_TIP = ['ㄱ·ㅋ 소리로 시작하는 이름이 이 기운을 살려요.', 'ㄴ·ㄷ·ㄹ·ㅌ 소리로 시작하는 이름이 이 기운을 살려요.', 'ㅇ·ㅎ 소리로 시작하는 이름이 이 기운을 살려요.', 'ㅅ·ㅈ·ㅊ 소리로 시작하는 이름이 이 기운을 살려요.', 'ㅁ·ㅂ·ㅍ 소리로 시작하는 이름이 이 기운을 살려요.']

  /* ---- 성별 — 표기와 문장 톤에만 쓴다 ----
     '남아'/'여아' 두 값만 남기고, '남'·'여'·'수컷'·'암컷' 으로 들어와도 같은 값으로 받는다.
     비어 있으면 ''(선택 안 함) — 표지·머리글에서 성별 칸 자체를 만들지 않는다. */
  var GENDER = { '남아': '남아', '여아': '여아', '남': '남아', '여': '여아',
                 '수컷': '남아', '암컷': '여아', 'male': '남아', 'female': '여아' };
  function normGender(v) {
    var s = String(v == null ? '' : v).trim();
    return GENDER[s] || GENDER[s.toLowerCase()] || '';
  }

  /* ---- 전체 모델 ---- */
  function build(input) {
    input = input || {};
    var dogName = (input.name || '').trim() || '이름 없는 강아지';
    var dogBreed = (input.breed || '').trim();
    var dogGender = normGender(input.gender);
    var birthRaw = parseYmd(input.birth);
    var adoptRaw = parseYmd(input.adopt);
    var useAdopt = !!input.useAdopt;   /* 생일 모름 → 입양일을 생일 자리에 */
    var birthSolar = toSolar(birthRaw, input.cal, input.leap);
    var effective = birthSolar;
    if (!effective && adoptRaw) effective = toSolar(adoptRaw, 's', false);
    if (!effective) return { err: '생년월일을 확인해 주세요' };

    var A = analyzeThree(effective, input.hour);
    var adoptSolar = adoptRaw ? toSolar(adoptRaw, 's', false) : null;
    var adoptP = adoptSolar ? calcPillars(adoptSolar.y, adoptSolar.m, adoptSolar.d, null, 0, { jaNext: true }) : null;
    var adoptDay = adoptP ? adoptP.day : null;
    /* 생일과 인연일이 같은 날 — 보호소에서 생일을 몰라 입양일을 생일 자리에 넣은 아이도
       여기에 들어온다. 이때 인연일 기둥을 한 번 더 세면 같은 기둥이 두 번 더해지므로,
       원국·오행·9쪽 풀이가 모두 이 한 값(adoptSame)만 보고 분기한다. */
    var adoptSame = !!(adoptSolar && effective &&
      adoptSolar.y === effective.y && adoptSolar.m === effective.m && adoptSolar.d === effective.d);

    var stats = statsOf(A);
    var order = ['eat', 'stub', 'charm', 'fear', 'attach'];
    var top = order.slice().sort(function (a, b) { return stats[b] - stats[a] || order.indexOf(a) - order.indexOf(b); });

    var Y = 2027;
    var year = yearOf(A, Y);
    var months = monthsOf(A, Y);
    var walks = walkDays(A, Y, months);

    var own = null;
    if (input.owner && input.owner.birth && parseYmd(input.owner.birth)) {
      var ob = toSolar(parseYmd(input.owner.birth), input.owner.cal, input.owner.leap);
      if (ob) {
        var oA = analyzeThree(ob, input.owner.hour);
        own = {
          name: (input.owner.name || '').trim() || '보호자',
          nick: (input.owner.nick || '').trim(),
          hourKnown: !(input.owner.hour === '' || input.owner.hour == null),
          A: oA, birth: ob
        };
      }
    }
    if (own) {
      own.guardian = guardianOf(own.A);
      own.yong = own.A.yong; own.yongEl = EL[own.A.yong];
      own.dmEl = own.A.dmEl; own.dm = own.A.dm;
      own.label = own.nick || own.name;   /* 카드·본문에 쓰는 애칭 */
    }
    var compat = own ? compatOf(A, own.A, stats) : null;
    var gift = own ? fillGift(A, own.A) : null;
    var nm = nameElement(dogName);
    var cwalks = own ? coupleWalks(A, own.A, Y, walks) : { byMonth: {}, best3: [], all: [] };
    if (!walks.first) {
      /* '첫 산책 길일'은 11쪽 캘린더에 찍힌 가장 앞 날 — 카드③·웹·본문이 같은 날을 가리킨다 */
      var f = null;
      for (var mw = 1; mw <= 12 && !f; mw++) {
        var arr = walks.byMonth[mw] || [];
        if (arr.length) f = arr[0];
      }
      walks.first = f || null;
    }

    var model = {
      dog: {
        name: dogName, breed: dogBreed, gender: dogGender,
        /* 표지·프로필에 그대로 찍는 한 줄 — '말티즈 · 여아' / 견종만 있으면 '말티즈' / 성별만 있으면 '여아' */
        meta: [dogBreed, dogGender].filter(Boolean).join(' · '),
        birthSolar: effective, birthInput: birthRaw, cal: input.cal || 's', leap: !!input.leap,
        useAdopt: useAdopt, adoptSolar: adoptSolar, adoptDay: adoptDay, adoptSame: adoptSame
      },
      owner: own,
      A: A, stats: stats, topStat: top[0], order: top,
      guardian: guardianOf(A),
      year: year, months: months, walks: walks, coupleWalks: cwalks, compat: compat, gift: gift,
      nameEl: nm, hourKnown: !(input.hour === '' || input.hour == null)
    };
    var B = bossOf(model);
    model.boss = B; model.bossName = B.name; model.dogIsBoss = B.dogIsBoss;
    model.nameTone = nameTone(model);
    return model;
  }

  /* ---- 이 집의 실세 — 공식은 한 곳, 문장도 한 곳 ----
     실세 지수 = 애착 + 애교 + 식탐×0.4 (최대 236).
     기준선은 실제 분포의 아래쪽(80~90대)에 둔다 — 대부분의 집은 강아지가 실세가 되고,
     스탯이 낮게 나오는 아이만 보호자가 실세가 된다(그래도 두 분기 모두 문장은 완결되게). */
  var BOSS_THRESHOLD = 90;
  var BOSS_DECISION = { eat: '식탐', charm: '애교', stub: '버티기', fear: '눈치', attach: '기다림' };
  /* ---- 15쪽 고정 문장 다변화 ----
     실세 판정은 그대로 두고, 칭호(sub)·전생(past)·문 앞(body)을 강아지 일간 10천간으로 나눈다.
     실세 지수가 90을 넘는 리포트가 서로 똑같아 보이지 않게 하는 것이 목적이다.
     {d} 강아지 이름, {o} 보호자 애칭, {op} 보호자 + '님' */
  var BOSS_SUB = [
    ' 결재만 함', ' 뒤에서 줄만 서 있음', ' 웃으며 따르는 중',
    ' 조용히 챙기는 중', ' 자리를 지키는 중', ' 간식 창고지기',
    ' 결재 도장 담당', ' 눈치만 보는 중', ' 흐름을 따르는 중', ' 발소리만 듣는 중'
  ];
  var BOSS_PAST = [
    '전생에 {d#이/가} 먼저 길을 열고 {o#이/가} 따라 걷던 사이예요. 지금도 산책은 {d#이/가} 앞장서요.',
    '전생에 {d#이/가} {o}의 그림자처럼 붙어 다니던 사이예요. 지금도 그 자리가 그대로 남아 있어요.',
    '전생에 {d#이/가} {o#을/를} 웃게 하던 자리였어요. 지금도 이 집의 기분은 {d#이/가} 먼저 정해요.',
    '전생에 {d#이/가} 밤을 밝히는 등불이고 {o#이/가} 그 곁에서 잠들던 사이예요.',
    '전생에 {d#이/가} 집을 지키는 수호석이고 {o#이/가} 그 위에 앉아 쉬던 사이예요.',
    '전생에 {d#이/가} {o}의 밭을 함께 가꾸던 사이예요. 지금도 먹는 일은 {d#이/가} 먼저 챙겨요.',
    '전생에 {d#이/가} {o}의 칼을 대신 들고 다니던 사이예요. 지금도 규칙은 {d#이/가} 세워요.',
    '전생에 {d#이/가} {o}의 보석함을 지키던 사이예요. 지금도 제일 좋은 자리는 {d} 자리예요.',
    '전생에 {d#이/가} {o#과/와} 같은 배를 타던 사이예요. 지금도 집 안의 흐름은 {d#이/가} 먼저 읽어요.',
    '전생에 {d#이/가} 이슬을 모으고 {o#이/가} 그 물을 마시던 사이예요. 지금도 조용한 자리는 {d#이/가} 차지해요.'
  ];
  var BOSS_BODY = [
    '{d#은/는} {op#을/를} 산책시켜 주는 사람이 아니라, 자기가 이끌어야 할 사람으로 봐요. 그래서 {op#이/가} 힘든 날엔 현관에서 먼저 기다려요.',
    '{d#은/는} {op#을/를} 돌봐야 할 사람으로 봐요. 그래서 {op#이/가} 힘든 날엔 문 앞에서 발소리를 세고 기다려요.',
    '{d#은/는} {op#을/를} 자기가 지켜 줄 사람으로 봐요. 그래서 {op#이/가} 들어오면 온몸으로 반기고, 그 자리에서 결재가 끝나요.',
    '{d#은/는} {op#을/를} 자기 사람으로 봐요. 그래서 {op#이/가} 늦는 날엔 문 앞에 앉아 불이 켜지기를 기다려요.',
    '{d#은/는} {op#을/를} 돌보는 사람으로 봐요. 그래서 문 앞을 자기 자리로 정해 두고, {op#이/가} 올 때까지 그 자리를 비우지 않아요.',
    '{d#은/는} {op#을/를} 챙겨야 할 사람으로 봐요. 그래서 {op#이/가} 들어오면 신발 냄새를 확인하고 나서야 자기 밥을 먹어요.',
    '{d#은/는} {op#을/를} 자기가 이끄는 사람으로 봐요. 그래서 문이 열리면 한 번 돌아보고, 그다음에 먼저 들어가요.',
    '{d#은/는} {op#을/를} 자기 사람으로 봐요. 그래서 문 손잡이 소리만 듣고도 누가 오는지 알아요.',
    '{d#은/는} {op#과/와} 함께 사는 사람으로 봐요. 그래서 창가에서 기다리다가, 문이 열리면 천천히 다가와요.',
    '{d#은/는} {op#을/를} 조용히 기다리는 사람으로 봐요. 그래서 문 앞에 앉아 있다가, 들어오면 발등에 턱을 대요.'
  ];
  /* {d} 강아지 이름 · {o} 보호자 애칭 · {op} 보호자+님, {x#이/가} 는 조사까지 붙여 준다 */
  function bossLine(tpl, dog, own) {
    return tpl.replace(/\{(\w+)#([^}]+)\}/g, function (_, w, pair) {
      var base = w === 'd' ? dog : (w === 'op' ? own + '님' : own);
      return josa(base, pair);
    }).replace(/\{d\}/g, dog).replace(/\{op\}/g, own + '님').replace(/\{o\}/g, own);
  }
  /* 보호자가 실세인 집 — 강아지가 보호자를 보는 방향이 달라진다 */
  var BOSS_PAST_OWNER = [
    '전생에 {d#이/가} {o#을/를} 돌보던 사이였어요. 지금도 그 마음이 그대로 남아 있어요.',
    '전생에 {d#이/가} {o}의 곁을 지키는 자리였어요. 지금도 {o#이/가} 힘든 날이면 먼저 알아채요.',
    '전생에 {d#이/가} {o}의 하루를 챙기던 사이예요. 지금도 밥과 산책의 순서를 {o}에게 맡겨요.',
    '전생에 {d#이/가} {o}의 등 뒤를 지키던 사이예요. 지금도 {o#이/가} 앉으면 발치에 자리를 잡아요.',
    '전생에 {d#이/가} {o}의 손님으로 왔다가 가족이 된 사이예요. 지금도 집안 결정은 {o} 쪽이에요.'
  ];
  var BOSS_BODY_OWNER = [
    '{d#은/는} {op#을/를} 돌보는 사람으로 봐요. 그래서 {op#이/가} 힘든 날엔 먼저 와서 옆에 앉아요.',
    '{d#은/는} {op#을/를} 자기 사람으로 봐요. 그래서 {op#이/가} 앉으면 발치로 와서 턱을 대요.',
    '{d#은/는} {op#을/를} 하루를 정해 주는 사람으로 봐요. 그래서 아침이면 {op}의 발소리를 먼저 찾아요.',
    '{d#은/는} {op#을/를} 챙겨 주는 사람으로 봐요. 그래서 {op#이/가} 바쁜 날엔 조용히 곁에만 있어요.',
    '{d#은/는} {op#과/와} 함께 사는 사람으로 봐요. 그래서 {op#이/가} 들어오면 문 앞까지 나가서 맞아요.'
  ];
  function bossOf(M) {
    var s = M.stats;
    var idx = Math.round(s.attach + s.charm + s.eat * 0.4);
    var dogIsBoss = M.owner ? idx >= BOSS_THRESHOLD : true;
    var dog = M.dog.name, own = M.owner ? (M.owner.label || M.owner.name) : '집사';
    var top = BOSS_DECISION[M.topStat] || '애교';
    var out = { idx: idx, threshold: BOSS_THRESHOLD, dogIsBoss: dogIsBoss, name: dogIsBoss ? dog : own, top: top };
    if (!M.owner) {
      out.line = '아직 집사 정보가 없어 이 아이가 실세예요';
      out.sub = '집사 정보를 넣으면 서열이 정해져요';
      out.role = '보호자 = 아직 결재권만 있는 집사';
      out.body = '보호자 정보를 넣으면 누가 결재하고 누가 마음의 실세인지 함께 봐 드려요.';
      out.idxLine = '세 가지를 더하면 ' + idx + '. 기준 ' + BOSS_THRESHOLD + '을 넘으면 마음의 실세는 ' + josa(dog, '이/가') + ' 돼요.';
      out.tail = '오늘도 결정은 ' + dog;
      return out;
    }
    if (dogIsBoss) {
      var vi = M.A.dm % 10;
      out.head = '이 집의 실세: ' + dog;
      out.sub = '집사 ' + josa(own, '은/는') + BOSS_SUB[vi];
      out.role = own + ' = 간식을 결재하는 집사. 하루의 순서는 ' + josa(dog, '이/가') + ' 정해요.';
      out.body = bossLine(BOSS_BODY[vi], dog, own);
      out.past = bossLine(BOSS_PAST[vi], dog, own);
      out.tips = [
        '간식은 ' + josa(dog, '이/가') + ' 먼저 냄새를 맡게',
        '산책 방향은 ' + own + '님이 한 번, ' + josa(dog, '이/가') + ' 한 번',
        '집에 들어올 때는 ' + josa(dog, '이/가') + ' 먼저 들어가게'];
      out.idxLine = '세 가지를 더하면 ' + idx + '. 기준 ' + BOSS_THRESHOLD + '을 넘었으니 마음의 실세는 ' + josa(dog, '이에요/예요') + '.';
      out.tail = '오늘도 결정은 ' + dog + ', 결재는 ' + own;
    } else {
      var vj = M.owner.A.dm % 10;
      out.head = '이 집의 실세: ' + own;
      out.sub = josa(dog, '은/는') + ' ' + josa(top, '으로/로') + ' 결재를 받는 중';
      out.role = own + ' = 결재권을 쥔 집사. 결재도, 마음의 실세도 ' + own + '님 쪽이에요.';
      out.body = bossLine(BOSS_BODY_OWNER[vj % 5], dog, own);
      out.past = bossLine(BOSS_PAST_OWNER[vj % 5], dog, own);
      out.tips = ['간식은 ' + own + '님이 먼저 손에 쥐고', '산책 방향은 ' + josa(dog, '이/가') + ' 먼저 고르게', '집에 들어올 때는 ' + own + '님이 먼저 들어가며 인사하기'];
      out.idxLine = '세 가지를 더하면 ' + idx + '. 기준 ' + BOSS_THRESHOLD + '에는 닿지 않아서, 마음의 실세는 ' + josa(own, '이에요/예요') + '.';
      out.tail = '결재도 마음의 실세도 ' + own;
    }
    return out;
  }

  /* ---- 공유 카드②와 PDF 15쪽의 보호자 문구는 이 한 곳에서만 나온다 ----
     예전에는 카드 PNG 와 PDF 를 따로 뽑으면서 한쪽만 옛 문구('집사 ○○은 결재만 함')로
     남아, 같은 리포트인데 15쪽은 '결재 도장 담당'이 되는 일이 있었다.
     카드(app.js cardBoss)·리포트(pdf_doc.js pBoss) 모두 MEONG.bossSub(M) 만 읽는다. */
  function bossSub(M) {
    var B = M && M.boss ? M.boss : bossOf(M);
    return B.sub || '';
  }

  /* 수호 캐릭터 — 일주 60갑자 */
  var STEM_POEM = ['새벽 숲을 여는', '봄비를 감아 오르는', '한낮을 밝히는', '저녁불을 지키는', '산맥을 품은',
    '들녘을 가꾸는', '서리 칼을 세운', '달빛을 벼린', '큰 물을 다스리는', '이슬을 모으는'];
  /* 수호 이름의 색은 천간 오행을 따른다 — 庚(금)이면 흰빛, 丙(화)이면 붉은빛.
     예전처럼 지지에 색을 붙이면 '庚午'가 푸른 말(청오)이 되어 오행과 어긋난다. */
  var STEM_COLOR_ADJ = ['푸른빛', '연둣빛', '붉은빛', '주홍빛', '누런빛', '황톳빛', '서릿빛 흰', '은빛', '검푸른빛', '먹빛'];
  var ANIMAL_NOUN = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var BRANCH_NOUN = ['겨울 쥐', '서리 소', '새벽 호랑이', '연둣빛 토끼', '구름 용', '안개 뱀',
    '정오 말', '노을 양', '가을 원숭이', '황혼 닭', '마당의 개', '밤 물 돼지'];
  var BRANCH_ROLE = ['겨울의 씨앗', '서리 밭의 정원사', '새벽의 개척자', '봄의 문지기', '하늘의 길잡이', '안개의 관찰자',
    '정오의 질주자', '노을의 장인', '가을의 재주꾼', '황혼의 기록자', '집을 지키는 수호', '밤의 품'];
  var BRANCH_TAG = ['영리함', '묵직함', '돌격', '다정함', '큰 그림', '기억력',
    '질주', '미감', '재치', '정리', '충직', '밤감성'];
  var BRANCH_DESC = [
    '좁은 틈도 기억해 두었다가, 필요할 때 정확히 꺼내 쓰는 영리함이 있어요.',
    '느려 보여도 한 번 마음먹은 자리는 끝까지 지켜요. 그 묵직함이 집안의 바닥이 돼 줘요.',
    '먼저 움직이고 먼저 살펴요. 새 소리에도 귀를 세우는, 타고난 순찰대장이에요.',
    '겁이 많은 대신 사람의 기분을 먼저 읽어요. 조용한 위로를 잘하는 아이예요.',
    '큰 그림을 그리듯 집안의 흐름을 봐요. 한 번 자리를 잡으면 좀처럼 흔들리지 않아요.',
    '보이지 않는 곳의 냄새와 기척을 오래 기억해요. 관찰이 곧 애정인 아이예요.',
    '몸이 먼저 나가고 마음이 따라와요. 달리기 시작하면 세상이 다 자기 놀이터예요.',
    '작은 결점도 그냥 못 넘기는 눈을 가졌어요. 그 덕에 취향이 아주 분명해요.',
    '판이 바뀌어도 먼저 적응하는 재주가 있어요. 놀이를 스스로 만드는 아이예요.',
    '해 질 무렵이 제일 또렷한 아이예요. 하루의 끝을 조용히 정리해 주는 자리예요.',
    '한 번 가족이 된 자리를 목숨처럼 여겨요. 문 앞에서 기다리는 시간이 곧 사랑이에요.',
    '밤의 기척을 잘 알아요. 낮보다 밤에 더 다정해지는, 그런 아이예요.'
  ];
  var STEM_LINE = [
    '한번 정한 길은 잘 안 꺾어요. 대신 곧게 서 있어서, 기대는 사람이 많아요.',
    '바위를 감아 오르는 유연함이 있어요. 사람 사이를 잇는 데 재주가 있어요.',
    '숨기지 못하는 밝음이에요. 기분이 얼굴에 그대로 써 있어요.',
    '은근히 오래 타는 불이에요. 화려하진 않아도 필요한 자리를 정확히 밝혀요.',
    '쉽게 안 움직여요. 대신 그 자리에 앉으면 집안이 든든해져요.',
    '무엇이든 심으면 자라게 하는 땅이에요. 챙기는 방식이 조용하고 구체적이에요.',
    '결단이 빠르고 원칙이 분명해요. 옳고 그름을 먼저 따져요.',
    '섬세한 미감과 정밀함이 있어요. 티 하나를 못 견디는 눈이 실력의 원천이에요.',
    '크게 품고 멀리 보는 힘이 있어요. 흐름을 읽는 감각이 좋아요.',
    '조용히 스며드는 지혜가 있어요. 말보다 관찰이 먼저예요.'
  ];
  var STEM_DESC = [
    '타고난 중심이 곧은 아이예요. 하고 싶은 일이 생기면 앞장서고, 한번 정한 자리는 잘 비켜서지 않아요. 그래서 산책길에서도 늘 앞에서 길을 열어요.',
    '부드러워 보이지만 실제로는 잘 끊어지지 않는 끈기가 있어요. 새 사람, 새 장소에도 천천히 적응하며 자기 자리를 만들어요.',
    '기분이 그대로 드러나는 아이예요. 신나면 온 집이 신나고, 심심하면 온 집이 심심해져요. 표현이 커서 함께 있으면 지루할 틈이 없어요.',
    '겉으로는 차분한데 속에 오래 타는 온기가 있어요. 좋아하는 사람에게만 그 온기를 보여 줘서, 받은 사람은 꽤 특별한 사람이에요.',
    '쉽게 흥분하지 않고 자기 속도가 분명한 아이예요. 처음 보는 사람에게는 한참 지켜본 다음에 마음을 열어요.',
    '알뜰하고 현실적인 아이예요. 챙겨 주는 방식이 조용하고 구체적이라, 나중에야 그 마음을 알아차리게 돼요.',
    '결단이 빠르고 취향이 분명한 아이예요. 싫은 건 싫다고 확실히 말하고, 좋은 건 끝까지 좋아해요.',
    '섬세하고 기준이 높은 아이예요. 잠자리와 밥그릇의 사소한 차이도 그냥 넘기지 않아요.',
    '크게 품고 멀리 보는 아이예요. 낯선 곳에서도 겁내지 않고 먼저 흐름을 살펴요.',
    '조용히 관찰하는 아이예요. 말 없이도 보호자의 기분을 먼저 알아채는, 눈치 빠른 다정함이 있어요.'
  ];

  function guardianOf(A) {
    var s = A.p.day[0], b = A.p.day[1];
    return {
      idx: b, stem: s, branch: b,
      n: STEM_COLOR_ADJ[s] + ' ' + ANIMAL_NOUN[b],
      n2: STEM_POEM[s] + ' ' + BRANCH_NOUN[b],
      c: EL[STEM_EL[s]] + '(' + STEM_HAN[s] + ') × ' + EL[BRANCH_EL[b]] + '(' + BRANCH_HAN[b] + ')',
      r: BRANCH_ROLE[b],
      g: [EL[A.dmEl] + ' 기운', BRANCH_TAG[b], (STEM_YY[s] > 0 ? '표현형' : '품는형')],
      l: STEM_LINE[s],
      d: STEM_DESC[s] + ' ' + BRANCH_DESC[b],
      art: b
    };
  }

  /* ---- 케미 구간 — 표지·14쪽·15쪽·카드②가 모두 이 함수 하나만 쓴다 ---- */
  function chemiTier(score) {
    var s = clamp(Math.round(score || 0), 0, 100);
    var i = s >= 93 ? 4 : (s >= 86 ? 3 : (s >= 78 ? 2 : (s >= 71 ? 1 : 0)));
    var t = CHEM_TIER[i];
    return { i: i, band: i, name: t.name, label: t.name + ' 케미', d: t.d, line: t.line, role: t.role };
  }

  /* ---- 케미 톤 — 14쪽(생활 리듬)과 16쪽(부딪히는 포인트)이 같은 톤을 쓰도록 ----
     실제 천간·지지 관계에 충·형·극이 있으면 'clash', 해·파만 있으면 'soft', 아니면 'calm'. */
  function chemiTone(C) {
    if (!C) return { k: 'calm', d: '' };
    var st = C.stemRel.t, br = C.branchRel.t;
    var hard = (st === '극' || st === '천간충') || (br === '충' || br === '형');
    var soft = (br === '해' || br === '파');
    var k = hard ? 'clash' : (soft ? 'soft' : 'calm');
    var hardSt = (st === '극' || st === '천간충'), hardBr = (br === '충' || br === '형');
    var where = hardSt && hardBr ? '천간과 지지 모두' : (hardSt ? '천간' : '지지');
    var d;
    if (k === 'clash') d = where + '에서 서로 다른 방향을 보는 자리가 있어요. 그 자리에서만 부딪히고, 나머지 생활은 각자의 리듬대로 굴러가요.';
    else if (k === 'soft') d = '크게 부딪히는 자리는 없고, 지지에서 작은 엇갈림이 한 군데 있어요. 그 자리만 알면 나머지는 편안한 사이예요.';
    else d = '천간과 지지가 모두 잘 맞물려서 부딪히는 자리가 거의 없어요. 생활 리듬이 크게 어긋나지 않는 사이예요.';
    return { k: k, d: d, where: where };
  }

  /* ---- 오행 보완 — 상대 원국에 내 용신이 실제로 있는지만 본다 ----
     dogGives: 강아지 원국(삼주/사주)에 보호자의 용신 기운이 있는가
     ownGives: 보호자 원국에 강아지의 용신 기운이 있는가 */
  function fillGift(dogA, ownA) {
    if (!ownA) return null;
    var has = function (A, e) { return !!(A && A.cnt && A.cnt[e] > 0); };
    var dogGives = has(dogA, ownA.yong), ownGives = has(ownA, dogA.yong);
    var k = dogGives && ownGives ? 'both' : (dogGives ? 'dog' : (ownGives ? 'owner' : 'none'));
    return { k: k, dogGives: dogGives, ownGives: ownGives, dogYong: dogA.yong, ownYong: ownA.yong };
  }

  /* ---- 우리 아이 사용설명서 — '무서운 것'은 실제 겁 스탯으로 분기 ---- */
  var FEAR_ROW = {
    hi: '갑작스러운 큰 소리, 낯선 사람의 손. 먼저 살피게 두고, 부르지 말고 기다리기.',
    mid: '낯선 소리와 새 사람. 한 번 살피게 두고, 손을 내밀어 부르지 않기.',
    lo: '큰 불편 없이 무던한 편. 갑작스러운 큰 소리만 미리 알려 주기.'
  };
  var LIKE_ROW = { eat: '먹는 순서와 냄새 맡기', charm: '이름을 부르는 소리', stub: '자기 방향 고르기', fear: '먼저 살피고 다가가기', attach: '돌아온 뒤 10분' };
  function manualRows(M) {
    var f = M.stats.fear;
    var fb = f >= 76 ? 'hi' : (f >= 52 ? 'mid' : 'lo');
    return [
      { k: '밥', d: '하루 두 끼 · 같은 시간 같은 자리. 간식은 하루 2~3회, 손톱만 하게.' },
      { k: '산책', d: '하루 두 번. 냄새 맡는 시간을 재촉하지 않기. 물은 나갈 때 챙기기.' },
      { k: '좋아하는 것', d: (LIKE_ROW[M.topStat] || '이름을 부르는 소리') + ', 같은 길 나란히 걷기.' },
      { k: '무서운 것', d: FEAR_ROW[fb] },
      { k: '하면 안 되는 것', d: '목줄 당기기, 큰 소리, 갑자기 만지기. 대신 할 행동을 알려 주기.' },
      { k: '비상 연락', d: '보호자 연락처: ____________ / 주치 동물병원: ____________' }
    ];
  }

  return {
    build: build, statsOf: statsOf, gauge: gauge, analyzeThree: analyzeThree,
    guardianOf: guardianOf, nameElement: nameElement, yearOf: yearOf, monthsOf: monthsOf,
    walkDays: walkDays, coupleWalks: coupleWalks, compatOf: compatOf, bossOf: bossOf, bossSub: bossSub,
    nameTone: nameTone, monthMeta: monthMeta, josa: josa, jpart: jpart, jongOf: jongOf, normGender: normGender,
    chemiTier: chemiTier, chemiTone: chemiTone, fillGift: fillGift, manualRows: manualRows, NAME_BASIS: NAME_BASIS, NAME_BASIS_SHORT: NAME_BASIS_SHORT,
    EL: EL, EL_HAN: EL_HAN, ANIMAL: ANIMAL,
    GANJI: GANJI, GANJI_KO: GANJI_KO, STEM_HAN: STEM_HAN, BRANCH_HAN: BRANCH_HAN,
    STEM_KO: STEM_KO, BRANCH_KO: BRANCH_KO, clamp: clamp, parseYmd: parseYmd
  };
})();
