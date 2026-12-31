var __atlState = { last: {}, busy: false, pending: null, applied: {}, lastCtx: null, kbFail: {}, kbRetry: {}, localRetry: {}, replayTimer: null };
var __atlHiddenRefValue = null;
var __atlUiScaleRef = null;
var __atlUiScaleValues = [55, 65, 75, 85, 95, 100];

(function () {
  try {
    if (document.getElementById('__atlStyle')) return;
    var s = document.createElement('style');
    s.id = '__atlStyle';
    s.textContent = '.close-behavior{color:inherit;background-color:transparent}.close-behavior__summary{cursor:pointer;user-select:none;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;color:inherit;background-color:transparent}.close-behavior__summary::-webkit-details-marker{display:none}.close-behavior__summary .close-behavior__title{margin-bottom:0}.close-behavior__toggle{font-size:12px;opacity:.6;transition:transform .18s ease}.close-behavior[open] .close-behavior__toggle{transform:rotate(180deg)}';
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();

function __atlGetUiScale() {
  try {
    var n = Number(localStorage.getItem('__atlUiScale'));
    return __atlUiScaleValues.indexOf(n) >= 0 ? n : 100;
  } catch (e) { return 100; }
}

function __atlApplyUiScale(v) {
  var n = Number(v);
  if (__atlUiScaleValues.indexOf(n) < 0) n = 100;
  try {
    var e = window.require('electron');
    if (e && e.webFrame && e.webFrame.setZoomFactor) e.webFrame.setZoomFactor(n / 100);
    if (e && e.ipcRenderer && e.ipcRenderer.send) e.ipcRenderer.send('atl:ui-scale', n);
  } catch (e) {}
  try { localStorage.setItem('__atlUiScale', String(n)); } catch (e) {}
  return n;
}

function __atlUiScale() {
  if (!__atlUiScaleRef) __atlUiScaleRef = y(__atlGetUiScale());
  return __atlUiScaleRef;
}

function __atlSetUiScale(v) {
  var n = __atlApplyUiScale(v);
  try { __atlUiScale().value = n; } catch (e) {}
  return n;
}

try { __atlApplyUiScale(__atlGetUiScale()); } catch (e) {}

function __atlT(key, fallback, params) {
  try {
    var app = document.querySelector('#app');
    var gp = app && app.__vue_app__ && app.__vue_app__.config && app.__vue_app__.config.globalProperties;
    var t = gp && gp.$t;
    if (typeof t === 'function') {
      var s = params ? t('atkLite.' + key, params) : t('atkLite.' + key);
      if (s && s !== 'atkLite.' + key) return s;
    }
  } catch (e) {}
  var out = fallback || '';
  if (params) out = out.replace(/\{(\w+)\}/g, function (m, k) { return params[k] != null ? String(params[k]) : m; });
  return out;
}

function __atlReadHiddenList() {
  try {
    var arr = JSON.parse(localStorage.getItem('__atlHiddenDevices') || '[]');
    return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string'; }) : [];
  } catch (e) { return []; }
}

function __atlHiddenRef() {
  if (!__atlHiddenRefValue) __atlHiddenRefValue = y(__atlReadHiddenList());
  return __atlHiddenRefValue;
}

function __atlIsDeviceHidden(key) {
  try { return __atlHiddenRef().value.indexOf(String(key)) >= 0; } catch (e) { return false; }
}

function __atlSetDeviceHidden(key, hidden) {
  try {
    var k = String(key);
    var r = __atlHiddenRef();
    var arr = r.value.filter(function (x) { return x !== k; });
    if (hidden) arr.push(k);
    r.value = arr;
    localStorage.setItem('__atlHiddenDevices', JSON.stringify(arr));
  } catch (e) {}
}

function __atlReadMap() {
  try {
    var r = window.require;
    if (!r) return null;
    var fs = r('fs'), p = r('path');
    var f = p.join(process.env.APPDATA || '', 'ATK-HUB', 'game-macro-map.json');
    var txt = String(fs.readFileSync(f, 'utf8'));
    if (txt.charCodeAt(0) === 0xFEFF) txt = txt.slice(1);
    var j = JSON.parse(txt);
    return j && typeof j === 'object' ? j : null;
  } catch (e) { return null; }
}

function __atlPick(map, appPath) {
  var ap = String(appPath || '').replace(/\\/g, '/').toLowerCase();
  if (!ap) return null;
  var base = ap.split('/').pop().replace(/\.exe$/, '');
  var def = null;
  for (var k in map) {
    if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
    var v = String(map[k] || '').trim();
    if (!v) continue;
    if (k === 'default') { def = v; continue; }
    var kk = String(k).replace(/\\/g, '/').toLowerCase().replace(/\.exe$/, '');
    if (!kk) continue;
    if (ap.indexOf(kk) >= 0 || base === kk) return v;
  }
  return def;
}

function __atlOpenDb() {
  return new Promise(function (res, rej) {
    try {
      var rq = indexedDB.open('device_profile_db');
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    } catch (e) { rej(e); }
  });
}

function __atlTitleHints(dev) {
  var out = [];
  try {
    var raw = String((dev && dev.deviceInfo && (dev.deviceInfo.title || dev.deviceInfo.name)) || '').toLowerCase();
    var variants = [raw, raw.replace(/2\.?4\s*g\s*dongle/g, '').replace(/dongle/g, '').replace(/2\.?4\s*g/g, '')];
    for (var i = 0; i < variants.length; i++) {
      var n = variants[i].replace(/[^a-z0-9]/g, '');
      if (n && out.indexOf(n) < 0) out.push(n);
    }
  } catch (e) {}
  return out;
}

function __atlPickStores(dev, names) {
  try {
    var hints = __atlTitleHints(dev);
    if (!hints.length) return names;
    var cand = names.filter(function (n) {
      var ln = String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
      return hints.some(function (h) { return ln.indexOf(h) >= 0; });
    });
    if (!cand.length) return names;
    cand.sort(function (a, b) { return String(a).length - String(b).length; });
    return [cand[0]];
  } catch (e) { return names; }
}

async function __atlProfiles(dev) {
  var out = [];
  var db = null;
  try {
    db = await __atlOpenDb();
    var names = Array.from(db.objectStoreNames);
    if (!names.length) { try { db.close(); } catch (e) {} return out; }
    var sel = __atlPickStores(dev, names);
    for (var i = 0; i < sel.length; i++) {
      var storeName = sel[i];
      var rows = await new Promise(function (res) {
        try {
          var rq = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
          rq.onsuccess = function () { res(rq.result || []); };
          rq.onerror = function () { res([]); };
        } catch (e) { res([]); }
      });
      for (var j = 0; j < rows.length; j++) {
        var r = rows[j];
        if (!r) continue;
        var data = r.data;
        if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { continue; } }
        if (!data || !data.keyActions || !data.deviceConfig) continue;
        var cn = data.deviceConfig.configName || '';
        out.push({ id: r.id, name: String(r.name || cn || __atlT('defaultConfigName', '配置{id}', { id: r.id })), configName: String(cn), data: data });
      }
    }
  } catch (e) {}
  try { if (db) db.close(); } catch (e) {}
  return out;
}

async function __atlFindProfile(name) {
  var profs = await __atlProfiles(null);
  for (var i = 0; i < profs.length; i++) {
    var p = profs[i];
    if (p.name === name || p.configName === name || (/^\d+$/.test(String(name)) && p.id === Number(name))) return p;
  }
  return null;
}

async function __atlOptions(dev) {
  var profs = await __atlProfiles(dev || null);
  return profs.map(function (p) { return { label: p.name, value: 100000 + p.id, event: true }; });
}

function __atlAfterApply(prof) {
  __atlState.applied[String(prof.id)] = { id: prof.id, name: prof.name, at: Date.now() };
  try {
    var pin = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia;
    var cc = pin && pin._s && pin._s.get('custom-configurations');
    if (cc && typeof cc.setUsedCustomConfigurationsId === 'function') cc.setUsedCustomConfigurationsId(prof.id);
    var dd = pin && pin._s && pin._s.get('device-data');
    if (dd && typeof dd.setDeviceData === 'function') dd.setDeviceData(prof.data);
  } catch (e) {}
}

async function __atlApplyById(ctrl, id, dev) {
  var profs = await __atlProfiles(dev || null);
  var prof = null;
  for (var i = 0; i < profs.length; i++) { if (profs[i].id === id) { prof = profs[i]; break; } }
  if (!prof) throw new Error(__atlT('profileNotFound', '本地配置不存在或已被删除'));
  if (!ctrl || typeof ctrl.setCustomConfig !== 'function') throw new Error(__atlT('deviceUnsupported', '设备不支持本地配置写入'));
  var res = await ctrl.setCustomConfig(prof.data, function () {});
  if (res && res.result === false) throw new Error(res.msg || __atlT('deviceWriteFailed', '设备写入配置失败'));
  __atlAfterApply(prof);
  return prof;
}

async function __atlApplyTarget(d, target) {
  var hid = d.deviceHid;
  var ctrl = hid.getDeviceController();
  var ep = d.endpointPath || '';
  var prof = await __atlFindProfile(target);
  if (!prof) { console.warn('[ATL] 未找到本地配置:', target); return true; }
  var key = prof.id + '|' + target;
  if (__atlState.last[ep] === key) { __atlClearLocalRetry(ep); return true; }
  var res = await ctrl.setCustomConfig(prof.data, function () {});
  if (res && res.result === false) { console.warn('[ATL] 写入失败:', target, res.msg || res); __atlScheduleLocalRetry(d); return false; }
  __atlState.last[ep] = key;
  __atlClearLocalRetry(ep);
  __atlAfterApply(prof);
  try { $7({ title: __atlT('configSwitchTitle', '游戏配置切换'), message: __atlT('configApplied', '已应用本地配置：{name}', { name: prof.name }) }); } catch (e) {}
  return true;
}

async function __atlGameLocal(ctx) {
  if (ctx && ctx.appPath) __atlState.lastCtx = ctx;
  if (__atlState.busy) { __atlState.pending = ctx; return; }
  __atlCancelStaleLocalRetries(ctx);
  var map = __atlReadMap();
  if (!map) { __atlCancelAllLocalRetries(); return; }
  var target = __atlPick(map, ctx && ctx.appPath);
  if (!target) { __atlCancelAllLocalRetries(); return; }
  var pin;
  try { pin = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia; } catch (e) { return; }
  if (!pin) return;
  var gm = pin._s && pin._s.get('gameMode');
  if (gm && gm.isOn === false) { __atlCancelAllLocalRetries(); return; }
  var devStore;
  try { devStore = vRa(); } catch (e) { return; }
  var devs = (devStore && devStore.devices) || [];
  __atlState.busy = true;
  try {
    for (var i = 0; i < devs.length; i++) {
      var d = devs[i];
      try {
        if (!d || !d.deviceInfo) continue;
        if (d.deviceType === Ho.KEYBOARD && __atlNeedsHardRecovery(d)) { __atlMarkLocalUnready(d); continue; }
        if (!d.deviceInfo.isOnline) continue;
        var hid = d.deviceHid;
        if (!hid || hid.isConnected === false) { if (d.deviceType === Ho.KEYBOARD) __atlMarkLocalUnready(d); continue; }
        var ctrl = hid.getDeviceController ? hid.getDeviceController() : null;
        if (!ctrl || typeof ctrl.setCustomConfig !== 'function') continue;
        if (Ele(ctrl) > 1) continue;
        await __atlApplyTarget(d, target);
      } catch (e) { console.warn('[ATL] apply error:', e); if (d && d.deviceType === Ho.KEYBOARD) __atlScheduleLocalRetry(d); }
    }
  } finally {
    __atlState.busy = false;
    if (__atlState.pending) {
      var nx = __atlState.pending;
      __atlState.pending = null;
      try { __atlGameLocal(nx); } catch (e) {}
    }
  }
}

var __atlRecoveryState = { busy: false, queued: false, queuedForce: false, timer: null, lastRun: 0, lastScan: 0, ep: {} };

function __atlGetPinia() {
  try {
    var app = document.querySelector('#app');
    return app && app.__vue_app__ && app.__vue_app__.config && app.__vue_app__.config.globalProperties && app.__vue_app__.config.globalProperties.$pinia;
  } catch (e) { return null; }
}

function __atlGetDevStore() {
  try { var s = vRa(); if (s && s.devices) return s; } catch (e) {}
  try { var pin = __atlGetPinia(); return pin && pin._s && pin._s.get('devices'); } catch (e) {}
  return null;
}

function __atlGetGameStore() {
  try { var pin = __atlGetPinia(); return pin && pin._s && pin._s.get('gameMode'); } catch (e) { return null; }
}

function __atlFindDevice(store, ep) {
  try {
    var arr = (store && store.devices) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].endpointPath === ep) return arr[i];
  } catch (e) {}
  return null;
}

