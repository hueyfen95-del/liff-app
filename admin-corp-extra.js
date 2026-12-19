/* 2026-12-18 後台加強（獨立檔，admin.html 只多一行引用）
   ① 團體照顧：累計減重／腰圍、講解預約管理
   ② 新頁「商品訂單」：訂單狀態＋諧動（SAMPA）取貨流水 */
(function () {
  'use strict';
  function E(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function P2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtT(x) { var d = new Date(x); if (isNaN(d.getTime())) return E(x); return d.getFullYear() + '-' + P2(d.getMonth() + 1) + '-' + P2(d.getDate()) + ' ' + P2(d.getHours()) + ':' + P2(d.getMinutes()); }
  function call(params, cb) {
    try { adminAPIPost(params, function (d) { cb(d || { status: 'error', message: '沒有回應，請再試一次' }); }); }
    catch (e) { cb({ status: 'error', message: '呼叫失敗：' + e.message }); }
  }
  function toast(msg) {
    var t = document.getElementById('cax-toast');
    if (!t) { t = document.createElement('div'); t.id = 'cax-toast'; t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#12466B;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;z-index:3000;max-width:90vw;display:none'; document.body.appendChild(t); }
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 3500);
  }
  var BTN = 'border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer;margin:2px';
  var BTN_P = 'border:0;background:#1D6FA5;color:#fff;border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer;margin:2px';
  var BTN_D = 'border:1px solid #e0a0a0;background:#fff5f5;color:#b42318;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer;margin:2px';
  var CARD = 'background:#fff;border:1px solid #d9e2ec;border-radius:12px;padding:12px;margin:0 0 12px';
  function overlay(id, title, onClose) {
    var o = document.getElementById(id);
    if (!o) {
      o = document.createElement('div'); o.id = id;
      o.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:' + (id === 'cax-ov' ? 1100 : 1000) + ';background:#f6f8f7;display:flex;flex-direction:column';
      document.body.appendChild(o);
    }
    o.style.display = 'flex';
    o.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#12466B;color:#fff"><b style="font-size:15px">' + E(title) + '</b><button class="cax-x" style="border:0;background:rgba(255,255,255,.2);color:#fff;border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer">關閉</button></div><div class="cax-b" style="flex:1;overflow:auto;padding:12px"></div>';
    o.querySelector('.cax-x').onclick = function () { o.style.display = 'none'; if (onClose) onClose(); };
    return o.querySelector('.cax-b');
  }

  /* ───────── ① 團體照顧：累計進度＋講解預約 ───────── */
  var curCorp = '';
  function bar() {
    var body = document.getElementById('corp-ov-body'); if (!body) return null;
    var b = document.getElementById('corp-ov-extra');
    if (!b) { b = document.createElement('div'); b.id = 'corp-ov-extra'; b.style.cssText = 'padding:8px 12px;background:#EAF5FC;border-bottom:1px solid #D3E6F3;display:none'; body.parentNode.insertBefore(b, body); }
    return b;
  }
  function fmtKg(v, unit) { if (v >= 0) return '減 ' + v + ' ' + unit; return '增 ' + Math.abs(v) + ' ' + unit; }
  function progHtml(p) {
    if (p.hidden) return '<b>累計進度</b>：有兩次以上體重或腰圍記錄的人不到 ' + p.minN + ' 位，先不顯示（避免看出個人）。';
    var w = p.weight, c = p.waist, t = '<b>累計進度</b>' + (p.since ? '（' + E(p.since) + ' 開跑起）' : '') + '：';
    if (w.kg != null) t += ' 全團體重 <b>' + fmtKg(w.kg, 'kg') + '</b>（' + w.n + ' 人有兩次以上記錄，' + w.lost + ' 人有減，平均每人 ' + fmtKg(w.avg, 'kg') + '）'; else t += ' 體重記錄不足 ' + p.minN + ' 人，先不顯示';
    if (c.cm != null) t += '；腰圍 <b>' + fmtKg(c.cm, 'cm') + '</b>（' + c.n + ' 人，' + c.lost + ' 人有縮，平均每人 ' + fmtKg(c.avg, 'cm') + '）';
    t += '<div style="font-size:11px;color:#55708A;margin-top:2px">每人用「開跑後第一筆」比「最新一筆」；結果呈現用，不是承諾。</div>';
    return t;
  }
  function showExtra(name) {
    var b = bar(); if (!b) return;
    if (!name) { b.style.display = 'none'; curCorp = ''; return; }
    curCorp = name; b.style.display = 'block';
    b.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span id="cax-prog" style="flex:1;min-width:240px;font-size:13px;color:#1F3347">累計進度讀取中…</span><button id="cax-slot" style="' + BTN_P + '">📅 講解預約管理</button></div>';
    document.getElementById('cax-slot').onclick = function () { openSlots(name); };
    call({ action: 'corpAdmin', op: 'progress', corp: name }, function (d) {
      if (curCorp !== name) return;
      var el = document.getElementById('cax-prog'); if (!el) return;
      el.innerHTML = d.status === 'ok' ? progHtml(d.progress) : ('累計進度讀不到：' + E(d.message || ''));
    });
  }
  function hook() {
    if (typeof corpLoadView === 'function' && !corpLoadView._cax) {
      var v0 = corpLoadView;
      corpLoadView = function (name) { var r = v0.apply(this, arguments); try { if (!(typeof CURRENT_USER === 'object' && CURRENT_USER && CURRENT_USER.role === '團體')) showExtra(String(name || '')); } catch (e) {} return r; };
      corpLoadView._cax = true;
    }
    if (typeof corpLoadList === 'function' && !corpLoadList._cax) {
      var l0 = corpLoadList;
      corpLoadList = function () { var r = l0.apply(this, arguments); try { showExtra(''); } catch (e) {} return r; };
      corpLoadList._cax = true;
    }
  }

  var LANES = ['秘書', '藥師', '醫師'];
  function laneSel(cls, cur, attrs) { return '<select class="' + cls + '" ' + (attrs || '') + ' style="padding:4px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px">' + LANES.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; }
  function openSlots(corp) {
    var body = overlay('cax-ov', corp + '｜講解預約管理');
    body.innerHTML = '<div style="font-size:13px;color:#55708A">讀取中…</div>';
    loadSlots(corp, body);
  }
  function loadSlots(corp, body) {
    call({ action: 'corpAdmin', op: 'slots', corp: corp }, function (d) {
      if (d.status !== 'ok') { body.innerHTML = '<div style="color:#b42318">讀不到：' + E(d.message || '') + '</div>'; return; }
      renderSlots(corp, body, d);
    });
  }
  function act(corp, body, params, doneMsg) {
    params.action = 'corpAdmin'; params.corp = corp;
    call(params, function (d) {
      toast(d.status === 'ok' ? (d.message || doneMsg || '好了') : ('沒成功：' + (d.message || '')));
      loadSlots(corp, body);
    });
  }
  function renderSlots(corp, body, d) {
    var today = new Date(); var tstr = today.getFullYear() + '-' + P2(today.getMonth() + 1) + '-' + P2(today.getDate());
    var h = '';
    h += '<div style="' + CARD + '"><b>新增可預約時段</b><div style="font-size:12px;color:#55708A;margin:4px 0 8px">秘書組＝只減重；藥師組＝有服藥；醫師組＝較大疾病。客人只看得到自己組別的時段。</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">'
      + '日期 <input type="date" id="cax-d" value="' + tstr + '" style="padding:5px;border:1px solid #cbd5e1;border-radius:6px">'
      + '時間 <input type="text" id="cax-t" placeholder="10:00,10:30,11:00" style="padding:5px;border:1px solid #cbd5e1;border-radius:6px;width:190px">'
      + '組別 ' + laneSel('', '秘書', 'id="cax-l"')
      + '每個時段 <input type="number" id="cax-n" value="1" min="1" max="20" style="width:56px;padding:5px;border:1px solid #cbd5e1;border-radius:6px"> 人'
      + '<button id="cax-add" style="' + BTN_P + '">新增時段</button></div></div>';
    var mem = d.members || [], nb = 0, un = [];
    mem.forEach(function (m) { if (m.booked) nb++; else un.push(m.name); });
    h += '<div style="' + CARD + '"><b>成員 ' + mem.length + ' 人｜已預約 ' + nb + ' 人，還沒預約 <span style="color:' + (un.length ? '#b42318' : '#1a7f4b') + '">' + un.length + '</span> 人</b>';
    if (un.length) h += ' <button id="cax-copy" style="' + BTN + '">複製「還沒預約」名單</button>';
    h += '<div style="overflow-x:auto;margin-top:8px"><table style="border-collapse:collapse;font-size:13px;width:100%"><tr style="background:#EAF5FC"><th style="text-align:left;padding:6px">姓名</th><th style="text-align:left;padding:6px">編號</th><th style="text-align:left;padding:6px">講解組</th><th style="text-align:left;padding:6px">預約</th></tr>';
    mem.forEach(function (m) {
      h += '<tr style="border-top:1px solid #eef2f6"><td style="padding:6px">' + E(m.name) + '</td><td style="padding:6px;color:#55708A">' + E(m.cid) + '</td><td style="padding:6px">' + laneSel('cax-cl', m.lane, 'data-cid="' + E(m.cid) + '"') + '</td><td style="padding:6px">' + (m.booked ? E(m.booked.date + ' ' + m.booked.time) : '<span style="color:#b42318">⚠ 還沒預約</span>') + '</td></tr>';
    });
    h += '</table></div><div style="font-size:11px;color:#55708A;margin-top:6px">改講解組只改「客人名單」的講解組欄；他若已預約別組時段，請先取消預約。</div></div>';
    var byDate = {}, dates = [];
    (d.slots || []).forEach(function (s) { if (!byDate[s.date]) { byDate[s.date] = []; dates.push(s.date); } byDate[s.date].push(s); });
    h += '<div style="' + CARD + '"><b>已開的時段（今天前 30 天起）</b>';
    if (!dates.length) h += '<div style="font-size:13px;color:#55708A;margin-top:6px">還沒有時段，請先在上面新增。</div>';
    dates.forEach(function (dt) {
      h += '<div style="margin-top:10px;font-weight:700;color:#12466B">' + E(dt) + (dt < tstr ? ' <span style="font-weight:400;color:#99a">（已過）</span>' : '') + '</div><table style="border-collapse:collapse;font-size:13px;width:100%">';
      byDate[dt].forEach(function (s) {
        var st = s.cid ? ('✅ ' + E(s.name || s.cid) + '（' + E(s.cid) + '）') : (s.off ? '⏸ 已停用' : '空位');
        var ops = '';
        if (s.cid) ops = '<button class="cax-op" data-op="cancel" data-row="' + s.row + '" data-nm="' + E(s.name || s.cid) + '" style="' + BTN_D + '">取消預約</button>';
        else ops = '<button class="cax-op" data-op="' + (s.off ? 'resume' : 'stop') + '" data-row="' + s.row + '" style="' + BTN + '">' + (s.off ? '恢復' : '停用') + '</button>'
          + '<button class="cax-op" data-op="delSlot" data-row="' + s.row + '" style="' + BTN_D + '">刪除</button>';
        h += '<tr style="border-top:1px solid #eef2f6"><td style="padding:6px;width:64px"><b>' + E(s.time) + '</b></td><td style="padding:6px;width:96px">' + (s.cid ? E(s.lane) + ' 組' : laneSel('cax-sl', s.lane, 'data-row="' + s.row + '"')) + '</td><td style="padding:6px">' + st + '</td><td style="padding:6px;text-align:right;white-space:nowrap">' + ops + '</td></tr>';
      });
      h += '</table>';
    });
    h += '</div>';
    body.innerHTML = h;
    document.getElementById('cax-add').onclick = function () {
      var date = document.getElementById('cax-d').value, times = document.getElementById('cax-t').value, lane = document.getElementById('cax-l').value, n = document.getElementById('cax-n').value;
      if (!date || !times.trim()) { toast('請填日期和時間'); return; }
      act(corp, body, { op: 'addSlots', date: date, times: times, lane: lane, count: n }, '已新增');
    };
    var cp = document.getElementById('cax-copy');
    if (cp) cp.onclick = function () {
      var txt = '還沒預約講解：' + un.join('、');
      try { navigator.clipboard.writeText(txt).then(function () { toast('已複製'); }, function () { toast(txt); }); } catch (e) { toast(txt); }
    };
    Array.prototype.forEach.call(body.querySelectorAll('.cax-op'), function (bt) {
      bt.onclick = function () {
        var op = bt.getAttribute('data-op'), row = Number(bt.getAttribute('data-row'));
        if (op === 'cancel' && !confirm('確定取消 ' + bt.getAttribute('data-nm') + ' 的預約？\n他要自己再選時間，請私下告訴他。')) return;
        if (op === 'delSlot' && !confirm('確定刪掉這個空時段？')) return;
        act(corp, body, { op: op, row: row }, '好了');
      };
    });
    Array.prototype.forEach.call(body.querySelectorAll('.cax-cl'), function (sel) {
      sel.onchange = function () { act(corp, body, { op: 'setClientLane', cid: sel.getAttribute('data-cid'), lane: sel.value }, '已改'); };
    });
    Array.prototype.forEach.call(body.querySelectorAll('.cax-sl'), function (sel) {
      sel.onchange = function () { act(corp, body, { op: 'setSlotLane', row: Number(sel.getAttribute('data-row')), lane: sel.value }, '已改'); };
    });
  }

  /* ───────── ② 商品訂單＋諧動取貨流水 ───────── */
  var ST_COLOR = { '待匯款': '#b7791f', '已付款': '#1D6FA5', '已出貨': '#6b46c1', '已完成': '#1a7f4b', '取消': '#888', '逾期取消': '#888' };
  var NEXT = { '待匯款': [['已付款', '標記已付款'], ['取消', '取消訂單']], '已付款': [['已出貨', '標記已出貨（扣庫存）'], ['取消', '取消訂單']], '已出貨': [['已完成', '標記已完成']] };
  var ordTab = 'orders', ordFilter = '', ledDays = 30, ledTest = false;
  function openOrd() {
    var body = overlay('ord-ov', '📦 商品訂單與諧動取貨');
    body.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px"><button id="ord-t1" style="' + BTN_P + '">訂單</button><button id="ord-t2" style="' + BTN + '">諧動取貨流水</button></div><div id="ord-c"></div>';
    document.getElementById('ord-t1').onclick = function () { ordTab = 'orders'; paintTabs(); loadOrders(); };
    document.getElementById('ord-t2').onclick = function () { ordTab = 'ledger'; paintTabs(); loadLedger(); };
    paintTabs(); if (ordTab === 'orders') loadOrders(); else loadLedger();
  }
  function paintTabs() { var a = document.getElementById('ord-t1'), b = document.getElementById('ord-t2'); if (!a) return; a.style.cssText = ordTab === 'orders' ? BTN_P : BTN; b.style.cssText = ordTab === 'ledger' ? BTN_P : BTN; }
  function loadOrders() {
    var c = document.getElementById('ord-c'); if (!c) return; c.innerHTML = '<div style="font-size:13px;color:#55708A">讀取中…</div>';
    var q = { action: 'getProductOrders', limit: 100 }; if (ordFilter) q.status = ordFilter;
    call(q, function (d) {
      if (d.status !== 'ok') { c.innerHTML = '<div style="color:#b42318">讀不到：' + E(d.message || '') + '</div>'; return; }
      var os = d.orders || [], cnt = {};
      os.forEach(function (o) { cnt[o.status] = (cnt[o.status] || 0) + 1; });
      var h = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">狀態 <select id="ord-f" style="padding:5px;border:1px solid #cbd5e1;border-radius:6px">' + ['', '待匯款', '已付款', '已出貨', '已完成', '取消', '逾期取消'].map(function (s) { return '<option value="' + s + '"' + (s === ordFilter ? ' selected' : '') + '>' + (s || '全部') + '</option>'; }).join('') + '</select><button id="ord-r" style="' + BTN + '">重新整理</button>'
        + '<span style="font-size:13px;color:#33475b">' + Object.keys(cnt).map(function (k) { return E(k) + ' ' + cnt[k]; }).join('｜') + '</span></div>';
      if (cnt['已付款']) h += '<div style="background:#fff7e6;border:1px solid #f0c36d;border-radius:10px;padding:8px 10px;margin-bottom:10px;font-size:13px">⚠ 有 ' + cnt['已付款'] + ' 張已付款、還沒出貨，請盡快處理。</div>';
      if (!os.length) h += '<div style="font-size:13px;color:#55708A">沒有訂單。</div>';
      os.forEach(function (o) {
        var col = ST_COLOR[o.status] || '#555';
        h += '<div style="' + CARD + '"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px"><b>' + E(o.orderNo) + '</b><span style="color:#fff;background:' + col + ';border-radius:10px;padding:2px 10px;font-size:12px">' + E(o.status) + '</span></div>'
          + '<div style="font-size:13px;color:#33475b;margin-top:4px">' + fmtT(o.time) + '｜' + E(o.clientName || '') + '（' + E(o.clientId) + '）｜取貨：<b>' + E(o.pickup) + '</b>｜' + (o.invoice === 'Y' ? '開發票（含稅）' : '不開發票') + '</div>'
          + '<div style="font-size:13px;margin-top:6px">' + (o.lines || []).map(function (l) { return E(l.name) + ' × ' + l.qty + ' ' + E(l.unit); }).join('、') + '</div>'
          + '<div style="font-size:13px;margin-top:4px">應匯 <b>NT$ ' + (o.totalDue || 0).toLocaleString() + '</b>' + (o.invoice === 'Y' ? '（未稅 NT$ ' + (o.totalExTax || 0).toLocaleString() + '）' : '') + (o.shippedAt ? '｜出貨 ' + fmtT(o.shippedAt) : '') + (o.note ? '｜備註：' + E(o.note) : '') + '</div>';
        var nx = NEXT[o.status];
        if (nx) { h += '<div style="margin-top:8px">'; nx.forEach(function (n) { h += '<button class="ord-op" data-no="' + E(o.orderNo) + '" data-st="' + n[0] + '" style="' + (n[0] === '取消' ? BTN_D : BTN_P) + '">' + n[1] + '</button>'; }); h += '</div>'; }
        h += '</div>';
      });
      c.innerHTML = h;
      document.getElementById('ord-f').onchange = function () { ordFilter = this.value; loadOrders(); };
      document.getElementById('ord-r').onclick = loadOrders;
      Array.prototype.forEach.call(c.querySelectorAll('.ord-op'), function (bt) {
        bt.onclick = function () {
          var no = bt.getAttribute('data-no'), st = bt.getAttribute('data-st');
          var msg = st === '取消' ? '確定取消 ' + no + '？取消後要客人重新下單。' : (st === '已出貨' ? '確定 ' + no + ' 已出貨？系統會扣庫存。' : '確定把 ' + no + ' 改成「' + st + '」？');
          if (!confirm(msg)) return;
          call({ action: 'setProductOrderStatus', orderNo: no, status: st }, function (r) { toast(r.status === 'ok' ? (r.message || '已更新') : ('沒成功：' + (r.message || ''))); loadOrders(); });
        };
      });
    });
  }
  function loadLedger() {
    var c = document.getElementById('ord-c'); if (!c) return; c.innerHTML = '<div style="font-size:13px;color:#55708A">讀取中…</div>';
    call({ action: 'consignAdmin', days: ledDays, test: ledTest ? '1' : '0', limit: 300 }, function (d) {
      if (d.status !== 'ok') { c.innerHTML = '<div style="color:#b42318">讀不到：' + E(d.message || '') + '</div>'; return; }
      var it = d.items || [], sum = {};
      it.forEach(function (x) { if (x.act.indexOf('取貨') >= 0) sum[x.name] = (sum[x.name] || 0) + Math.abs(x.qty); });
      var h = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">近 <select id="led-d" style="padding:5px;border:1px solid #cbd5e1;border-radius:6px">' + [7, 30, 90, 180].map(function (n) { return '<option value="' + n + '"' + (n === ledDays ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select> 天'
        + '<label style="font-size:13px"><input type="checkbox" id="led-t"' + (ledTest ? ' checked' : '') + '> 看測試資料</label><button id="led-r" style="' + BTN + '">重新整理</button></div>';
      var sk = Object.keys(sum);
      if (sk.length) h += '<div style="' + CARD + '"><b>取貨合計（這段期間）</b><div style="font-size:13px;margin-top:4px">' + sk.map(function (k) { return E(k) + ' ' + sum[k] + ' 件'; }).join('｜') + '</div></div>';
      h += '<div style="' + CARD + ';overflow-x:auto"><table style="border-collapse:collapse;font-size:13px;width:100%"><tr style="background:#EAF5FC"><th style="text-align:left;padding:6px">時間</th><th style="text-align:left;padding:6px">品項</th><th style="text-align:left;padding:6px">動作</th><th style="text-align:right;padding:6px">數量</th><th style="text-align:right;padding:6px">剩餘</th><th style="text-align:left;padding:6px">地點／單號／備註</th></tr>';
      if (!it.length) h += '<tr><td colspan="6" style="padding:10px;color:#55708A">這段期間沒有諧動的進出貨記錄。</td></tr>';
      it.forEach(function (x) { h += '<tr style="border-top:1px solid #eef2f6"><td style="padding:6px;white-space:nowrap">' + E(x.time) + '</td><td style="padding:6px">' + E(x.name) + '</td><td style="padding:6px">' + E(x.act) + '</td><td style="padding:6px;text-align:right">' + x.qty + '</td><td style="padding:6px;text-align:right">' + x.after + '</td><td style="padding:6px;color:#55708A">' + E([x.loc, x.ref, x.note].filter(String).join('｜')) + '</td></tr>'; });
      h += '</table></div>';
      c.innerHTML = h;
      document.getElementById('led-d').onchange = function () { ledDays = Number(this.value); loadLedger(); };
      document.getElementById('led-t').onchange = function () { ledTest = this.checked; loadLedger(); };
      document.getElementById('led-r').onclick = loadLedger;
    });
  }
  window.openOrdOverlay = openOrd;

  /* 側欄新增「商品訂單」（複製「團體照顧」的樣式，跟著它顯示／隱藏） */
  function addNav() {
    var s = document.getElementById('si-corp'); if (!s || document.getElementById('si-ord')) return !!document.getElementById('si-ord');
    var n = s.cloneNode(true); n.id = 'si-ord'; n.setAttribute('onclick', 'openOrdOverlay()');
    var ic = n.querySelector('i'); if (ic) ic.className = 'ti ti-package';
    Array.prototype.slice.call(n.childNodes).forEach(function (ch) { if (ch.nodeType === 3) n.removeChild(ch); });
    n.appendChild(document.createTextNode('商品訂單'));
    s.parentNode.insertBefore(n, s.nextSibling);
    var sync = function () { var hr = (typeof CURRENT_USER === 'object' && CURRENT_USER && CURRENT_USER.role === '團體'); n.style.display = (hr || s.style.display === 'none') ? 'none' : ''; };
    sync(); try { new MutationObserver(sync).observe(s, { attributes: true, attributeFilter: ['style'] }); } catch (e) {}
    return true;
  }
  function boot() { try { hook(); addNav(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* 2026-12-19 創辦人：秘書看不懂右上角「A 140%」是什麼 → 按鈕字改成「字體 140%」（這顆是放大字體：100% → 120% → 140%，記在這支手機） */
(function () {
  var ob = null;
  function fx() {
    var b = document.getElementById('mx-font-btn');
    if (!b) return false;
    var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), nd;
    while ((nd = w.nextNode())) { if (/^\s*A(\s|$)/.test(nd.nodeValue)) { nd.nodeValue = nd.nodeValue.replace(/^(\s*)A/, '$1字體'); break; } }
    if (!b.getAttribute('data-fx')) { b.setAttribute('data-fx', '1'); b.title = '放大字體：點一下換大小（100% → 120% → 140%，記在這支手機）'; }
    if (!ob) { ob = new MutationObserver(fx); ob.observe(b, { childList: true, characterData: true, subtree: true }); }
    return true;
  }
  if (!fx()) { var n = 0, iv = setInterval(function () { if (fx() || ++n > 40) clearInterval(iv); }, 300); }
})();
