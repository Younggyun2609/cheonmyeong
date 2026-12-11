/* ================= 천명록 만세력 엔진 (KST·절기 기준) ================= */
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEM_A = STEMS.split('');
const BRANCH_A = BRANCHES.split('');
const STEM_KO = '갑을병정무기경신임계';
const BRANCH_KO = '자축인묘진사오미신유술해';
const EL_NAME = ['목', '화', '토', '금', '수'];
const EL_HAN = ['木', '火', '土', '金', '水'];
const EL_COLOR = ['#4E7A5E', '#B5402F', '#A67C3D', '#8A8A92', '#33546F'];
const STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const STEM_YY = [1, -1, 1, -1, 1, -1, 1, -1, 1, -1];
const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
const JANGAN = ['壬癸', '癸辛己', '戊丙甲', '甲乙', '乙癸戊', '戊庚丙', '丙己丁', '乙丁己', '戊壬庚', '庚辛', '辛丁戊', '戊甲壬'];
const TG_NAME = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
const TG_GROUP = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const GROUP_NAME = ['비겁', '식상', '재성', '관성', '인성'];
const STAGES = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
const STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
const JIE_NAME = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];

function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function jdnToYmd(j) {
  const l0 = j + 68569;
  const n = Math.floor((4 * l0) / 146097);
  const l1 = l0 - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l1 + 1)) / 1461001);
  const l2 = l1 - Math.floor((1461 * i) / 4) + 31;
  const jj = Math.floor((80 * l2) / 2447);
  const d = l2 - Math.floor((2447 * jj) / 80);
  const l3 = Math.floor(jj / 11);
  const m = jj + 2 - 12 * l3;
  const y = 100 * (n - 49) + i + l3;
  return { y: y, m: m, d: d };
}
function termList(year) {
  const s = TERMS[year]; if (!s) return null;
  const out = [];
  for (let i = 0; i < 12; i++) {
    const c = s.slice(i * 8, i * 8 + 8);
    const mm = +c.slice(0, 2), dd = +c.slice(2, 4), hh = +c.slice(4, 6), mi = +c.slice(6, 8);
    out.push({ m: mm, d: dd, hh: hh, mi: mi, abs: jdn(year, mm, dd) * 1440 + hh * 60 + mi });
  }
  return out;
}
function calcPillars(y, m, d, hh, mm, opt) {
  opt = opt || {};
  const jaNext = opt.jaNext !== false;
  mm = mm || 0;
  const hasHour = (hh !== null && hh !== undefined && hh !== '');
  const tAbs = jdn(y, m, d) * 1440 + (hasHour ? +hh : 12) * 60 + (+mm);
  /* 일주 */
  let dj = jdn(y, m, d);
  let rolled = false;
  if (hasHour && jaNext && +hh >= 23) { dj += 1; rolled = true; }
  const di = ((dj + 49) % 60 + 60) % 60;
  const day = [di % 10, di % 12];
  /* 월주 */
  let best = null;
  for (let yy = y - 1; yy <= y + 1; yy++) {
    const L = termList(yy);
    if (!L) continue;
    for (let i = 0; i < 12; i++) {
      if (L[i].abs <= tAbs && (!best || L[i].abs > best.abs)) best = { abs: L[i].abs, i: i };
    }
  }
  const mi_ = best ? best.i : 0;
  const mb = (mi_ + 1) % 12;
  /* 연주: 입춘 기준 */
  const LC = termList(y);
  let sy = y;
  if (LC && tAbs < LC[1].abs) sy = y - 1;
  const ys = ((sy - 4) % 10 + 10) % 10;
  const yb = ((sy - 4) % 12 + 12) % 12;
  /* 월간: 오호둔 */
  const mAfterYin = (mb - 2 + 12) % 12;
  const ms = (2 * ys + 2 + mAfterYin) % 10;
  const res = { year: [ys, yb], month: [ms, mb], day: day, hour: null, jie: JIE_NAME[mi_], jieAbs: best ? best.abs : null, rolled: rolled };
  if (hasHour) {
    const hb = Math.floor(((+hh + 1) % 24) / 2);
    const hs = (2 * day[0] + hb) % 10;
    res.hour = [hs, hb];
  }
  return res;
}
function lunarOrder(leap) {
  const o = [];
  for (let m = 1; m <= 12; m++) { o.push([m, false]); if (leap === m) o.push([m, true]); }
  return o;
}
function lunarToSolar(ly, lm, ld, isLeap) {
  const e = LUNAR[ly];
  if (!e) return null;
  const order = lunarOrder(e[1]), lens = e[2];
  let idx = -1;
  for (let i = 0; i < order.length; i++) if (order[i][0] === lm && order[i][1] === !!isLeap) { idx = i; break; }
  if (idx < 0) return null;
  const len = (+lens.charAt(idx) === 3 ? 30 : 29);
  if (ld < 1 || ld > len) return null;
  let j = e[0];
  for (let i = 0; i < idx; i++) j += (+lens.charAt(i) === 3 ? 30 : 29);
  return jdnToYmd(j + ld - 1);
}
function solarToLunar(y, m, d) {
  let j = jdn(y, m, d);
  let ly = y;
  if (LUNAR[ly + 1] && j >= LUNAR[ly + 1][0]) ly = y + 1;
  else if (!LUNAR[ly] || j < LUNAR[ly][0]) ly = y - 1;
  const e = LUNAR[ly]; if (!e) return null;
  let rest = j - e[0];
  const order = lunarOrder(e[1]), lens = e[2];
  for (let i = 0; i < order.length; i++) {
    const len = (+lens.charAt(i) === 3 ? 30 : 29);
    if (rest < len) return { y: ly, m: order[i][0], d: rest + 1, isLeap: order[i][1] };
    rest -= len;
  }
  return null;
}
function tenGod(me, other) {
  const a = STEM_EL[me], b = STEM_EL[other], same = STEM_YY[me] === STEM_YY[other];
  if (a === b) return same ? 0 : 1;
  if ((a + 1) % 5 === b) return same ? 2 : 3;
  if ((a + 2) % 5 === b) return same ? 4 : 5;
  if ((b + 2) % 5 === a) return same ? 6 : 7;
  return same ? 8 : 9;
}
function twelveStage(stem, branch) {
  const step = STEM_YY[stem] > 0 ? 1 : -1;
  let b = STAGE_START[stem], n = 0;
  while (b !== branch) { b = (b + step + 12) % 12; n++; }
  return n;
}
const CHEONUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]];
const MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
const SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
const DOHWA = [9, 0, 6, 3];
const YEOKMA = [2, 8, 5, 11];
const HWAGAE = [4, 11, 10, 1];
const YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
function samhapIdx(b) { for (let i = 0; i < 4; i++) if (SAMHAP[i].indexOf(b) >= 0) return i; return -1; }