function __atlTimeout(p, ms) {
  return Promise.race([
    Promise.resolve(p).catch(function () {}),
    new Promise(function (res) { setTimeout(res, ms); })
  ]);
}

function __atlIsWirelessKeyboard(d) {
  try {
    var info = (d && d.deviceInfo) || {};
    var hid = (d && d.deviceHid) || {};
    var ct = info.connectInfo && info.connectInfo.type;
    if (ct == null && hid.currentFilter && hid.currentFilter.custom) ct = hid.currentFilter.custom.connectType;
    if (ct != null) {
      if (ct === Yo.wired1K || ct === Yo.wired8K || ct === Yo.wired2K || ct === Yo.wired4K) return false;
      if (ct === Yo.dongle1K || ct === Yo.dongle2K || ct === Yo.dongle4K || ct === Yo.dongle8K || ct === Yo.nearlink) return true;
    }
    var txt = String(info.title || (hid.device && hid.device.productName) || '');
    return /2\.?4\s*g|dongle|receiver|wireless|无线/i.test(txt);
  } catch (e) { return false; }
}

function __atlRecoveryReason(d) {
  try {
    if (!d || d.deviceType !== Ho.KEYBOARD) return '';
    var hid = d.deviceHid;
    if (!hid) return '';
    var info = d.deviceInfo || {};
    if (!info.isOnline) return 'offline';
    if (hid.isConnected === false) return 'disconnected';
    if (__atlIsWirelessKeyboard(d)) {
      var b = info.batteryInfo || {};
      if (b.showPercentage !== true) return 'battery';
    }
  } catch (e) { return ''; }
  return '';
}

