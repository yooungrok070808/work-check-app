/* 추가 기능: 공지 / 예상 급여 / 교대 요청 / 홈 화면 설치 안내
   서버(Apps Script)가 아직 업데이트되지 않았으면 조용히 숨겨집니다(설치 안내만 표시). */
(function () {
  var W = window.WC; if (!W) return;
  var S = W.S, esc = W.esc;
  var X = { ok: false, d: null, sheet: null, busy: false, sig: '' };
  var DOWS = '일월화수목금토';

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.xb{margin:8px 16px 0;border-radius:16px;padding:11px 13px;font-size:13.5px;line-height:1.45}' +
      '.xb.nt{background:var(--pri-l);border:1px solid #F0D468}.xb.ins{background:#fff;border:1px solid var(--bd)}' +
      '.xb .t{font-weight:800;display:flex;justify-content:space-between;gap:8px;align-items:center}' +
      '.xb .x{border:0;background:none;font-size:18px;color:var(--mu);padding:0 2px;cursor:pointer}' +
      '.xsum{background:var(--ink);color:var(--pri);border-radius:16px;padding:14px;margin:0 0 10px}' +
      '.xsum .n{font-size:26px;font-weight:900}.xsum .s{font-size:12px;opacity:.85}' +
      '.xrow{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:14px}' +
      '.xc{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:12px 14px;margin:0 0 10px}' +
      '.xc input[type=text],.xc input[type=number],.xc input[type=date],.xc input[type=time],.xc textarea,.sheet.xs input[type=text],.sheet.xs input[type=date],.sheet.xs input[type=time]{width:100%;box-sizing:border-box;border:1.5px solid var(--bd);border-radius:10px;padding:9px 10px;font:inherit;background:#fff}' +
      '.xc textarea{min-height:60px;resize:vertical}' +
      '.xg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}' +
      '.xl{font-size:12px;color:var(--mu);margin:8px 0 3px}' +
      '.xd{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}' +
      '.xd label{border:1.5px solid var(--bd);border-radius:10px;padding:6px 10px;font-weight:700;font-size:13px;cursor:pointer}' +
      '.xd input{display:none}.xd input:checked+span{color:#000}.xd label:has(input:checked){background:var(--pri);border-color:var(--pri)}' +
      '.xchk{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-top:8px;font-size:13.5px}.xchk input{width:20px!important;height:20px;flex:0 0 20px;margin:0;padding:0}' +
      '.xs{max-height:88%;overflow:auto}' +
      '.xst{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:800;background:var(--pri-l);color:#7A5A00}' +
      '.xst.ok{background:var(--ok-l);color:#136B3E}.xst.no{background:var(--er-l);color:#b42318}.xst.gr{background:#F3EEDF;color:var(--mu)}' +
      '.xbtn{border:0;border-radius:12px;padding:10px 14px;font-weight:800;background:var(--pri);color:var(--ink);cursor:pointer;font:inherit;font-weight:800}' +
      '.xbtn.gh{background:#F3EEDF}.xbtn.er{background:var(--er-l);color:#b42318}.xbtn[disabled]{opacity:.55}' +
      '.xbtns{display:flex;gap:8px;margin-top:8px}.xbtns>*{flex:1}.xp .xb{margin:0 0 10px}.xp{padding-top:4px}.xsum .n{font-size:32px}.nav button{flex:1 1 0;min-width:0;padding-left:0;padding-right:0}.xw{padding-bottom:20px}.punch{flex-shrink:0}@media (max-height:720px){.xb.ins{display:none}.xb{padding:8px 12px}}';
    document.head.appendChild(s);
  }

  function won(n) { return Math.round(n || 0).toLocaleString('ko-KR') + '원'; }
  function hh(n) { return (Math.round((n || 0) * 10) / 10) + '시간'; }
  function dl(d) { var o = new Date(d + 'T00:00:00+09:00'); return Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8, 10)) + '일 (' + DOWS[o.getDay()] + ')'; }
  function isAdmin() { return S.user && S.user.role === 'admin'; }
  function busy() { return !!(X.sheet || X.busy); }

  /* ---------- 서버 읽기 ---------- */
  function load() {
    if (!S.user) return;
    W.api('extras', { month: S.month }).then(function (r) {
      if (r && r.ok) {
        var sg = JSON.stringify(r);
        var was = X.ok; X.ok = true; X.d = r;
        if (sg !== X.sig || !was) {
          X.sig = sg;
          var ae = document.activeElement;
          if (!X.sheet && !(ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))) W.render();
        }
      } else { X.ok = false; }
    }).catch(function () { X.ok = false; });
  }
  function act(action, payload, okMsg) {
    if (X.busy) return Promise.resolve();
    X.busy = true;
    return W.api(action, payload).then(function (r) {
      X.busy = false;
      if (!r || !r.ok) { W.toast((r && r.error) || '처리하지 못했습니다.'); return r; }
      if (okMsg) W.toast(okMsg);
      X.sheet = null; X.sig = '';
      return W.api('extras', { month: S.month }).then(function (e) { if (e && e.ok) { X.d = e; X.sig = JSON.stringify(e); } W.render(); return r; });
    }).catch(function () { X.busy = false; W.toast('연결에 실패했습니다. 잠시 뒤 다시 시도해 주세요.'); });
  }

  /* ---------- 탭 ---------- */
  function tabs(items) {
    if (!X.ok) return items;
    var out = items.slice(), t = ['swap', '교대', '🔄'];
    out.splice(out.length - 1, 0, t);
    out.splice(out.length - 1, 0, ['pay', '급여', '💰']);
    if (!isAdmin()) out.splice(out.length - 1, 0, ['sug', '건의', '💬']);
    return out;
  }

  /* ---------- 조각 ---------- */
  function noticeHtml() {
    var n = X.d && X.d.notices || [];
    return n.map(function (x) {
      return '<div class="xb nt"><div class="t"><span>📢 ' + esc(x.title) + '</span></div>' +
        (x.body ? '<div style="margin-top:3px;white-space:pre-wrap">' + esc(x.body) + '</div>' : '') +
        (x.to ? '<div class="mu sm" style="margin-top:3px;font-size:11.5px">' + dl(x.to) + '까지</div>' : '') + '</div>';
    }).join('');
  }
  function installHtml() {
    try {
      if (localStorage.getItem('wcx_inst')) return '';
      if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return '';
      if (navigator.standalone) return '';
    } catch (e) { return ''; }
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), how;
    if (ios) how = 'Safari 하단의 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>를 눌러 주세요.';
    else if (window.__wcxPrompt) how = '아래 버튼을 누르면 바로 설치돼요.<div class="xbtns"><button class="xbtn" data-x="install">앱 설치</button></div>';
    else how = '브라우저 우측 상단 <b>⋮ 메뉴</b> → <b>홈 화면에 추가</b>(또는 앱 설치)를 눌러 주세요.';
    return '<div class="xb ins"><div class="t"><span>📲 홈 화면에 추가하기</span><button class="x" data-x="instx" aria-label="닫기">×</button></div><div style="margin-top:3px">앱처럼 바로 열 수 있어요. ' + how + '</div></div>';
  }
  function payHtml() {
    var p = X.d && X.d.pay;
    if (!p) return '<div class="xc"><div class="b">💰 예상 급여</div><div class="mu sm" style="margin-top:3px">아직 시급이 설정되지 않았어요. 사장님이 시급을 입력하면 여기에 이번 달 예상 급여가 나와요.</div></div>';
    var mo = Number(S.month.slice(5, 7));
    return '<div class="xsum"><div class="s">' + (S.month === W.today().slice(0, 7) ? '이번 달' : mo + '월') + ' 예상 급여</div><div class="n">' + won(p.total) + '</div><div class="s">' + Number(W.today().slice(5, 7)) + '/' + Number(W.today().slice(8, 10)) + ' 기준 · 실제 지급액과 다를 수 있어요</div></div>' +
      '<div class="xc"><div class="xrow"><span>평일 ' + hh(p.wdH) + ' × ' + won(p.wd) + '</span><b>' + won(p.wdPay) + '</b></div>' +
      '<div class="xrow"><span>주말 ' + hh(p.weH) + ' × ' + won(p.we) + '</span><b>' + won(p.wePay) + '</b></div>' +
      (p.juhuWeeks ? '<div class="xrow"><span>주휴수당 (' + p.juhuWeeks + '주)</span><b>' + won(p.juhuPay) + '</b></div>' : '') + '</div>';
  }

  /* ---------- 관리자 설정: 공지 + 시급 ---------- */
  function adminSetHtml() {
    var d = X.d, h = '';
    var list = d.noticeList || [];
    h += '<div class="xc"><div class="b" style="font-size:16px">📢 공지</div><div class="mu sm">올리면 직원 첫 화면에 보여요.</div>' +
      list.map(function (n) {
        return '<div style="border-top:1px solid var(--bd);margin-top:8px;padding-top:8px"><div class="b">' + esc(n.title) + '</div>' +
          (n.body ? '<div class="mu sm" style="white-space:pre-wrap">' + esc(n.body) + '</div>' : '') +
          '<div class="mu sm" style="font-size:11.5px">' + (n.to ? dl(n.to) + '까지' : '기간 제한 없음') + (n.active ? '' : ' · 노출 전/종료') + '</div>' +
          '<button class="xbtn er" style="margin-top:6px" data-x="nhide" data-id="' + n.id + '">내리기</button></div>';
      }).join('') +
      '<div style="border-top:1px solid var(--bd);margin-top:10px;padding-top:6px"><div class="xl">제목</div><input type="text" id="xn-t" maxlength="60">' +
      '<div class="xl">내용(선택)</div><textarea id="xn-b" maxlength="500"></textarea>' +
      '<div class="xl">표시 종료일(비우면 계속)</div><input type="date" id="xn-u">' +
      '<div class="xbtns"><button class="xbtn" data-x="nsave">공지 올리기</button></div></div></div>';
    h += '<div class="xc"><div class="b" style="font-size:16px">💰 직원별 시급 · 예상 급여</div><div class="mu sm">직원에게는 본인 것만 보여요. 주휴수당은 평일 시급 기준, 주 15시간 이상 근무한 지난 주만 계산해요.</div></div>';
    (d.rates || []).forEach(function (r, i) {
      var dys = r.days || '';
      h += '<div class="xc" data-rate="' + esc(r.name) + '"><div style="display:flex;justify-content:space-between;align-items:center"><span class="b">' + esc(r.name) + '</span>' +
        (r.pay ? '<span class="xst ok">' + Number(S.month.slice(5, 7)) + '월 ' + won(r.pay.total) + '</span>' : '<span class="xst gr">시급 미입력</span>') + '</div>' +
        '<div class="xg"><div><div class="xl">평일 시급</div><input type="number" inputmode="numeric" class="r-wd" value="' + (r.wd || '') + '"></div>' +
        '<div><div class="xl">주말 시급</div><input type="number" inputmode="numeric" class="r-we" value="' + (r.we || '') + '"></div></div>' +
        '<div class="xl">주말로 칠 요일</div><div class="xd">' + DOWS.split('').map(function (c) {
          return '<label><input type="checkbox" class="r-d" value="' + c + '"' + (dys.indexOf(c) >= 0 ? ' checked' : '') + '><span>' + c + '</span></label>';
        }).join('') + '</div>' +
        '<label class="xchk"><input type="checkbox" class="r-h"' + (r.hol ? ' checked' : '') + '> 공휴일도 주말 시급 적용</label>' +
        '<label class="xchk"><input type="checkbox" class="r-j"' + (r.juhu ? ' checked' : '') + '> 주휴수당 포함</label>' +
        (r.pay ? '<div class="mu sm" style="margin-top:8px">평일 ' + hh(r.pay.wdH) + ' · 주말 ' + hh(r.pay.weH) + ' · 주휴 ' + won(r.pay.juhuPay) + '</div>' : '') +
        '<div class="xbtns"><button class="xbtn" data-x="rsave">저장</button></div></div>';
    });
    if (!(d.rates || []).length) h += '<div class="mu sm">등록된 직원이 없어요.</div>';
    var sg = d.suggestions || [];
    h += '<div class="xc"><div class="b" style="font-size:16px">💬 건의사항</div><div class="mu sm">직원이 보낸 건의가 최근 순으로 쌓여요. 매일 저녁 알림으로도 알려드려요.</div>' +
      (sg.length ? sg.map(function (s) { return '<div style="border-top:1px solid var(--bd);margin-top:8px;padding-top:8px"><div class="mu sm" style="font-size:11.5px">' + esc(s.who) + ' · ' + esc(s.at.slice(0, 16)) + '</div><div style="white-space:pre-wrap">' + esc(s.body) + '</div></div>'; }).join('') : '<div class="mu sm" style="margin-top:8px">아직 건의가 없어요.</div>') + '</div>';
    return h;
  }

  /* ---------- 교대 화면 ---------- */
  function stChip(s) {
    var c = s === '승인' ? 'ok' : (s === '반려' ? 'no' : (s === '취소' ? 'gr' : ''));
    return '<span class="xst ' + c + '">' + esc(s) + '</span>';
  }
  function swapCard(s) {
    var me = S.user.name, ad = isAdmin(), b = '';
    var who = esc(s.who) + (s.sub ? ' → ' + esc(s.sub) + ' 수락' : '');
    if (s.status === '대타 모집중' && s.who !== me && !ad) b = '<div class="xbtns"><button class="xbtn" data-x="sacc" data-id="' + s.id + '">내가 대신할게요</button></div>';
    if ((s.status === '대타 모집중' || s.status === '승인 대기') && s.who === me) b = '<div class="xbtns"><button class="xbtn gh" data-x="scan" data-id="' + s.id + '">요청 취소</button></div>';
    if (s.status === '대타 모집중' && ad) b = '<div class="xbtns"><button class="xbtn er" data-x="sno" data-id="' + s.id + '">요청 반려</button></div>';
    if (s.status === '승인 대기' && ad) b = '<div class="xbtns"><button class="xbtn" data-x="sok" data-id="' + s.id + '">승인</button><button class="xbtn er" data-x="sno" data-id="' + s.id + '">반려</button></div>';
    var note = s.status === '승인 대기' ? '<span class="mu sm">사장님 확인 중</span>' : (s.by ? '<span class="mu sm">' + esc(s.by) + ' 처리</span>' : '');
    return '<div class="xc"><div class="b">' + dl(s.date) + ' ' + esc(s.time) + '</div><div class="mu sm" style="margin:2px 0 6px">' + who + (s.reason ? ' · ' + esc(s.reason) : '') + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' + stChip(s.status) + note + '</div>' + b + '</div>';
  }
  function viewSwap() {
    var list = (X.d && X.d.swaps) || [], ad = isAdmin();
    var wait = list.filter(function (s) { return s.status === '승인 대기'; });
    var h = '<div class="head"><h1>교대 요청</h1></div><div class="fill pad">';
    if (!ad) h += '<button class="xbtn" style="width:100%;margin-bottom:10px;padding:13px" data-x="snew">+ 근무 교대 요청하기</button>';
    else h += '<div class="mu sm" style="margin-bottom:8px">직원이 대타를 구해 수락이 되면 "승인 대기"로 올라와요. 승인하면 대타 직원의 근무시간으로 기록(수동)이 자동 추가돼요. 대타가 따로 출근 체크를 하면 중복되니 안내해 주세요.</div>' +
      (wait.length ? '<div class="b" style="margin-bottom:6px">승인 대기 ' + wait.length + '건</div>' : '');
    h += list.length ? list.map(swapCard).join('') : '<div class="mu" style="text-align:center;padding:30px 0">교대 요청이 없어요.</div>';
    return h + '</div>';
  }
  function viewSug() {
    return '<div class="head"><h1>건의사항</h1></div><div class="fill pad"><div class="xc"><div class="b" style="font-size:16px">앱이나 근무에 대한 건의</div><div class="mu sm" style="margin:4px 0 8px">건의 사항은 관리자에게 전달됩니다.</div><textarea id="xg-b" maxlength="500" style="min-height:130px" placeholder="내용을 입력해 주세요 (500자까지)"></textarea><div class="xbtns"><button class="xbtn" data-x="sugsend">건의 보내기</button></div></div></div>';
  }
  function viewPay() {
    if (!isAdmin()) {
      var mo0 = Number(S.month.slice(5, 7));
      return '<div class="head"><h1>내 급여</h1><div class="mn"><button data-act="month" data-d="-1">‹</button><span>' + mo0 + '월</span><button data-act="month" data-d="1" ' + (S.month >= W.today().slice(0, 7) ? 'disabled' : '') + '>›</button></div></div><div class="fill pad">' +
        (X.showPay ? payHtml() : '<div class="xc" style="text-align:center;padding:24px 14px"><div class="b" style="font-size:16px">' + mo0 + '월 예상 급여</div><div class="mu sm" style="margin:6px 0 14px">버튼을 누르면 내 예상 급여를 보여줘요.<br>세금·4대보험 반영 전 금액이에요.</div><button class="xbtn" style="width:100%;padding:13px" data-x="payshow">내 예상 급여 보기</button></div>') + '</div>';
    }
    var rows = (X.d && X.d.rates) || [], tot = 0, wdh = 0, weh = 0, unset = [];
    var cur = W.today().slice(0, 7), mo = Number(S.month.slice(5, 7));
    var list = rows.filter(function (r) { return r.pay; }).sort(function (a, b) { return b.pay.total - a.pay.total; });
    rows.forEach(function (r) { if (!r.pay) unset.push(r.name); });
    list.forEach(function (r) { tot += r.pay.total; wdh += r.pay.wdH; weh += r.pay.weH; });
    var h = '<div class="head"><h1>급여</h1><div class="mn"><button data-act="month" data-d="-1">‹</button><span>' + mo + '월</span><button data-act="month" data-d="1" ' + (S.month >= cur ? 'disabled' : '') + '>›</button></div></div><div class="fill pad">' +
      '<div class="xsum"><div class="s">' + mo + '월 직원 예상 급여 합계</div><div class="n">' + won(tot) + '</div><div class="s">직원 ' + list.length + '명 · 평일 ' + hh(wdh) + ' · 주말 ' + hh(weh) + '</div></div>';
    h += list.map(function (r) {
      var p = r.pay;
      return '<div class="xc"><div style="display:flex;justify-content:space-between;align-items:center"><span class="b">' + esc(r.name) + '</span><span class="b">' + won(p.total) + '</span></div>' +
        '<div class="xrow mu sm"><span>평일 ' + hh(p.wdH) + ' × ' + won(p.wd) + '</span><span>' + won(p.wdPay) + '</span></div>' +
        '<div class="xrow mu sm"><span>주말 ' + hh(p.weH) + ' × ' + won(p.we) + '</span><span>' + won(p.wePay) + '</span></div>' +
        (p.juhuWeeks ? '<div class="xrow mu sm"><span>주휴수당 (' + p.juhuWeeks + '주)</span><span>' + won(p.juhuPay) + '</span></div>' : '') + '</div>';
    }).join('');
    if (unset.length) h += '<div class="xc"><div class="b">시급 미설정</div><div class="mu sm" style="margin-top:3px">' + unset.map(esc).join(', ') + ' · 설정 탭에서 시급을 입력해 주세요.</div></div>';
    if (!rows.length) h += '<div class="mu" style="text-align:center;padding:30px 0">등록된 직원이 없어요.</div>';
    return h + '<div class="mu sm" style="padding:2px 2px 12px">세금·4대보험 반영 전 금액이고, 퇴근까지 끝난 기록만 계산해요.</div></div>';
  }
  function sheetHtml() {
    if (X.sheet !== 'swap') return '';
    var t = W.today();
    return '<div class="bg" data-x="sclose"></div><div class="sheet xs"><div class="grab"></div><h2>근무 교대 요청</h2>' +
      '<div class="xl">바꾸고 싶은 날짜</div><input type="date" id="xs-d" min="' + t + '" value="' + t + '">' +
      '<div class="xg"><div><div class="xl">시작</div><input type="time" id="xs-s" value="10:00"></div><div><div class="xl">종료</div><input type="time" id="xs-e" value="18:00"></div></div>' +
      '<div class="xl">사유(선택)</div><input type="text" id="xs-r" maxlength="100" placeholder="예: 가족 행사">' +
      '<div class="xbtns" style="margin-top:14px"><button class="xbtn gh" data-x="sclose">취소</button><button class="xbtn" data-x="ssend">요청 올리기</button></div></div>';
  }

  /* ---------- 렌더 후 끼워넣기 ---------- */
  function after() {
    if (!S.user) return;
    var app = document.getElementById('app'); if (!app) return;
    var ad = isAdmin(), tab = S.tab, html, anchor, mode;
    var inst = (tab === 'home' || (ad && tab === 'dash')) ? installHtml() : '';
    if (X.ok && X.d) {
      if (tab === 'home' || (ad && tab === 'dash')) {
        html = noticeHtml() + inst;
        anchor = app.querySelector('.hbar') || app.querySelector('.head'); mode = 'after';
      } else if (!ad && tab === 'records') {
        html = noticeHtml() + '<button class="xbtn gh" style="width:100%;margin:0 0 10px;padding:13px" data-x="snew">근무 교대 요청하기</button>'; var f = app.querySelector('.fill'); if (f) { var w = document.createElement('div'); w.className = 'pad xp'; w.innerHTML = html; f.insertBefore(w, f.firstChild); }
        html = null;
      } else if (ad && tab === 'set') {
        var f2 = app.querySelector('.fill'); if (f2) { var w2 = document.createElement('div'); w2.innerHTML = adminSetHtml(); f2.appendChild(w2); }
      }
    } else if (inst) { html = inst; anchor = app.querySelector('.hbar') || app.querySelector('.head'); mode = 'after'; }
    if (html && anchor) { var h = document.createElement('div'); h.className = 'xw'; h.innerHTML = html; anchor.parentNode.insertBefore(h, anchor.nextSibling); }
    if (X.sheet) { var sh = document.createElement('div'); sh.innerHTML = sheetHtml(); while (sh.firstChild) app.appendChild(sh.firstChild); }
  }

  /* ---------- 이벤트 ---------- */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__wcxPrompt = e; });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-x]'); if (!el) return;
    var a = el.getAttribute('data-x'), id = el.getAttribute('data-id'), v = function (i) { var n = document.getElementById(i); return n ? n.value.trim() : ''; };
    if (a === 'instx') { try { localStorage.setItem('wcx_inst', '1'); } catch (e) {} return W.render(); }
    if (a === 'install') { var p = window.__wcxPrompt; if (p) { p.prompt(); window.__wcxPrompt = null; try { localStorage.setItem('wcx_inst', '1'); } catch (e) {} } return; }
    if (a === 'payshow') { X.showPay = true; return W.render(); }
    if (a === 'sugsend') { if (!v('xg-b')) return W.toast('건의 내용을 입력해 주세요.'); return act('suggestNew', { body: v('xg-b') }, '건의를 보냈어요. 고마워요!'); }
    if (a === 'snew') { X.sheet = 'swap'; return W.render(); }
    if (a === 'sclose') { X.sheet = null; return W.render(); }
    if (a === 'ssend') {
      var s = v('xs-s'), e2 = v('xs-e');
      if (!v('xs-d') || !s || !e2) return W.toast('날짜와 시간을 입력해 주세요.');
      return act('swapNew', { date: v('xs-d'), time: s + '~' + e2, reason: v('xs-r') }, '요청을 올렸어요.');
    }
    if (a === 'sacc') { if (confirm('이 근무를 대신 하시겠어요?')) act('swapAccept', { id: Number(id) }, '수락했어요. 사장님 승인을 기다려요.'); return; }
    if (a === 'scan') { if (confirm('요청을 취소할까요?')) act('swapCancel', { id: Number(id) }, '취소했어요.'); return; }
    if (a === 'sok') { if (confirm('이 교대를 승인할까요?')) act('swapDecide', { id: Number(id), approve: true }, '승인했어요.'); return; }
    if (a === 'sno') { if (confirm('이 교대를 반려할까요?')) act('swapDecide', { id: Number(id), approve: false }, '반려했어요.'); return; }
    if (a === 'nsave') { if (!v('xn-t')) return W.toast('제목을 입력해 주세요.'); return act('noticeSave', { title: v('xn-t'), body: v('xn-b'), until: v('xn-u') }, '공지를 올렸어요.'); }
    if (a === 'nhide') { if (confirm('공지를 내릴까요?')) act('noticeHide', { id: Number(id) }, '내렸어요.'); return; }
    if (a === 'rsave') {
      var c = el.closest('[data-rate]'), q = function (s) { return c.querySelector(s); };
      var days = [].slice.call(c.querySelectorAll('.r-d:checked')).map(function (n) { return n.value; }).join('');
      return act('saveRate', { target: c.getAttribute('data-rate'), wd: Number(q('.r-wd').value) || 0, we: Number(q('.r-we').value) || 0, days: days, hol: q('.r-h').checked, juhu: q('.r-j').checked }, '저장했어요.');
    }
  });

  css();
  window.WCX = { load: load, after: after, tabs: tabs, viewSwap: viewSwap, viewPay: viewPay, viewSug: viewSug, busy: busy, ok: function () { return X.ok; } };
  if (S.user) load();
})();
/* 추가 기능: 공지 / 예상 급여 / 교대 요청 / 홈 화면 설치 안내
   서버(Apps Script)가 아직 업데이트되지 않았으면 조용히 숨겨집니다(설치 안내만 표시). */