function analyze(p) {
  const dm = p.day[0];
  const dmEl = STEM_EL[dm];
  const slots = [];
  slots.push({ k: 'year', s: p.year[0], b: p.year[1] });
  slots.push({ k: 'month', s: p.month[0], b: p.month[1] });
  slots.push({ k: 'day', s: p.day[0], b: p.day[1] });
  if (p.hour) slots.push({ k: 'hour', s: p.hour[0], b: p.hour[1] });
  const cnt = [0, 0, 0, 0, 0];
  slots.forEach(function (x) { cnt[STEM_EL[x.s]]++; cnt[BRANCH_EL[x.b]]++; });
  const total = slots.length * 2;
  const tg = { s: [], b: [] };
  slots.forEach(function (x) {
    tg.s.push(x.k === 'day' ? null : tenGod(dm, x.s));
    tg.b.push(tenGod(dm, BRANCH_MAIN[x.b]));
  });
  const W = { year: [1, 1], month: [1.2, 3], day: [0, 2], hour: [1, 1] };
  let help = 0, harm = 0;
  slots.forEach(function (x) {
    const w = W[x.k];
    const eff = function (e, wt) {
      if (e === dmEl) help += wt; else if ((e + 1) % 5 === dmEl) help += wt; else harm += wt;
    };
    if (x.k !== 'day') eff(STEM_EL[x.s], w[0]);
    eff(BRANCH_EL[x.b], w[1]);
  });
  const ratio = help + harm > 0 ? help / (help + harm) : 0.5;
  const cls = ratio >= 0.50 ? 2 : (ratio <= 0.30 ? 0 : 1);
  const monthEl = BRANCH_EL[p.month[1]];
  const deukryeong = (monthEl === dmEl) || ((monthEl + 1) % 5 === dmEl);
  const guan = (dmEl + 3) % 5, jae = (dmEl + 2) % 5, sik = (dmEl + 1) % 5, in_ = (dmEl + 4) % 5;
  let yong;
  if (cls === 2) {
    const cand = [guan, sik, jae];
    yong = cand.reduce(function (a, b) { return cnt[b] < cnt[a] ? b : a; }, cand[0]);
  } else if (cls === 0) {
    const cand = [in_, dmEl];
    yong = cand.reduce(function (a, b) { return cnt[b] < cnt[a] ? b : a; }, cand[0]);
  } else {
    let lo = 99;
    for (let i = 0; i < 5; i++) if (cnt[i] < lo) { lo = cnt[i]; yong = i; }
  }
  const xi = (yong + 4) % 5, gi = (yong + 3) % 5, gu = (gi + 4) % 5;
  const bIdx = slots.map(function (x) { return x.b; });
  const sal = [];
  if (bIdx.some(function (b) { return CHEONUL[dm].indexOf(b) >= 0; })) sal.push('천을귀인');
  if (bIdx.indexOf(MUNCHANG[dm]) >= 0) sal.push('문창성');
  const sh = samhapIdx(bIdx[2]) >= 0 ? samhapIdx(bIdx[2]) : samhapIdx(bIdx[0]);
  if (sh >= 0) {
    if (bIdx.length > 3 && bIdx.indexOf(DOHWA[sh]) >= 0) sal.push('도화');
    if (bIdx.length > 3 && bIdx.indexOf(YEOKMA[sh]) >= 0) sal.push('역마');
    if (bIdx.indexOf(HWAGAE[sh]) >= 0) sal.push('화개');
  }
  let dayIdx = 0;
  for (let i = 0; i < 60; i++) if (i % 10 === p.day[0] && i % 12 === p.day[1]) { dayIdx = i; break; }
  const sunStart = dayIdx - (dayIdx % 10);
  const gw = [(sunStart + 10) % 12, (sunStart + 11) % 12];
  if (bIdx.some(function (b) { return gw.indexOf(b) >= 0; })) sal.push('공망');
  const rel = [];
  for (let i = 0; i < bIdx.length; i++) for (let j = i + 1; j < bIdx.length; j++) {
    const x = Math.min(bIdx[i], bIdx[j]), y2 = Math.max(bIdx[i], bIdx[j]);
    if (YUKHAP.some(function (p2) { return p2[0] === x && p2[1] === y2; })) rel.push({ t: '합', txt: BRANCH_A[x] + BRANCH_A[y2] + ' 합' });
    if (CHUNG.some(function (p2) { return p2[0] === x && p2[1] === y2; })) rel.push({ t: '충', txt: BRANCH_A[x] + BRANCH_A[y2] + ' 충' });
    for (let s = 0; s < 4; s++) {
      /* 같은 지지끼리(卯卯·戌戌·申申 등)는 합이 아니라 자기 형/동이므로 반합에서 제외 */
      if (x !== y2 && SAMHAP[s].indexOf(x) >= 0 && SAMHAP[s].indexOf(y2) >= 0) rel.push({ t: '반합', txt: BRANCH_A[x] + BRANCH_A[y2] + ' 반합' });
    }
  }
  const groups = [0, 0, 0, 0, 0];
  slots.forEach(function (x, i) { if (tg.s[i] !== null) groups[TG_GROUP[tg.s[i]]]++; groups[TG_GROUP[tg.b[i]]]++; });
  return {
    slots: slots, dm: dm, dmEl: dmEl, cnt: cnt, total: total, tg: tg, groups: groups,
    help: help, harm: harm, ratio: ratio, cls: cls, deukryeong: deukryeong,
    yong: yong, xi: xi, gi: gi, gu: gu, sal: sal, rel: rel,
    stage: slots.map(function (x) { return twelveStage(dm, x.b); })
  };
}
/* ================= v2 확장: 관계·대운 ================= */
const TIANHE = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
const TGCHUNG = [[0, 6], [1, 7], [2, 8], [3, 9]];
const HYEONG_SETS = [[0, 3], [2, 5, 8], [1, 7, 10]];
const SELF_HYEONG = [4, 6, 9, 11];
const HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
const YANGIN = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];

