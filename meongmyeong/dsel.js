/* 멍명록 — 생년월일 년·월·일 3단 select (2026-12-11)
 *
 * iOS·인앱 웹뷰에서 <input type="date"> 피커가 중간에 닫히던 문제를 피하려고
 * 천명록(cheonmyeong)과 같은 3단 select 방식으로 바꿨다.
 *
 * - 화면에는 select 3개(.dsel[data-dsel=ID])만 보이고,
 *   값은 기존 코드가 읽던 <input type="hidden" id="ID"> 에 "YYYY-MM-DD" 로 들어간다.
 * - 바깥 코드가 hidden.value = '2021-04-12' 처럼 직접 넣어도 select 가 따라 움직인다.
 * - hidden 의 disabled 속성(생일 모름 체크)에 맞춰 select 도 함께 비활성된다.
 */
(function () {
  'use strict';

  var PROTO = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var nativeGet = function (el) { return PROTO.get.call(el); };
  var nativeSet = function (el, v) { PROTO.set.call(el, v); };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function fillOpts(sel, list, placeholder) {
    var keep = sel.value;
    sel.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    ph.textContent = placeholder;
    sel.appendChild(ph);
    list.forEach(function (item) {
      var o = document.createElement('option');
      o.value = item.v;
      o.textContent = item.t;
      sel.appendChild(o);
    });
    var has = false;
    Array.prototype.forEach.call(sel.options, function (op) { if (op.value === keep) has = true; });
    sel.value = (keep && has) ? keep : '';
    markEmpty(sel);
  }

  function markEmpty(sel) {
    if (!sel) return;
    if (sel.value) sel.classList.remove('empty'); else sel.classList.add('empty');
  }

  function daysIn(y, m) {
    if (!y || !m) return 31;
    return new Date(y, m, 0).getDate();
  }

  function init(root) {
    var id = root.getAttribute('data-dsel');
    var hidden = document.getElementById(id);
    if (!hidden) return;

    var yLo = parseInt(root.getAttribute('data-min') || '1901', 10);
    var yHi = parseInt(root.getAttribute('data-max') || '2026', 10);
    var selY = root.querySelector('[data-part="y"]');
    var selM = root.querySelector('[data-part="m"]');
    var selD = root.querySelector('[data-part="d"]');
    if (!selY || !selM || !selD) return;

    var years = [], months = [];
    for (var y = yHi; y >= yLo; y--) years.push({ v: y, t: y + '년' });
    for (var m = 1; m <= 12; m++) months.push({ v: m, t: m + '월' });

    function buildDays() {
      var yy = +selY.value, mm = +selM.value, list = [];
      var n = daysIn(yy, mm);
      for (var d = 1; d <= n; d++) list.push({ v: d, t: d + '일' });
      fillOpts(selD, list, '일');
    }

    fillOpts(selY, years, '년');
    fillOpts(selM, months, '월');
    buildDays();

    function syncFromSelects(notify) {
      var yy = +selY.value, mm = +selM.value, dd = +selD.value;
      var v = (yy && mm && dd) ? yy + '-' + pad2(mm) + '-' + pad2(dd) : '';
      nativeSet(hidden, v);
      markEmpty(selY); markEmpty(selM); markEmpty(selD);
      if (notify) {
        hidden.dispatchEvent(new Event('input', { bubbles: true }));
        hidden.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function setFromValue(v) {
      var mt = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v || '');
      nativeSet(hidden, v || '');
      if (!mt) {
        selY.value = ''; selM.value = ''; buildDays(); selD.value = '';
        markEmpty(selY); markEmpty(selM); markEmpty(selD);
        return;
      }
      var yy = +mt[1], mm = +mt[2], dd = +mt[3];
      var ok = function (s, val) {
        var has = false;
        Array.prototype.forEach.call(s.options, function (op) { if (+op.value === val) has = true; });
        if (has) s.value = String(val);
      };
      ok(selY, yy);
      ok(selM, mm);
      buildDays();
      ok(selD, dd);
      markEmpty(selY); markEmpty(selM); markEmpty(selD);
    }

    // 바깥 코드가 hidden.value 로 직접 넣는 경우(예시 채우기)도 select 에 반영한다.
    Object.defineProperty(hidden, 'value', {
      configurable: true,
      get: function () { return nativeGet(hidden); },
      set: function (v) { setFromValue(v); }
    });

    [selY, selM].forEach(function (s) {
      s.addEventListener('change', function () {
        markEmpty(s);
        buildDays();
        selD.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
    selD.addEventListener('change', function () { markEmpty(selD); syncFromSelects(true); });
    selY.addEventListener('change', function () { syncFromSelects(true); });
    selM.addEventListener('change', function () { syncFromSelects(true); });

    // "생일을 몰라요" 체크 등으로 hidden 이 disabled 되면 select 도 잠근다.
    function applyDisabled() {
      var off = hidden.disabled;
      [selY, selM, selD].forEach(function (s) { s.disabled = off; });
      root.classList.toggle('is-off', off);
    }
    applyDisabled();
    new MutationObserver(applyDisabled).observe(hidden, { attributes: true, attributeFilter: ['disabled'] });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('.dsel[data-dsel]'), init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
