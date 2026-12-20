var __atlState = { last: {}, busy: false, pending: null, applied: {} };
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
  if (!prof) { console.warn('[ATL] 未找到本地配置:', target); return; }
  var key = prof.id + '|' + target;
  if (__atlState.last[ep] === key) return;
  var res = await ctrl.setCustomConfig(prof.data, function () {});
  if (res && res.result === false) { console.warn('[ATL] 写入失败:', target, res.msg || res); return; }
  __atlState.last[ep] = key;
  __atlAfterApply(prof);
  try { $7({ title: __atlT('configSwitchTitle', '游戏配置切换'), message: __atlT('configApplied', '已应用本地配置：{name}', { name: prof.name }) }); } catch (e) {}
}

async function __atlGameLocal(ctx) {
  if (__atlState.busy) { __atlState.pending = ctx; return; }
  var map = __atlReadMap();
  if (!map) return;
  var target = __atlPick(map, ctx && ctx.appPath);
  if (!target) return;
  var pin;
  try { pin = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia; } catch (e) { return; }
  if (!pin) return;
  var gm = pin._s && pin._s.get('gameMode');
  if (gm && gm.isOn === false) return;
  var devStore;
  try { devStore = vRa(); } catch (e) { return; }
  var devs = (devStore && devStore.devices) || [];
  __atlState.busy = true;
  try {
    for (var i = 0; i < devs.length; i++) {
      try {
        var d = devs[i];
        if (!d || !d.deviceInfo || !d.deviceInfo.isOnline) continue;
        var hid = d.deviceHid;
        if (!hid || hid.isConnected === false) continue;
        var ctrl = hid.getDeviceController ? hid.getDeviceController() : null;
        if (!ctrl || typeof ctrl.setCustomConfig !== 'function') continue;
        if (Ele(ctrl) > 1) continue;
        await __atlApplyTarget(d, target);
      } catch (e) { console.warn('[ATL] apply error:', e); }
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
    return true;
  } catch (e) { return false; }
}

try {
  window.__atlIsDeviceHidden = __atlIsDeviceHidden;
  window.__atlSetDeviceHidden = __atlSetDeviceHidden;
  window.__atlSetUiScale = __atlSetUiScale;
  window.__atlLocal = { run: __atlGameLocal, state: __atlState, find: __atlFindProfile, pick: __atlPick, profiles: __atlProfiles, options: __atlOptions, applyById: __atlApplyById };
  if (!window.__atlBootTimer) {
    window.__atlBootTimer = setInterval(function () { if (__atlBoot()) { clearInterval(window.__atlBootTimer); window.__atlBootTimer = null; } }, 1000);
  }
} catch (e) {}