function __atlNeedsRecovery(d) {
  return !!__atlRecoveryReason(d);
}

function __atlNeedsHardRecovery(d) {
  var reason = __atlRecoveryReason(d);
  return reason === 'offline' || reason === 'disconnected';
}

async function __atlRecoverDevice(d, attempt, deep) {
  try {
    if (!d || d.deviceType !== Ho.KEYBOARD) return true;
    var ep = d.endpointPath;
    var hid = d.deviceHid;
    var store = __atlGetDevStore();
    if (!ep || !hid || !store) return false;
    var reason = __atlRecoveryReason(d);
    if (!reason) return true;
    var forced = false;
    if (reason !== 'battery' && hid.isConnected === false && typeof hid.forceOpen === 'function') {
      forced = true;
      await __atlTimeout(hid.forceOpen(), 4500);
      var c0 = __atlFindDevice(store, ep) || d;
      if (!__atlNeedsRecovery(c0)) return true;
    }
    if (typeof store.refreshDeviceBattery === 'function') await __atlTimeout(store.refreshDeviceBattery(ep), 4500);
    var cur = __atlFindDevice(store, ep) || d;
    if (!__atlNeedsRecovery(cur)) return true;
    if (reason !== 'battery' && !forced && typeof hid.forceOpen === 'function') {
      await __atlTimeout(hid.forceOpen(), 4500);
      cur = __atlFindDevice(store, ep) || d;
      if (!__atlNeedsRecovery(cur)) return true;
      if (typeof store.refreshDeviceBattery === 'function') await __atlTimeout(store.refreshDeviceBattery(ep), 4500);
      cur = __atlFindDevice(store, ep) || cur;
      if (!__atlNeedsRecovery(cur)) return true;
    }
    if (deep && reason !== 'battery' && attempt >= 2 && typeof store.setDeviceByDeviceHid === 'function') {
      await __atlTimeout(store.setDeviceByDeviceHid(hid), 14000);
      cur = __atlFindDevice(store, ep) || cur;
      if (!__atlNeedsRecovery(cur)) return true;
    }
    return false;
  } catch (e) { return false; }
}