(function () {
  var W = window.WC; if (!W) return;
  var S = W.S, esc = W.esc;
  var X = { ok: false, d: null, sheet: null, busy: false, sig: '' };
  var DOWS = '일월화수목금토';

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.xb{margin:8px 16px 0;border-radius:16px;padding:11px 13px;font-size:13.5px;line-height:1.45}' +
      '.xb.nt{background:var(--pri-l);border:1px solid #F0D468}.xb.ins{background:#fff;border:1px solid var(--bd)}' +
      '.xb .t{font-weight:800;display:flex;justify-content:space-between;gap:8px;align-items:center}' +
      '.xb .x{border:0;background:none;font-size:18px;color:var(--mu);padding:0 2px;cursor:pointer}' +
      '.xsum{background:var(--ink);color:var(--pri);border-radius:16px;padding:14px;margin:0 0 10px}' +
      '.xsum .n{font-size:26px;font-weight:900}.xsum .s{font-size:12px;opacity:.85}' +
      '.xrow{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:14px}' +
      '.xc{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:12px 14px;margin:0 0 10px}' +
      '.xc input[type=text],.xc input[type=number],.xc input[type=date],.xc input[type=time],.xc textarea,.sheet.xs input[type=text],.sheet.xs input[type=date],.sheet.xs input[type=time]{width:100%;box-sizing:border-box;border:1.5px solid var(--bd);border-radius:10px;padding:9px 10px;font:inherit;background:#fff}' +
      '.xc textarea{min-height:60px;resize:vertical}' +
      '.xg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}' +
      '.xl{font-size:12px;color:var(--mu);margin:8px 0 3px}' +
      '.xd{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}' +
      '.xd label{border:1.5px solid var(--bd);border-radius:10px;padding:6px 10px;font-weight:700;font-size:13px;cursor:pointer}' +
      '.xd input{display:none}.xd input:checked+span{color:#000}.xd label:has(input:checked){background:var(--pri);border-color:var(--pri)}' +
      '.xchk{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-top:8px;font-size:13.5px}.xchk input{width:20px!important;height:20px;flex:0 0 20px;margin:0;padding:0}' +
      '.xs{max-height:88%;overflow:auto}' +
      '.xst{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:800;background:var(--pri-l);color:#7A5A00}' +
      '.xst.ok{background:var(--ok-l);color:#136B3E}.xst.no{background:var(--er-l);color:#b42318}.xst.gr{background:#F3EEDF;color:var(--mu)}' +
      '.xbtn{border:0;border-radius:12px;padding:10px 14px;font-weight:800;background:var(--pri);color:var(--ink);cursor:pointer;font:inherit;font-weight:800}' +
      '.xbtn.gh{background:#F3EEDF}.xbtn.er{background:var(--er-l);color:#b42318}.xbtn[disabled]{opacity:.55}' +
      '.xbtns{display:flex;gap:8px;margin-top:8px}.xbtns>*{flex:1}.xp .xb{margin:0 0 10px}.xp{padding-top:4px}.xsum .n{font-size:32px}.nav button{flex:1 1 0;min-width:0;padding-left:0;padding-right:0}.xw{padding-bottom:20px}.punch{flex-shrink:0}@media (max-height:720px){.xb.ins{display:none}.xb{padding:8px 12px}}';
    document.head.appendChild(s);
  }

  function won(n) { return Math.round(n || 0).toLocaleString('ko-KR') + '원'; }
  function hh(n) { return (Math.round((n || 0) * 10) / 10) + '시간'; }
  function dl(d) { var o = new Date(d + 'T00:00:00+09:00'); return Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8, 10)) + '일 (' + DOWS[o.getDay()] + ')'; }
  function isAdmin() { return S.user && S.user.role === 'admin'; }
  function busy() { return !!(X.sheet || X.busy); }

  /* ---------- 서버 읽기 ---------- */
  function load() {
    if (!S.user) return;
    W.api('extras', { month: S.month }).then(function (r) {
      if (r && r.ok) {
        var sg = JSON.stringify(r);
        var was = X.ok; X.ok = true; X.d = r;
        if (sg !== X.sig || !was) {
          X.sig = sg;
          var ae = document.activeElement;
          if (!X.sheet && !(ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))) W.render();
        }
      } else { X.ok = false; }
    }).catch(function () { X.ok = false; });
  }
  function act(action, payload, okMsg) {
    if (X.busy) return Promise.resolve();
    X.busy = true;
    return W.api(action, payload).then(function (r) {
      X.busy = false;
      if (!r || !r.ok) { W.toast((r && r.error) || '처리하지 못했습니다.'); return r; }
      if (okMsg) W.toast(okMsg);
      X.sheet = null; X.sig = '';
      return W.api('extras', { month: S.month }).then(function (e) { if (e && e.ok) { X.d = e; X.sig = JSON.stringify(e); } W.render(); return r; });
    }).catch(function () { X.busy = false; W.toast('연결에 실패했습니다. 잠시 뒤 다시 시도해 주세요.'); });
  }

  /* ---------- 탭 ---------- */
  function tabs(items) {
    if (!X.ok) return items;
    var out = items.slice(), t = ['swap', '교대', '🔄'];
    out.splice(out.length - 1, 0, t);
    out.splice(out.length - 1, 0, ['pay', '급여', '💰']);
    if (!isAdmin()) out.splice(out.length - 1, 0, ['sug', '건의', '💬']);
    return out;
  }

  /* ---------- 조각 ---------- */
  function noticeHtml() {
    var n = X.d && X.d.notices || [];
    return n.map(function (x) {
      return '<div class="xb nt"><div class="t"><span>📢 ' + esc(x.title) + '</span></div>' +
        (x.body ? '<div style="margin-top:3px;white-space:pre-wrap">' + esc(x.body) + '</div>' : '') +
        (x.to ? '<div class="mu sm" style="margin-top:3px;font-size:11.5px">' + dl(x.to) + '까지</div>' : '') + '</div>';
    }).join('');
  }
  function installHtml() {
    try {
      if (localStorage.getItem('wcx_inst')) return '';
      if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return '';
      if (navigator.standalone) return '';
    } catch (e) { return ''; }
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), how;
    if (ios) how = 'Safari 하단의 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>를 눌러 주세요.';
    else if (window.__wcxPrompt) how = '아래 버튼을 누르면 바로 설치돼요.<div class="xbtns"><button class="xbtn" data-x="install">앱 설치</button></div>';
    else how = '브라우저 우측 상단 <b>⋮ 메뉴</b> → <b>홈 화면에 추가</b>(또는 앱 설치)를 눌러 주세요.';
    return '<div class="xb ins"><div class="t"><span>📲 홈 화면에 추가하기</span><button class="x" data-x="instx" aria-label="닫기">×</button></div><div style="margin-top:3px">앱처럼 바로 열 수 있어요. ' + how + '</div></div>';
  }
  function payHtml() {
    var p = X.d && X.d.pay;
    if (!p) return '<div class="xc"><div class="b">💰 예상 급여</div><div class="mu sm" style="margin-top:3px">아직 시급이 설정되지 않았어요. 사장님이 시급을 입력하면 여기에 이번 달 예상 급여가 나와요.</div></div>';
    var mo = Number(S.month.slice(5, 7));
    return '<div class="xsum"><div class="s">' + (S.month === W.today().slice(0, 7) ? '이번 달' : mo + '월') + ' 예상 급여</div><div class="n">' + won(p.total) + '</div><div class="s">' + Number(W.today().slice(5, 7)) + '/' + Number(W.today().slice(8, 10)) + ' 기준 · 실제 지급액과 다를 수 있어요</div></div>' +
      '<div class="xc"><div class="xrow"><span>평일 ' + hh(p.wdH) + ' × ' + won(p.wd) + '</span><b>' + won(p.wdPay) + '</b></div>' +
      '<div class="xrow"><span>주말 ' + hh(p.weH) + ' × ' + won(p.we) + '</span><b>' + won(p.wePay) + '</b></div>' +
      (p.juhuWeeks ? '<div class="xrow"><span>주휴수당 (' + p.juhuWeeks + '주)</span><b>' + won(p.juhuPay) + '</b></div>' : '') + '</div>';
  }

  /* ---------- 관리자 설정: 공지 + 시급 ---------- */
  function adminSetHtml() {
    var d = X.d, h = '';
    var list = d.noticeList || [];
    h += '<div class="xc"><div class="b" style="font-size:16px">📢 공지</div><div class="mu sm">올리면 직원 첫 화면에 보여요.</div>' +
      list.map(function (n) {
        return '<div style="border-top:1px solid var(--bd);margin-top:8px;padding-top:8px"><div class="b">' + esc(n.title) + '</div>' +
          (n.body ? '<div class="mu sm" style="white-space:pre-wrap">' + esc(n.body) + '</div>' : '') +
          '<div class="mu sm" style="font-size:11.5px">' + (n.to ? dl(n.to) + '까지' : '기간 제한 없음') + (n.active ? '' : ' · 노출 전/종료') + '</div>' +
          '<button class="xbtn er" style="margin-top:6px" data-x="nhide" data-id="' + n.id + '">내리기</button></div>';
      }).join('') +
      '<div style="border-top:1px solid var(--bd);margin-top:10px;padding-top:6px"><div class="xl">제목</div><input type="text" id="xn-t" maxlength="60">' +
      '<div class="xl">내용(선택)</div><textarea id="xn-b" maxlength="500"></textarea>' +
      '<div class="xl">표시 종료일(비우면 계속)</div><input type="date" id="xn-u">' +
      '<div class="xbtns"><button class="xbtn" data-x="nsave">공지 올리기</button></div></div></div>';
    h += '<div class="xc"><div class="b" style="font-size:16px">💰 직원별 시급 · 예상 급여</div><div class="mu sm">직원에게는 본인 것만 보여요. 주휴수당은 평일 시급 기준, 주 15시간 이상 근무한 지난 주만 계산해요.</div></div>';
    (d.rates || []).forEach(function (r, i) {
      var dys = r.days || '';
      h += '<div class="xc" data-rate="' + esc(r.name) + '"><div style="display:flex;justify-content:space-between;align-items:center"><span class="b">' + esc(r.name) + '</span>' +
        (r.pay ? '<span class="xst ok">' + Number(S.month.slice(5, 7)) + '월 ' + won(r.pay.total) + '</span>' : '<span class="xst gr">시급 미입력</span>') + '</div>' +
        '<div class="xg"><div><div class="xl">평일 시급</div><input type="number" inputmode="numeric" class="r-wd" value="' + (r.wd || '') + '"></div>' +
        '<div><div class="xl">주말 시급</div><input type="number" inputmode="numeric" class="r-we" value="' + (r.we || '') + '"></div></div>' +
        '<div class="xl">주말로 칠 요일</div><div class="xd">' + DOWS.split('').map(function (c) {
          return '<label><input type="checkbox" class="r-d" value="' + c + '"' + (dys.indexOf(c) >= 0 ? ' checked' : '') + '><span>' + c + '</span></label>';
        }).join('') + '</div>' +
        '<label class="xchk"><input type="checkbox" class="r-h"' + (r.hol ? ' checked' : '') + '> 공휴일도 주말 시급 적용</label>' +
        '<label class="xchk"><input type="checkbox" class="r-j"' + (r.juhu ? ' checked' : '') + '> 주휴수당 포함</label>' +
        (r.pay ? '<div class="mu sm" style="margin-top:8px">평일 ' + hh(r.pay.wdH) + ' · 주말 ' + hh(r.pay.weH) + ' · 주휴 ' + won(r.pay.juhuPay) + '</div>' : '') +
        '<div class="xbtns"><button class="xbtn" data-x="rsave">저장</button></div></div>';
    });
    if (!(d.rates || []).length) h += '<div class="mu sm">등록된 직원이 없어요.</div>';
    var sg = d.suggestions || [];
    h += '<div class="xc"><div class="b" style="font-size:16px">💬 건의사항</div><div class="mu sm">직원이 보낸 건의가 최근 순으로 쌓여요. 매일 저녁 알림으로도 알려드려요.</div>' +
      (sg.length ? sg.map(function (s) { return '<div style="border-top:1px solid var(--bd);margin-top:8px;padding-top:8px"><div class="mu sm" style="font-size:11.5px">' + esc(s.who) + ' · ' + esc(s.at.slice(0, 16)) + '</div><div style="white-space:pre-wrap">' + esc(s.body) + '</div></div>'; }).join('') : '<div class="mu sm" style="margin-top:8px">아직 건의가 없어요.</div>') + '</div>';
    return h;
  }

  /* ---------- 교대 화면 ---------- */
  function stChip(s) {
    var c = s === '승인' ? 'ok' : (s === '반려' ? 'no' : (s === '취소' ? 'gr' : ''));
    return '<span class="xst ' + c + '">' + esc(s) + '</span>';
  }
  function swapCard(s) {
    var me = S.user.name, ad = isAdmin(), b = '';
    var who = esc(s.who) + (s.sub ? ' → ' + esc(s.sub) + ' 수락' : '');
    if (s.status === '대타 모집중' && s.who !== me && !ad) b = '<div class="xbtns"><button class="xbtn" data-x="sacc" data-id="' + s.id + '">내가 대신할게요</button></div>';
    if ((s.status === '대타 모집중' || s.status === '승인 대기') && s.who === me) b = '<div class="xbtns"><button class="xbtn gh" data-x="scan" data-id="' + s.id + '">요청 취소</button></div>';
    if (s.status === '대타 모집중' && ad) b = '<div class="xbtns"><button class="xbtn er" data-x="sno" data-id="' + s.id + '">요청 반려</button></div>';
    if (s.status === '승인 대기' && ad) b = '<div class="xbtns"><button class="xbtn" data-x="sok" data-id="' + s.id + '">승인</button><button class="xbtn er" data-x="sno" data-id="' + s.id + '">반려</button></div>';
    var note = s.status === '승인 대기' ? '<span class="mu sm">사장님 확인 중</span>' : (s.by ? '<span class="mu sm">' + esc(s.by) + ' 처리</span>' : '');
    return '<div class="xc"><div class="b">' + dl(s.date) + ' ' + esc(s.time) + '</div><div class="mu sm" style="margin:2px 0 6px">' + who + (s.reason ? ' · ' + esc(s.reason) : '') + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' + stChip(s.status) + note + '</div>' + b + '</div>';
  }
  function viewSwap() {
    var list = (X.d && X.d.swaps) || [], ad = isAdmin();
    var wait = list.filter(function (s) { return s.status === '승인 대기'; });
    var h = '<div class="head"><h1>교대 요청</h1></div><div class="fill pad">';
    if (!ad) h += '<button class="xbtn" style="width:100%;margin-bottom:10px;padding:13px" data-x="snew">+ 근무 교대 요청하기</button>';
    else h += '<div class="mu sm" style="margin-bottom:8px">직원이 대타를 구해 수락이 되면 "승인 대기"로 올라와요. 승인해도 근무표는 자동으로 바뀌지 않으니 근무표는 직접 고쳐 주세요.</div>' +
      (wait.length ? '<div class="b" style="margin-bottom:6px">승인 대기 ' + wait.length + '건</div>' : '');
    h += list.length ? list.map(swapCard).join('') : '<div class="mu" style="text-align:center;padding:30px 0">교대 요청이 없어요.</div>';
    return h + '</div>';
  }
  function viewSug() {
    return '<div class="head"><h1>건의사항</h1></div><div class="fill pad"><div class="xc"><div class="b" style="font-size:16px">앱이나 근무에 대한 건의</div><div class="mu sm" style="margin:4px 0 8px">불편한 점이나 바라는 점을 적어 보내 주세요. 사장님께 전달돼요.</div><textarea id="xg-b" maxlength="500" style="min-height:130px" placeholder="내용을 입력해 주세요 (500자까지)"></textarea><div class="xbtns"><button class="xbtn" data-x="sugsend">건의 보내기</button></div></div></div>';
  }
  function viewPay() {
    if (!isAdmin()) {
      var mo0 = Number(S.month.slice(5, 7));
      return '<div class="head"><h1>내 급여</h1><div class="mn"><button data-act="month" data-d="-1">‹</button><span>' + mo0 + '월</span><button data-act="month" data-d="1" ' + (S.month >= W.today().slice(0, 7) ? 'disabled' : '') + '>›</button></div></div><div class="fill pad">' +
        (X.showPay ? payHtml() : '<div class="xc" style="text-align:center;padding:24px 14px"><div class="b" style="font-size:16px">' + mo0 + '월 예상 급여</div><div class="mu sm" style="margin:6px 0 14px">버튼을 누르면 내 예상 급여를 보여줘요.<br>세금·4대보험 반영 전 금액이에요.</div><button class="xbtn" style="width:100%;padding:13px" data-x="payshow">내 예상 급여 보기</button></div>') + '</div>';
    }
    var rows = (X.d && X.d.rates) || [], tot = 0, wdh = 0, weh = 0, unset = [];
    var cur = W.today().slice(0, 7), mo = Number(S.month.slice(5, 7));
    var list = rows.filter(function (r) { return r.pay; }).sort(function (a, b) { return b.pay.total - a.pay.total; });
    rows.forEach(function (r) { if (!r.pay) unset.push(r.name); });
    list.forEach(function (r) { tot += r.pay.total; wdh += r.pay.wdH; weh += r.pay.weH; });
    var h = '<div class="head"><h1>급여</h1><div class="mn"><button data-act="month" data-d="-1">‹</button><span>' + mo + '월</span><button data-act="month" data-d="1" ' + (S.month >= cur ? 'disabled' : '') + '>›</button></div></div><div class="fill pad">' +
      '<div class="xsum"><div class="s">' + mo + '월 직원 예상 급여 합계</div><div class="n">' + won(tot) + '</div><div class="s">직원 ' + list.length + '명 · 평일 ' + hh(wdh) + ' · 주말 ' + hh(weh) + '</div></div>';
    h += list.map(function (r) {
      var p = r.pay;
      return '<div class="xc"><div style="display:flex;justify-content:space-between;align-items:center"><span class="b">' + esc(r.name) + '</span><span class="b">' + won(p.total) + '</span></div>' +
        '<div class="xrow mu sm"><span>평일 ' + hh(p.wdH) + ' × ' + won(p.wd) + '</span><span>' + won(p.wdPay) + '</span></div>' +
        '<div class="xrow mu sm"><span>주말 ' + hh(p.weH) + ' × ' + won(p.we) + '</span><span>' + won(p.wePay) + '</span></div>' +
        (p.juhuWeeks ? '<div class="xrow mu sm"><span>주휴수당 (' + p.juhuWeeks + '주)</span><span>' + won(p.juhuPay) + '</span></div>' : '') + '</div>';
    }).join('');
    if (unset.length) h += '<div class="xc"><div class="b">시급 미설정</div><div class="mu sm" style="margin-top:3px">' + unset.map(esc).join(', ') + ' · 설정 탭에서 시급을 입력해 주세요.</div></div>';
    if (!rows.length) h += '<div class="mu" style="text-align:center;padding:30px 0">등록된 직원이 없어요.</div>';
    return h + '<div class="mu sm" style="padding:2px 2px 12px">세금·4대보험 반영 전 금액이고, 퇴근까지 끝난 기록만 계산해요.</div></div>';
  }
  function sheetHtml() {
    if (X.sheet !== 'swap') return '';
    var t = W.today();
    return '<div class="bg" data-x="sclose"></div><div class="sheet xs"><div class="grab"></div><h2>근무 교대 요청</h2>' +
      '<div class="xl">바꾸고 싶은 날짜</div><input type="date" id="xs-d" min="' + t + '" value="' + t + '">' +
      '<div class="xg"><div><div class="xl">시작</div><input type="time" id="xs-s" value="10:00"></div><div><div class="xl">종료</div><input type="time" id="xs-e" value="18:00"></div></div>' +
      '<div class="xl">사유(선택)</div><input type="text" id="xs-r" maxlength="100" placeholder="예: 가족 행사">' +
      '<div class="xbtns" style="margin-top:14px"><button class="xbtn gh" data-x="sclose">취소</button><button class="xbtn" data-x="ssend">요청 올리기</button></div></div>';
  }

  /* ---------- 렌더 후 끼워넣기 ---------- */
  function after() {
    if (!S.user) return;
    var app = document.getElementById('app'); if (!app) return;
    var ad = isAdmin(), tab = S.tab, html, anchor, mode;
    var inst = (tab === 'home' || (ad && tab === 'dash')) ? installHtml() : '';
    if (X.ok && X.d) {
      if (tab === 'home' || (ad && tab === 'dash')) {
        html = noticeHtml() + inst;
        anchor = app.querySelector('.hbar') || app.querySelector('.head'); mode = 'after';
      } else if (!ad && tab === 'records') {
        html = noticeHtml() + '<button class="xbtn gh" style="width:100%;margin:0 0 10px;padding:13px" data-x="snew">근무 교대 요청하기</button>'; var f = app.querySelector('.fill'); if (f) { var w = document.createElement('div'); w.className = 'pad xp'; w.innerHTML = html; f.insertBefore(w, f.firstChild); }
        html = null;
      } else if (ad && tab === 'set') {
        var f2 = app.querySelector('.fill'); if (f2) { var w2 = document.createElement('div'); w2.innerHTML = adminSetHtml(); f2.appendChild(w2); }
      }
    } else if (inst) { html = inst; anchor = app.querySelector('.hbar') || app.querySelector('.head'); mode = 'after'; }
    if (html && anchor) { var h = document.createElement('div'); h.className = 'xw'; h.innerHTML = html; anchor.parentNode.insertBefore(h, anchor.nextSibling); }
    if (X.sheet) { var sh = document.createElement('div'); sh.innerHTML = sheetHtml(); while (sh.firstChild) app.appendChild(sh.firstChild); }
  }

  /* ---------- 이벤트 ---------- */
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__wcxPrompt = e; });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-x]'); if (!el) return;
    var a = el.getAttribute('data-x'), id = el.getAttribute('data-id'), v = function (i) { var n = document.getElementById(i); return n ? n.value.trim() : ''; };
    if (a === 'instx') { try { localStorage.setItem('wcx_inst', '1'); } catch (e) {} return W.render(); }
    if (a === 'install') { var p = window.__wcxPrompt; if (p) { p.prompt(); window.__wcxPrompt = null; try { localStorage.setItem('wcx_inst', '1'); } catch (e) {} } return; }
    if (a === 'payshow') { X.showPay = true; return W.render(); }
    if (a === 'sugsend') { if (!v('xg-b')) return W.toast('건의 내용을 입력해 주세요.'); return act('suggestNew', { body: v('xg-b') }, '건의를 보냈어요. 고마워요!'); }
    if (a === 'snew') { X.sheet = 'swap'; return W.render(); }
    if (a === 'sclose') { X.sheet = null; return W.render(); }
    if (a === 'ssend') {
      var s = v('xs-s'), e2 = v('xs-e');
      if (!v('xs-d') || !s || !e2) return W.toast('날짜와 시간을 입력해 주세요.');
      return act('swapNew', { date: v('xs-d'), time: s + '~' + e2, reason: v('xs-r') }, '요청을 올렸어요.');
    }
    if (a === 'sacc') { if (confirm('이 근무를 대신 하시겠어요?')) act('swapAccept', { id: Number(id) }, '수락했어요. 사장님 승인을 기다려요.'); return; }
    if (a === 'scan') { if (confirm('요청을 취소할까요?')) act('swapCancel', { id: Number(id) }, '취소했어요.'); return; }
    if (a === 'sok') { if (confirm('이 교대를 승인할까요?')) act('swapDecide', { id: Number(id), approve: true }, '승인했어요.'); return; }
    if (a === 'sno') { if (confirm('이 교대를 반려할까요?')) act('swapDecide', { id: Number(id), approve: false }, '반려했어요.'); return; }
    if (a === 'nsave') { if (!v('xn-t')) return W.toast('제목을 입력해 주세요.'); return act('noticeSave', { title: v('xn-t'), body: v('xn-b'), until: v('xn-u') }, '공지를 올렸어요.'); }
    if (a === 'nhide') { if (confirm('공지를 내릴까요?')) act('noticeHide', { id: Number(id) }, '내렸어요.'); return; }
    if (a === 'rsave') {
      var c = el.closest('[data-rate]'), q = function (s) { return c.querySelector(s); };
      var days = [].slice.call(c.querySelectorAll('.r-d:checked')).map(function (n) { return n.value; }).join('');
      return act('saveRate', { target: c.getAttribute('data-rate'), wd: Number(q('.r-wd').value) || 0, we: Number(q('.r-we').value) || 0, days: days, hol: q('.r-h').checked, juhu: q('.r-j').checked }, '저장했어요.');
    }
  });

  css();
  window.WCX = { load: load, after: after, tabs: tabs, viewSwap: viewSwap, viewPay: viewPay, viewSug: viewSug, busy: busy, ok: function () { return X.ok; } };
  if (S.user) load();
})();
