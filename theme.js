/* 기념일/계절 장식 - 화면 맨 위에 장식 띠만 얹습니다(기본 디자인은 그대로). 해당 없는 날은 아무것도 안 보임.
   미리보기: 주소 뒤에 ?theme=christmas 처럼 붙이세요 (christmas, valentine, cherry, parents, summer, leaves, halloween) */
(function () {
  var W = 120, H = 44;
  var PTS = [[20, 9], [60, 14], [100, 9]];
  function flower(x, y, c) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      s += '<ellipse cx="' + x + '" cy="' + (y - 4.5) + '" rx="3" ry="4.6" fill="' + c + '" transform="rotate(' + i * 72 + ' ' + x + ' ' + y + ')"/>';
    }
    return s + '<circle cx="' + x + '" cy="' + y + '" r="2" fill="#F5C542"/>';
  }
  var ITEMS = {
    valentine: function (x, y, i) {
      var c = ['#F2759B', '#E5486F', '#F7A8C0'][i];
      return '<path d="M' + x + ' ' + (y + 13) + 'C' + (x - 11) + ' ' + (y + 5) + ' ' + (x - 6) + ' ' + (y - 2) + ' ' + x + ' ' + (y + 3) + 'C' + (x + 6) + ' ' + (y - 2) + ' ' + (x + 11) + ' ' + (y + 5) + ' ' + x + ' ' + (y + 13) + 'Z" fill="' + c + '"/>';
    },
    cherry: function (x, y, i) { return flower(x, y + 3, ['#F9BFD0', '#F4A6BD', '#FBD3DE'][i]); },
    parents: function (x, y, i) { return flower(x, y + 3, ['#F28B9B', '#F7B0BB', '#E86A7E'][i]); },
    summer: function (x, y, i) {
      var c = ['#4FB7DD', '#FF8A65', '#FFFFFF'][i];
      return '<path d="M' + (x - 8) + ' ' + y + 'L' + (x + 8) + ' ' + y + 'L' + x + ' ' + (y + 17) + 'Z" fill="' + c + '" stroke="#4FB7DD" stroke-width="1"/>';
    },
    leaves: function (x, y, i) {
      var c = ['#E8892B', '#C9452B', '#A0522D'][i];
      return '<g transform="rotate(' + [20, -15, 10][i] + ' ' + x + ' ' + y + ')"><ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="5" ry="8.5" fill="' + c + '"/><line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + 14) + '" stroke="#7A4210" stroke-width="1"/></g>';
    },
    halloween: function (x, y, i) {
      return '<ellipse cx="' + x + '" cy="' + (y + 8) + '" rx="8" ry="6.5" fill="#F58A1F" stroke="#A8520A" stroke-width="1.2"/><rect x="' + (x - 1) + '" y="' + (y + 0.5) + '" width="2" height="3" fill="#3C7A2E"/><path d="M' + (x - 4) + ' ' + (y + 6) + 'l2 -2 2 2zM' + (x + 4) + ' ' + (y + 6) + 'l-2 -2 -2 2zM' + (x - 3) + ' ' + (y + 10) + 'q3 2 6 0' + '" fill="#2A2118" stroke="#2A2118" stroke-width="1"/>';
    },
    christmas: function (x, y, i) {
      var c = ['#D92D20', '#2F8F5B', '#D92D20'][i];
      return '<line x1="' + x + '" y1="' + (y + 2) + '" x2="' + x + '" y2="' + (y + 8) + '" stroke="#B89B3C" stroke-width="1"/><circle cx="' + x + '" cy="' + (y + 13) + '" r="5.5" fill="' + c + '"/><circle cx="' + (x - 1.8) + '" cy="' + (y + 11) + '" r="1.5" fill="#fff" opacity=".6"/>';
    }
  };
  var STR = { valentine: '#E5486F', cherry: '#8B5E3C', parents: '#6B8E4E', summer: '#4FB7DD', leaves: '#8B5E3C', halloween: '#2A2118' };
  function tile(name) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    if (name === 'christmas') {
      s += '<path d="M-6 4Q60 24 126 4" fill="none" stroke="#2F6B3F" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M-6 4Q60 24 126 4" fill="none" stroke="#4C9A5E" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 5"/>' +
        '<circle cx="3" cy="6" r="2.2" fill="#D92D20"/><circle cx="7" cy="9" r="2.2" fill="#D92D20"/><circle cx="117" cy="6" r="2.2" fill="#D92D20"/><circle cx="113" cy="9" r="2.2" fill="#D92D20"/>';
    } else {
      s += '<path d="M-6 4Q60 22 126 4" fill="none" stroke="' + STR[name] + '" stroke-width="1.6"/>';
    }
    for (var i = 0; i < 3; i++) s += ITEMS[name](PTS[i][0], PTS[i][1], i);
    return s + '</svg>';
  }
  function pick(m, d) {
    var v = m * 100 + d;
    if (v >= 1201 && v <= 1226) return 'christmas';
    if (v >= 207 && v <= 214) return 'valentine';
    if (v >= 325 && v <= 415) return 'cherry';
    if (v >= 501 && v <= 508) return 'parents';
    if (v >= 715 && v <= 820) return 'summer';
    if (v >= 1025 && v <= 1031) return 'halloween';
    if ((v >= 1001 && v <= 1024) || (v >= 1101 && v <= 1115)) return 'leaves';
    return '';
  }
  try {
    var k = new Date(Date.now() + 9 * 3600000);
    var q = (location.search.match(/[?&]theme=(\w+)/) || [])[1];
    var name = q || pick(k.getUTCMonth() + 1, k.getUTCDate());
    if (!ITEMS[name]) return;
    var url = 'data:image/svg+xml,' + encodeURIComponent(tile(name));
    var s = document.createElement('style');
    s.textContent = '.tdc{position:fixed;left:0;right:0;max-width:520px;margin:0 auto;top:0;height:' + H + 'px;pointer-events:none;z-index:30;background:url("' + url + '") repeat-x 0 0/' + W + 'px ' + H + 'px}body:not(.tlogin) .tdc{height:16px}';
    var snow = name === 'christmas' && !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    if (snow) {
      s.textContent += '.tsn{position:fixed;left:0;right:0;max-width:520px;margin:0 auto;top:0;height:250px;pointer-events:none;overflow:hidden;z-index:29;-webkit-mask-image:linear-gradient(#000 30%,transparent 100%);mask-image:linear-gradient(#000 30%,transparent 100%)}' +
        '.tsn i{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 3px rgba(120,150,190,.45);animation:tsf linear infinite}' +
        '@keyframes tsf{from{transform:translate(0,0)}50%{transform:translate(14px,125px)}to{transform:translate(-6px,260px)}}';
    }
    document.head.appendChild(s);
    if (name === 'christmas') {
      var bw = 160, bh = 40, bc = ['#E53935', '#FFC800', '#2F8F5B', '#3E8EDE', '#E53935'], b = '<svg xmlns="http://www.w3.org/2000/svg" width="' + bw + '" height="' + bh + '" viewBox="0 0 ' + bw + ' ' + bh + '">';
      b += '<path d="M0 10Q40 22 80 10T160 10" fill="none" stroke="#3B5A3F" stroke-width="1.3"/>';
      [[16, 14.5], [48, 16.5], [80, 10], [112, 14.5], [144, 16.5]].forEach(function (p, i) {
        b += '<circle cx="' + p[0] + '" cy="' + (p[1] + 5) + '" r="7" fill="' + bc[i] + '" opacity=".22"/><rect x="' + (p[0] - 1.6) + '" y="' + (p[1] - 1) + '" width="3.2" height="2.6" rx=".6" fill="#6B6B6B"/><ellipse cx="' + p[0] + '" cy="' + (p[1] + 5) + '" rx="3.2" ry="4.4" fill="' + bc[i] + '"/><ellipse cx="' + (p[0] - 1) + '" cy="' + (p[1] + 3.6) + '" rx=".9" ry="1.4" fill="#fff" opacity=".7"/>';
      });
      [[32, 31], [96, 29], [130, 33]].forEach(function (p) {
        b += '<g stroke="#9DB7D6" stroke-width="1" stroke-linecap="round"><line x1="' + (p[0] - 3.5) + '" y1="' + p[1] + '" x2="' + (p[0] + 3.5) + '" y2="' + p[1] + '"/><line x1="' + (p[0] - 1.8) + '" y1="' + (p[1] - 3) + '" x2="' + (p[0] + 1.8) + '" y2="' + (p[1] + 3) + '"/><line x1="' + (p[0] - 1.8) + '" y1="' + (p[1] + 3) + '" x2="' + (p[0] + 1.8) + '" y2="' + (p[1] - 3) + '"/></g>';
      });
      b += '</svg>';
      var bu = 'data:image/svg+xml,' + encodeURIComponent(b);
      s.textContent += 'body:not(.tlogin) .ttop{position:fixed;left:0;right:0;max-width:520px;margin:0 auto;top:0;height:calc(var(--st) + 26px);pointer-events:none;z-index:29;' +
        'background:url("' + bu + '") repeat-x 0 calc(var(--st) - 18px)/' + bw + 'px ' + bh + 'px,repeating-linear-gradient(-45deg,rgba(217,45,32,.07) 0 10px,rgba(255,255,255,0) 10px 20px,rgba(47,143,91,.07) 20px 30px,rgba(255,255,255,0) 30px 40px),linear-gradient(#FFF6E3,#FBF8EF)}' +
        'body.tlogin .ttop{display:none}body:not(.tlogin) .tdc{top:calc(var(--st) + 12px);height:38px}body:not(.tlogin) .head,body:not(.tlogin) .demo{padding-top:calc((var(--st) + 50px) / var(--kz,1))}body:not(.tlogin) .hbar{padding-top:calc((var(--st) + 52px) / var(--kz,1))}body:not(.tlogin) .demo+.head{padding-top:12px}';
      var tt = document.createElement('div'); tt.className = 'ttop'; document.body.appendChild(tt);
    }

    var d = document.createElement('div');
    d.className = 'tdc';
    document.body.appendChild(d);
    if (snow) {
      var w = document.createElement('div');
      w.className = 'tsn';
      for (var n = 0; n < 24; n++) {
        var f = document.createElement('i'), z = 3 + Math.random() * 4;
        f.style.cssText = 'left:' + (n * 4.2 + Math.random() * 3) % 100 + '%;width:' + z + 'px;height:' + z + 'px;opacity:' + (0.55 + Math.random() * 0.4) + ';animation-duration:' + (6 + Math.random() * 6) + 's;animation-delay:' + (-Math.random() * 10) + 's';
        w.appendChild(f);
      }
      document.body.appendChild(w);
    }
    var tm = document.querySelector('meta[name=theme-color]');
    var sync = function () { var lg = !!document.querySelector('.lhero'); document.body.classList.toggle('tlogin', lg); if (tm && name === 'christmas') tm.setAttribute('content', document.documentElement.classList.contains('dark') ? '#17130E' : '#FFF6E3'); };
    sync();
    var app = document.getElementById('app');
    if (app && window.MutationObserver) new MutationObserver(sync).observe(app, { childList: true });
  } catch (e) {}
})();