function __atlRecoveryDelay(attempt) {
  var arr = [1500, 3000, 5000, 8000, 12000, 20000, 30000];
  return arr[Math.min(Math.max(attempt - 1, 0), arr.length - 1)];
}

function __atlScheduleRecoveryTimer(at) {
  var s = __atlRecoveryState;
  if (s.timer) clearTimeout(s.timer);
  s.timer = setTimeout(function () { s.timer = null; __atlCheckRecovery(false); }, Math.max(200, at - Date.now()));
}

function __atlKickRecovery(delay) {
  if (window.__atlRecoveryKick) clearTimeout(window.__atlRecoveryKick);
  window.__atlRecoveryKick = setTimeout(function () { window.__atlRecoveryKick = null; __atlCheckRecovery(true); }, delay || 300);
}

async function __atlReplayAutoSwitch() {
  var gm = __atlGetGameStore();
  if (gm && gm.isOn && typeof gm.handleGameDetection === 'function') {
    try { await gm.handleGameDetection(); } catch (e) {}
  }
  var ctx = __atlState.lastCtx;
  if (ctx) {
    try { if (await f7e.isCurrentApp(ctx)) await __atlGameLocal(ctx); } catch (e) {}
  }
}

function __atlOnDeviceReady() {
  if (__atlState.replayTimer) return;
  __atlState.replayTimer = setTimeout(function () { __atlState.replayTimer = null; __atlReplayAutoSwitch(); }, 250);
}