function index60(s, b) {
  for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
  return -1;
}
function elemFav(el, A) {
  if (el === A.yong) return 1;
  if (el === A.xi) return 0.55;
  if (el === A.gi) return -0.65;
  if (el === A.gu) return -0.4;
  return 0;
}
function hasPair(list, a, b) {
  const x = Math.min(a, b), y = Math.max(a, b);
  return list.some(function (p) { return (p.length === 2 && p[0] === x && p[1] === y) || p.indexOf(x) >= 0 && p.indexOf(y) >= 0; });
}
function stemRel(a, b) {
  if (a === b) return { t: '동', s: 0.35 };
  if (hasPair(TIANHE, a, b)) return { t: '천간합', s: 1 };
  if (hasPair(TGCHUNG, a, b)) return { t: '천간충', s: -0.9 };
  const ea = STEM_EL[a], eb = STEM_EL[b];
  if (ea === eb) return { t: '동', s: 0.4 };
  if ((ea + 1) % 5 === eb || (eb + 1) % 5 === ea) return { t: '생', s: 0.8 };
  return { t: '극', s: -0.6 };
}
function branchRel(a, b) {
  if (a === b) return { t: SELF_HYEONG.indexOf(a) >= 0 ? '형' : '동', s: SELF_HYEONG.indexOf(a) >= 0 ? -0.5 : 0.1 };
  if (hasPair(YUKHAP, a, b)) return { t: '육합', s: 1 };
  if (hasPair(CHUNG, a, b)) return { t: '충', s: -1 };
  if (hasPair(HYEONG_SETS, a, b)) return { t: '형', s: -0.7 };
  if (hasPair(HAE, a, b)) return { t: '해', s: -0.45 };
  if (hasPair(PA, a, b)) return { t: '파', s: -0.35 };
  for (let i = 0; i < 4; i++) if (SAMHAP[i].indexOf(a) >= 0 && SAMHAP[i].indexOf(b) >= 0) return { t: '삼합', s: 0.85 };
  return { t: '무', s: 0 };
}
function termAbsList(y0, y1) {
  const out = [];
  for (let y = y0; y <= y1; y++) {
    const L = termList(y);
    if (L) L.forEach(function (t) { out.push(t.abs); });
  }
  return out.sort(function (a, b) { return a - b; });
}
function calcDaewoon(P, A, sex, y, m, d, hh) {
  const ys = P.year[0];
  const yang = STEM_YY[ys] > 0;
  const fwd = (yang && sex === 'm') || (!yang && sex === 'f');
  const has = (hh !== null && hh !== undefined && hh !== '');
  const tAbs = jdn(y, m, d) * 1440 + (has ? +hh : 12) * 60;
  const list = termAbsList(y - 2, y + 2);
  let target = null;
  if (fwd) {
    for (let i = 0; i < list.length; i++) if (list[i] > tAbs) { target = list[i]; break; }
  } else {
    for (let i = list.length - 1; i >= 0; i--) if (list[i] < tAbs) { target = list[i]; break; }
  }
  if (target === null) target = tAbs;
  const days = Math.abs(target - tAbs) / 1440;
  const startAge = Math.max(1, Math.round(days / 3));
  const base = index60(P.month[0], P.month[1]);
  const out = [];
  for (let k = 0; k < 9; k++) {
    const idx = ((base + (fwd ? k + 1 : -(k + 1))) % 60 + 60) % 60;
    const s = idx % 10, b = idx % 12;
    const fromAge = startAge + 10 * k;
    out.push({
      s: s, b: b, fromAge: fromAge, toAge: fromAge + 9,
      fromYear: y + fromAge, toYear: y + fromAge + 9,
      tg: tenGod(P.day[0], s), tgB: tenGod(P.day[0], BRANCH_MAIN[b]),
      stage: twelveStage(P.day[0], b)
    });
  }
  return { fwd: fwd, startAge: startAge, list: out };
}
function seunInteract(p, st, sb) {
  const out = [];
  const nb = [p.year[1], p.month[1], p.day[1]].concat(p.hour ? [p.hour[1]] : []);
  const ns = [p.year[0], p.month[0], p.day[0]].concat(p.hour ? [p.hour[0]] : []);
  CHUNG.forEach(function (pr) {
    if (pr[0] === sb && nb.indexOf(pr[1]) >= 0) out.push(BRANCH_A[sb] + BRANCH_A[pr[1]] + ' 충');
    if (pr[1] === sb && nb.indexOf(pr[0]) >= 0) out.push(BRANCH_A[sb] + BRANCH_A[pr[0]] + ' 충');
  });
  YUKHAP.forEach(function (pr) {
    if (pr[0] === sb && nb.indexOf(pr[1]) >= 0) out.push(BRANCH_A[sb] + BRANCH_A[pr[1]] + ' 합');
    if (pr[1] === sb && nb.indexOf(pr[0]) >= 0) out.push(BRANCH_A[sb] + BRANCH_A[pr[0]] + ' 합');
  });
  const sh = samhapIdx(sb);
  if (sh >= 0) {
    const others = SAMHAP[sh].filter(function (b) { return b !== sb; });
    const hit = others.filter(function (b) { return nb.indexOf(b) >= 0; });
    if (hit.length === 2) out.push(hit.map(function (b) { return BRANCH_A[b]; }).join('') + BRANCH_A[sb] + ' 삼합');
    else if (hit.length === 1) out.push(BRANCH_A[sb] + BRANCH_A[hit[0]] + ' 반합');
  }
  if ((st === 3 && ns.indexOf(8) >= 0) || (st === 8 && ns.indexOf(3) >= 0)) out.push('丁壬 합');
  return out;
}