async function __atlCheckRecovery(force) {
  var s = __atlRecoveryState;
  if (s.busy) { s.queued = true; s.queuedForce = s.queuedForce || !!force; return; }
  var now = Date.now();
  if (force && now - s.lastRun < 800) {
    if (!s.timer) s.timer = setTimeout(function () { s.timer = null; __atlCheckRecovery(true); }, 800);
    return;
  }
  s.lastRun = now;
  s.busy = true;
  var minNext = Infinity;
  try {
    var store = __atlGetDevStore();
    if (!store || !Array.isArray(store.devices)) return;
    var kbs = store.devices.filter(function (x) { return x && x.deviceType === Ho.KEYBOARD; });
    if (!kbs.length && Date.now() - s.lastScan > 4000) {
      s.lastScan = Date.now();
      try { await __atlTimeout(Vm.scan(), 8000); } catch (e) {}
      kbs = (store.devices || []).filter(function (x) { return x && x.deviceType === Ho.KEYBOARD; });
    }
    for (var i = 0; i < kbs.length; i++) {
      var d = kbs[i];
      var ep = d.endpointPath;
      if (!ep) continue;
      var reason = __atlRecoveryReason(d);
      if (!reason) { delete s.ep[ep]; continue; }
      var st = s.ep[ep] || { attempts: 0, nextAt: 0, lastAt: 0 };
      if (reason === 'battery') {
        if (st.softStop || st.attempts >= 2) {
          st.softStop = true;
          st.nextAt = Infinity;
          s.ep[ep] = st;
          continue;
        }
      } else {
        if (st.softStop) { st.softStop = false; st.attempts = 0; st.nextAt = 0; }
        if (st.attempts >= 8 && Date.now() - st.lastAt < 300000) {
          minNext = Math.min(minNext, st.lastAt + 300000);
          continue;
        }
        if (!force && Date.now() < st.nextAt) {
          minNext = Math.min(minNext, st.nextAt);
          continue;
        }
      }
      st.attempts++;
      st.lastAt = Date.now();
      var ok = await __atlRecoverDevice(d, st.attempts, reason !== 'battery');
      var cur = __atlFindDevice(store, ep) || d;
      if (ok || !__atlNeedsRecovery(cur)) {
        delete s.ep[ep];
        __atlOnDeviceReady();
      } else if (reason === 'battery') {
        if (st.attempts >= 2) { st.softStop = true; st.nextAt = Infinity; }
        else { st.nextAt = Date.now() + 5000; minNext = Math.min(minNext, st.nextAt); }
        s.ep[ep] = st;
      } else {
        st.nextAt = Date.now() + __atlRecoveryDelay(st.attempts);
        s.ep[ep] = st;
        minNext = Math.min(minNext, st.nextAt);
      }
    }
  } catch (e) {
    console.warn('[ATL] recovery check failed:', e);
  } finally {
    s.busy = false;
    if (minNext < Infinity && !s.timer) __atlScheduleRecoveryTimer(minNext);
    if (s.queued) {
      var qf = s.queuedForce;
      s.queued = false;
      s.queuedForce = false;
      setTimeout(function () { __atlCheckRecovery(qf); }, 250);
    }
  }
}

function __atlMarkKbFailed(device) {
  if (!device || !device.endpointPath) return;
  var ep = device.endpointPath;
  __atlState.kbFail[ep] = Date.now();
  var st = __atlState.kbRetry[ep];
  if (st && st.timer) return;
  if (!st) st = { attempt: 0, timer: null };
  __atlState.kbRetry[ep] = st;
  var delays = [1500, 3000, 5000, 8000, 12000, 20000, 30000];
  var dly = delays[Math.min(st.attempt, delays.length - 1)];
  st.timer = setTimeout(function () { st.timer = null; st.attempt++; __atlRunKbRetry(ep); }, dly);
}

function __atlClearKbFailed(ep) {
  if (!ep) return;
  delete __atlState.kbFail[ep];
  var st = __atlState.kbRetry[ep];
  if (st) {
    if (st.timer) clearTimeout(st.timer);
    delete __atlState.kbRetry[ep];
  }
}

async function __atlRunKbRetry(ep) {
  try {
    var store = __atlGetDevStore();
    var cur = __atlFindDevice(store, ep);
    if (!cur) {
      try { await __atlTimeout(Vm.scan(), 8000); } catch (e) {}
      cur = __atlFindDevice(store, ep);
    }
    if (cur && cur.deviceType === Ho.KEYBOARD && __atlNeedsHardRecovery(cur)) {
      var st0 = __atlState.kbRetry[ep];
      await __atlRecoverDevice(cur, (st0 && st0.attempt) || 1, true);
    }
    await __atlReplayAutoSwitch();
  } catch (e) {}
  var st = __atlState.kbRetry[ep];
  if (st && !st.timer) {
    if (st.attempt >= 7) { __atlClearKbFailed(ep); return; }
    var delays = [1500, 3000, 5000, 8000, 12000, 20000, 30000];
    var dly = delays[Math.min(st.attempt, delays.length - 1)];
    st.timer = setTimeout(function () { st.timer = null; st.attempt++; __atlRunKbRetry(ep); }, dly);
  }
}

function __atlClearLocalRetry(ep) {
  if (!ep) return;
  var st = __atlState.localRetry[ep];
  if (st && st.timer) clearTimeout(st.timer);
  delete __atlState.localRetry[ep];
}

function __atlCancelAllLocalRetries() {
  for (var ep in __atlState.localRetry) {
    if (Object.prototype.hasOwnProperty.call(__atlState.localRetry, ep)) __atlClearLocalRetry(ep);
  }
}

function __atlCancelStaleLocalRetries(ctx) {
  var ap = (ctx && ctx.appPath) || '';
  for (var ep in __atlState.localRetry) {
    if (!Object.prototype.hasOwnProperty.call(__atlState.localRetry, ep)) continue;
    var st = __atlState.localRetry[ep];
    if (!st || !ap || st.appPath !== ap) __atlClearLocalRetry(ep);
  }
}

function __atlMarkLocalUnready(d) {
  __atlScheduleLocalRetry(d);
  __atlKickRecovery(600);
}

async function __atlRunLocalRetry(ep) {
  var st = __atlState.localRetry[ep];
  if (!st) return;
  var ctx = __atlState.lastCtx;
  if (!ctx || (ctx.appPath || '') !== (st.appPath || '')) { __atlClearLocalRetry(ep); return; }
  if (st.attempt > 7) { __atlClearLocalRetry(ep); return; }
  try {
    var cur = __atlFindDevice(__atlGetDevStore(), ep);
    if (cur && cur.deviceType === Ho.KEYBOARD && __atlNeedsHardRecovery(cur)) await __atlRecoverDevice(cur, st.attempt, true);
    var gm = __atlGetGameStore();
    if (!gm || gm.isOn === false) { __atlClearLocalRetry(ep); return; }
    var current = false;
    try { current = await f7e.isCurrentApp(ctx); } catch (e) {}
    if (!current) { __atlClearLocalRetry(ep); return; }
    await __atlGameLocal(ctx);
  } catch (e) {}
  var curSt = __atlState.localRetry[ep];
  if (curSt && !curSt.timer) {
    if (curSt.attempt >= 7) { __atlClearLocalRetry(ep); return; }
    var delays = [1500, 3000, 5000, 8000, 12000, 20000];
    var dly = delays[Math.min(curSt.attempt, delays.length - 1)];
    curSt.timer = setTimeout(function () {
      var s = __atlState.localRetry[ep];
      if (s) { s.timer = null; s.attempt++; __atlRunLocalRetry(ep); }
    }, dly);
  }
}

function __atlScheduleLocalRetry(d) {
  if (!d || !d.endpointPath) return;
  var ep = d.endpointPath;
  var st = __atlState.localRetry[ep];
  if (st && st.timer) return;
  var ctx = __atlState.lastCtx;
  var ap = (ctx && ctx.appPath) || '';
  if (!st) st = { attempt: 0, timer: null, appPath: ap };
  else { st.appPath = ap; }
  __atlState.localRetry[ep] = st;
  var delays = [1500, 3000, 5000, 8000, 12000, 20000];
  var dly = delays[Math.min(st.attempt, delays.length - 1)];
  st.timer = setTimeout(function () {
    var s = __atlState.localRetry[ep];
    if (!s) return;
    s.timer = null;
    s.attempt++;
    __atlRunLocalRetry(ep);
  }, dly);
}

function __atlInstallRecoveryHooks() {
  if (window.__atlRecoveryHooks) return;
  window.__atlRecoveryHooks = true;
  try { document.addEventListener('visibilitychange', function () { if (!document.hidden) __atlCheckRecovery(true); }); } catch (e) {}
  try { window.addEventListener('focus', function () { __atlCheckRecovery(true); }); } catch (e) {}
  try {
    var el = window.require && window.require('electron');
    if (el && el.ipcRenderer && typeof el.ipcRenderer.on === 'function') {
      el.ipcRenderer.on('tray-tooltip:refresh', function () { __atlCheckRecovery(true); });
      el.ipcRenderer.on('featch-tary-menu', function () { __atlCheckRecovery(true); });
    }
  } catch (e) {}
  setTimeout(function () { __atlCheckRecovery(true); }, 1200);
  if (!window.__atlRecoveryInterval) window.__atlRecoveryInterval = setInterval(function () { __atlCheckRecovery(false); }, 30000);
}

function __atlBoot() {
  try {
    var app = document.querySelector('#app');
    var pin = app && app.__vue_app__ && app.__vue_app__.config.globalProperties.$pinia;
    if (!pin) return false;
    var gm = pin._s && pin._s.get('gameMode');
    if (!gm) return false;
    if (window.__atlBootDone) return true;
    window.__atlBootDone = true;
    if (gm.isOn) { try { gm.loadGameConfigs(); } catch (e) {} }
    __atlInstallRecoveryHooks();
    return true;
  } catch (e) { return false; }
}

(function () {
  try {
    if (window.__atlRecoveryWrapped) return;
    window.__atlRecoveryWrapped = true;
    var origRefresh = I7e.prototype.refreshDevicesBeforeSwitch;
    I7e.prototype.refreshDevicesBeforeSwitch = async function (e, t, a) {
      try {
        var list = [];
        try { list = this.collectDevicesForSwitch(e) || []; } catch (err) { list = (this.deviceStore && this.deviceStore.devices) || []; }
        var hasKb = false;
        for (var i = 0; i < list.length; i++) if (list[i] && list[i].deviceType === Ho.KEYBOARD) { hasKb = true; break; }
        if (!hasKb) {
          if (Date.now() - __atlRecoveryState.lastScan > 4000) {
            __atlRecoveryState.lastScan = Date.now();
            try { await __atlTimeout(Vm.scan(), 8000); } catch (err) {}
          }
          try { list = (this.deviceStore && this.deviceStore.devices) || list; } catch (err) {}
        }
        for (var j = 0; j < list.length; j++) {
          var d = list[j];
          if (!d || d.deviceType !== Ho.KEYBOARD) continue;
          if (a && !a.has(d.endpointPath)) continue;
          if (!__atlNeedsHardRecovery(d)) continue;
          var epPrev = d.endpointPath;
          var stPrev = __atlRecoveryState.ep[epPrev];
          if (stPrev && Date.now() < stPrev.nextAt) continue;
          var attPrev = (stPrev && stPrev.attempts ? stPrev.attempts : 0) + 1;
          try { await __atlRecoverDevice(d, attPrev, false); } catch (err) {}
          var cur = __atlFindDevice(this.deviceStore, epPrev);
          if (cur && !__atlNeedsHardRecovery(cur)) delete __atlRecoveryState.ep[epPrev];
          else {
            var nowPrev = Date.now();
            __atlRecoveryState.ep[epPrev] = { attempts: attPrev, lastAt: nowPrev, nextAt: nowPrev + Math.max(10000, __atlRecoveryDelay(attPrev)) };
          }
        }
      } catch (err) {}
      return origRefresh.apply(this, arguments);
    };
    var applyTrack = new WeakMap();
    var origSingle = I7e.prototype.applySingleDeviceConfig;
    I7e.prototype.applySingleDeviceConfig = async function (device) {
      var res;
      try { res = await origSingle.apply(this, arguments); }
      catch (err) {
        if (device && device.deviceType === Ho.KEYBOARD) {
          __atlMarkKbFailed(device);
          var tr0 = applyTrack.get(this);
          if (tr0) tr0.add(device.endpointPath);
        }
        throw err;
      }
      if (device && device.deviceType === Ho.KEYBOARD) {
        if (res && res.success) __atlClearKbFailed(device.endpointPath);
        else {
          __atlMarkKbFailed(device);
          var tr = applyTrack.get(this);
          if (tr) tr.add(device.endpointPath);
        }
      }
      return res;
    };
    var origApply = I7e.prototype.applyGameProfileNow;
    I7e.prototype.applyGameProfileNow = async function () {
      var set = new Set();
      applyTrack.set(this, set);
      try {
        var pending = await origApply.apply(this, arguments);
        if (Array.isArray(pending)) {
          set.forEach(function (ep) { if (pending.indexOf(ep) < 0) pending.push(ep); });
        }
        return pending;
      } finally {
        if (applyTrack.get(this) === set) applyTrack.delete(this);
      }
    };
  } catch (e) { console.warn('[ATL] recovery wrapper failed:', e); }
})();

try {
  window.__atlIsDeviceHidden = __atlIsDeviceHidden;
  window.__atlSetDeviceHidden = __atlSetDeviceHidden;
  window.__atlSetUiScale = __atlSetUiScale;
  window.__atlLocal = { run: __atlGameLocal, state: __atlState, find: __atlFindProfile, pick: __atlPick, profiles: __atlProfiles, options: __atlOptions, applyById: __atlApplyById, recovery: __atlRecoveryState, recover: function () { return __atlCheckRecovery(true); } };
  if (!window.__atlBootTimer) {
    window.__atlBootTimer = setInterval(function () { if (__atlBoot()) { clearInterval(window.__atlBootTimer); window.__atlBootTimer = null; } }, 1000);
  }
} catch (e) {}