const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const ROOT = __dirname;
const BACKUP_DIR = path.join(ROOT, 'backup');
function pickInstallDir() {
  if (process.env.ATK_HUB_DIR) return process.env.ATK_HUB_DIR;
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  for (const d of [path.join(pf, 'ATK-LITE'), path.join(pf, 'ATK HUB')]) {
    if (fs.existsSync(path.join(d, 'resources', 'app.asar')) || fs.existsSync(path.join(d, 'ATK-LITE.exe')) || fs.existsSync(path.join(d, 'ATK HUB.exe'))) return d;
  }
  return path.join(pf, 'ATK-LITE');
}
const INSTALL_DIR = pickInstallDir();
const USERDATA_DIR = path.join(process.env.APPDATA || '', 'ATK-HUB');
const CONFIG_PATH = path.join(USERDATA_DIR, 'config.json');
const MAP_PATH = path.join(USERDATA_DIR, 'game-macro-map.json');
const SERVICE_EXE = path.join(INSTALL_DIR, 'resources', 'service', 'atk-hub-service.exe');
const SERVICE_BACKUP = path.join(BACKUP_DIR, 'atk-hub-service.exe.orig');
const SERVICE_SHA_ORIGINAL = '31FF199D191EC3ABB27A3DBAF3FE51C2AB87A02793D7D71E3D103E11417DEB74';
const SERVICE_SHA_V165 = '90F965B22CEA8F067BED6E0421DA9ACE78C16E1EFF0F40B6EF41DAFE28B42009';
const SERVICE_SHA_ROOTFIX = '098B661C6A0CE50A32F9C810C0DC4ACED49BCEE95AC580105D029AC376B9B458';
const SERVICE_ORIGINAL_PATTERN = Buffer.from('85c00f84930000004c89e9ff15', 'hex');
const SERVICE_PATCHED_PATTERN = Buffer.from('85c09090909090904c89e9ff15', 'hex');
const SERVICE_PATCH_OFFSET = 2;
const SERVICE_PATCH_BYTES = Buffer.from('909090909090', 'hex');
const SERVICE_JUMP_OFFSET = 0x411e;
const SERVICE_JUMP_ANCHOR = Buffer.from('4c8b4500448b8d20010000', 'hex');
const SERVICE_JUMP_BYTES = Buffer.from('e96dec0500909090909090', 'hex');
const SERVICE_HELPER_OFFSET = 0x62d90;
const SERVICE_HELPER_PADDING = 112;
const SERVICE_HELPER_BYTES = Buffer.from('574881ec9800000031c04889e7b912000000f348abc744241000300000488b8d88000000ff15660b000031c931d2ff15640a0000488985880000004889c1ba090000004989e041b990000000ff153e0a00004881c4980000005f4c8b4500448b8d20010000e92f13faff', 'hex');
const SERVICE_TEXT_VSIZE_OFFSET = 0x208;
const SERVICE_TEXT_VSIZE_OLD = 0x62990;
const SERVICE_TEXT_VSIZE_NEW = 0x62a00;
const LOCAL_HELPER_FILE = path.join(ROOT, 'atk-hub-local-config.js');

const OLD_ANCHOR = 'var e;return!(null===(e=cRa.currentRoute.value)||void 0===e||null===(e=e.fullPath)||void 0===e?void 0:e.includes("/device/"))}';
const OLD_HEAD = 'l=()=>{';
const NEW_BODY = 'l=()=>!0';
const PATCHED_MARK = 'l=()=>!0,r=new p7e(';
const HOOK_ANCHOR = '(null==i?void 0:i.context)&&(h(i.result),';
const HOOK_REPLACED = '(null==i?void 0:i.context)&&(function(){try{__atlGameLocal(i.context)}catch(e){}}(),h(i.result),';
const HELPER_MARK = 'var __atlState';
const FILTER_ANCHOR = 'a.devices.filter(e=>Ele(e.deviceHid.getDeviceController())>1||e.deviceType===Ho.HEADSET)';
const FILTER_REPLACED = 'a.devices.filter(e=>!window.__atlIsDeviceHidden(_7e(e))&&(Ele(e.deviceHid.getDeviceController())>0||e.deviceType===Ho.HEADSET))';
const OPT_ANCHOR = 'HXt={getOptions:async(e,t)=>{const a=e.deviceHid.getDeviceController(),n=Ele(a);if(n>0){let e=[];if(a instanceof $g)try{const{data:t}=await a.readAllProfileNames();e=t||[]}catch{}return Array.from({length:n},(a,n)=>({label:e[n]||t(sa.onboardConfiguration)+(n+1),value:n,event:!0}))}return[]},getIcon:()=>"config-keyboard"}';
const OPT_REPLACED = 'HXt={getOptions:async(e,t)=>{const a=e.deviceHid.getDeviceController(),n=Ele(a);let lu=[];if(n>0){let lr=[];if(a instanceof $g)try{const{data:lo}=await a.readAllProfileNames();lr=lo||[]}catch{}lu=Array.from({length:n},(a,n)=>({label:lr[n]||t(sa.onboardConfiguration)+(n+1),value:n,event:!0}))}try{const lx=await window.__atlLocal.options(e);if(lx&&lx.length)lu=lx.concat(lu)}catch(le){}return lu},getIcon:()=>"config-keyboard"}';
const APPLY_ANCHOR = 'if(t.deviceType!==Ho.HEADSET){const n="function"==typeof d.getProfile?await d.getProfile():void 0;';
const APPLY_REPLACED = 'if(t.deviceType!==Ho.HEADSET){if(typeof c==="number"&&c>=100000){if(!(await i.validate()))return{success:!0,deviceName:r,applied:!1};o(),y7e(t.endpointPath);try{await window.__atlLocal.applyById(d,c-100000,t)}catch(s){throw b7e(t.endpointPath),e._currentAppliedConfigs.delete(a),s}return e._currentAppliedConfigs.set(a,c),{success:!0,deviceName:r,applied:!0}}const n="function"==typeof d.getProfile?await d.getProfile():void 0;';
const TASKS_ANCHOR = 'for(const o of e){const e=this.findDeviceForStoredId(o.deviceId,t);e&&!i.has(e.endpointPath)&&(i.add(e.endpointPath),n.push({device:e,deviceId:_7e(e),configs:[o]}))}';
const TASKS_REPLACED = 'for(const o of e){const v=o&&o.deviceId?String(o.deviceId).split("-")[0]:"";if(v&&i.has("v:"+v))continue;let dv=null;for(const x of t){if(!(C7e(x,o.deviceId)||(o.deviceType===Ho.KEYBOARD&&x.deviceType===Ho.KEYBOARD&&String(x.vendorId)===v)))continue;if(!dv)dv=x;if(x.deviceInfo&&x.deviceInfo.isOnline){dv=x;break}}if(dv&&!i.has(dv.endpointPath)){i.add(dv.endpointPath);if(v)i.add("v:"+v);n.push({device:dv,deviceId:_7e(dv),configs:[o]})}}';

const UI_THEME_STUB_ROUTE = '{path:"/themeset",component:{render:()=>null},name:"Themeset",meta:{titleKey:"themeSet.personalizationTitle"}},';
const ATK_REPO_URL = 'https://github.com/CHTTSWIT/ATK-LITE';
const ATK_LITE_VERSION = '1.6.8';
const ATK_LITE_UPD_CHANGELOG = {
  '1.6.8': {
    'zh-CN': '1. 修复启动时获取设备版本失败并输出 TypeError 日志的问题.\n2. 修复接收器模式获取接收器版本失败并输出 Method not implemented 日志的问题.\n3. 修复有线与 2.4G 接收器设备同时连接时,应用本地配置报数组越界错误的问题.',
    'zh-TW': '1. 修復啟動時取得裝置版本失敗並輸出 TypeError 日誌的問題.\n2. 修復接收器模式取得接收器版本失敗並輸出 Method not implemented 日誌的問題.\n3. 修復有線與 2.4G 接收器裝置同時連線時,套用本地設定報陣列越界錯誤的問題.',
    'en-us': '1. Fixed a TypeError logged when reading the device version at startup.\n2. Fixed a Method not implemented error logged when reading the receiver version in receiver mode.\n3. Fixed an array out-of-bounds error when applying a local profile while wired and 2.4G receiver devices are connected at the same time.'
  },
  '1.6.7': {
    'zh-CN': '1. 修复接收器模式电量信息不完整时, 设备恢复机制重复触发并反复输出错误日志的问题.\n2. 修复进入设置页时初始化异常并抛出 Vue TypeError 的问题.',
    'zh-TW': '1. 修復接收器模式電量資訊不完整時, 裝置恢復機制重複觸發並反覆輸出錯誤日誌的問題.\n2. 修復進入設定頁時初始化異常並拋出 Vue TypeError 的問題.',
    'en-us': '1. Fixed an issue where the device recovery mechanism repeatedly triggered and logged errors when receiver mode battery information was incomplete.\n2. Fixed an initialization error that threw a Vue TypeError when opening the settings page.'
  },
  '1.6.6': {
    'zh-CN': '1. 修复后台服务跨用户会话复用旧 Job 对象, 导致 AssignProcessToJobObject failed (Win32 error 5) 且桌面代理无法启动的问题.\n2. 在启动桌面代理前自动重建 Job 对象, 从根源避免跨用户会话绑定失败.',
    'zh-TW': '1. 修復背景服務跨使用者工作階段重複使用舊 Job 物件, 導致 AssignProcessToJobObject failed (Win32 error 5) 且桌面代理程式無法啟動的問題.\n2. 在啟動桌面代理程式前自動重建 Job 物件, 從根源避免跨使用者工作階段繫結失敗.',
    'en-us': '1. Fixed the background service reusing an old Job object across user sessions, which caused repeated AssignProcessToJobObject failed (Win32 error 5) errors and prevented the desktop agent from starting.\n2. Rebuilds the Job object before launching the desktop agent to prevent cross-session binding failures at the root.'
  },
  '1.6.5': {
    'zh-CN': '1. 修复后台服务在绑定桌面代理进程失败时反复报 AssignProcessToJobObject failed (Win32 error 5) 并导致桌面代理无法启动的问题.\n2. 优化后台服务启动流程,绑定失败时继续启动桌面代理,不再终止进程或循环重试.',
    'zh-TW': '1. 修復背景服務在綁定桌面代理程序失敗時反覆報 AssignProcessToJobObject failed (Win32 error 5) 並導致桌面代理無法啟動的問題.\n2. 最佳化背景服務啟動流程,綁定失敗時繼續啟動桌面代理,不再終止程序或循環重試.',
    'en-us': '1. Fixed repeated AssignProcessToJobObject failed (Win32 error 5) errors when the background service failed to bind the desktop agent, which prevented the desktop agent from starting.\n2. Improved the background service startup flow so the desktop agent continues starting when Job binding fails, without terminating the process or retrying in a loop.'
  },
  '1.6.4': {
    'zh-CN': '1. 修复启动时更新检查残留导致的 app.log 报错.\n2. 优化登录计划任务设置, 支持在电池供电时启动.\n3. 优化 service.log 日志维护, 安装与更新时清理旧日志并自动清理重复报错.',
    'zh-TW': '1. 修復啟動時更新檢查殘留導致的 app.log 報錯.\n2. 優化登入工作排程設定, 支援在電池供電時啟動.\n3. 優化 service.log 日誌維護, 安裝與更新時清理舊日誌並自動清理重複報錯.',
    'en-us': '1. Fixed an app.log error caused by a leftover update check at startup.\n2. Improved the logon scheduled task settings to allow startup on battery power.\n3. Improved service.log maintenance by cleaning old logs during installation and updates and automatically removing repeated errors.'
  },
  '1.6.3': {
    'zh-CN': '1. 修复自启动服务未启动或未拉起程序时,开机自启动失效的问题.\n2. 安装与更新时更可靠地停止并重建自启动服务.',
    'zh-TW': '1. 修復自啟動服務未啟動或未拉起程式時,開機自啟動失效的問題.\n2. 安裝與更新時更可靠地停止並重建自啟動服務.',
    'en-us': '1. Fixed auto-start failures when the startup service did not start or launch the application.\n2. Improved stopping and rebuilding of the startup service during installation and updates.'
  },
  '1.6.2': {
    'zh-CN': '1. 修复特殊情况下,开机自启动功能失效的错误.',
    'zh-TW': '1. 修復特殊情況下,開機自啟動功能失效的錯誤.',
    'en-us': '1. Fixed an issue where auto-start could fail in special cases.'
  },
  '1.6.1': {
    'zh-CN': '1. 任务栏电量图标右键唤出的托盘菜单同步 UI 缩放比例,修复菜单显示过大的问题.\n2. 修复托盘菜单仍显示打开ATK HUB的问题,统一改为项目名称 ATK-LITE.',
    'zh-TW': '1. 工作列電量圖示右鍵喚出的托盤選單同步 UI 縮放比例,修復選單顯示過大的問題.\n2. 修復托盤選單仍顯示開啟ATK HUB的問題,統一改為專案名稱 ATK-LITE.',
    'en-us': '1. Synced the tray menu opened by right-clicking the taskbar battery icon with the UI scale setting, fixing the oversized menu.\n2. Changed the tray menu label Open ATK HUB to the project name ATK-LITE.'
  },
  '1.6.0': {
    'zh-CN': '1. 启用任务栏设备电量显示并隐藏托盘图标后,支持通过右键任务栏电量图标唤起与托盘图标一致的原生右键菜单.\n2. 修复开机后键盘设备有概率无法自动激活,导致接收器模式无电量显示且配置自动切换不生效的问题.\n3. 新增键盘设备自动恢复机制,设备未就绪时自动重连并刷新在线状态与电量信息.\n4. 自动切换与本地映射配置支持键盘失败重试,设备恢复或鼠标活动后自动补切.\n5. 安装与更新时自动清理旧版应用名称缓存与日志缓存.\n6. 版本号统一为 ATK-LITE V1.6.0.',
    'zh-TW': '1. 啟用工作列裝置電量顯示並隱藏托盤圖示後,支援透過右鍵工作列電量圖示喚起與托盤圖示一致的原生右鍵選單.\n2. 修復開機後鍵盤裝置有機率無法自動啟用,導致接收器模式無電量顯示且設定自動切換不生效的問題.\n3. 新增鍵盤裝置自動恢復機制,裝置未就緒時自動重連並刷新線上狀態與電量資訊.\n4. 自動切換與本地映射設定支援鍵盤失敗重試,裝置恢復或滑鼠活動後自動補切.\n5. 安裝與更新時自動清理舊版應用名稱快取與日誌快取.\n6. 版本號統一為 ATK-LITE V1.6.0.',
    'en-us': '1. When taskbar device battery display is enabled and the tray icon is hidden, the taskbar battery icon supports opening the same native context menu as the tray icon via right-click.\n2. Fixed an issue where keyboard devices could fail to activate after startup, causing receiver mode to show no battery level and preventing auto profile switching.\n3. Added an automatic keyboard device recovery mechanism to reconnect and refresh online status and battery information when the device is not ready.\n4. Added keyboard retry support for auto switching and local profile mappings, with automatic re-application after device recovery or mouse activity.\n5. Added automatic cleanup of legacy app name cache and log cache during installation and updates.\n6. Unified version display as ATK-LITE V1.6.0.'
  },
  'Beta 1.0': {
    'zh-CN': '1. 修复开机后键盘设备有概率无法自动激活,导致接收器模式无电量显示且配置自动切换不生效的问题.\n2. 新增键盘设备自动恢复机制,设备未就绪时自动重连并刷新在线状态与电量信息.\n3. 自动切换与本地映射配置支持键盘失败重试,设备恢复或鼠标活动后自动补切.',
    'zh-TW': '1. 修復開機後鍵盤裝置有機率無法自動啟用,導致接收器模式無電量顯示且設定自動切換不生效的問題.\n2. 新增鍵盤裝置自動恢復機制,裝置未就緒時自動重連並刷新線上狀態與電量資訊.\n3. 自動切換與本地映射設定支援鍵盤失敗重試,裝置恢復或滑鼠活動後自動補切.',
    'en-us': '1. Fixed an issue where keyboard devices could fail to activate after startup, causing receiver mode to show no battery level and preventing auto profile switching.\n2. Added an automatic keyboard device recovery mechanism to reconnect and refresh online status and battery information when the device is not ready.\n3. Added keyboard retry support for auto switching and local profile mappings, with automatic re-application after device recovery or mouse activity.'
  },
  '1.5.6': {
    'zh-CN': '1. 修复 UI 缩放 55%, 65%, 75%, 85%, 95%, 100% 下, 在简体中文, 繁體中文和 English 之间切换后分段控件图标与选中指示条错位的问题\n2. 修复任务栏右键菜单与任务管理器仍显示 ATK-LITE V1.0.0 的问题, 版本号统一为 ATK-LITE V1.5.6\n3. 安装与更新时自动清理旧版应用名称缓存与日志缓存.',
    'zh-TW': '1. 修復 UI 縮放 55%, 65%, 75%, 85%, 95%, 100% 下, 在簡體中文, 繁體中文和 English 之間切換後分段控件圖示與選中指示條錯位的問題\n2. 修復工作列右鍵選單與工作管理員仍顯示 ATK-LITE V1.0.0 的問題, 版本號統一為 ATK-LITE V1.5.6\n3. 安裝與更新時自動清理舊版應用名稱快取與日誌快取.',
    'en-us': '1. Fixed segmented control icon and selected indicator misalignment after switching among Simplified Chinese, Traditional Chinese, and English at UI scales 55%, 65%, 75%, 85%, 95%, and 100%\n2. Fixed the taskbar context menu and Task Manager still showing ATK-LITE V1.0.0; version metadata is now unified as ATK-LITE V1.5.6\n3. Added automatic cleanup of legacy app name cache and log cache during installation and updates.'
  },
  '1.5.5': {
    'zh-CN': '1、安装向导支持简体中文、繁體中文和 English 显示语言切换与语言包提醒\n2、新增任务栏电量显示时隐藏托盘 ATK-LITE 图标，默认开启\n3、发现新版本改为检测 ATK-LITE 项目 GitHub Release 并展示更新日志\n4、新增 UI 缩放与窗口尺寸位置保存，支持手动拖拽缩小窗口\n5、精简软件本体并移除广告、埋点与 ATK HUB 自带更新检测',
    'zh-TW': '1、安裝精靈支援簡體中文、繁體中文和 English 顯示語言切換與語言包提醒\n2、新增工作列電量顯示時隱藏托盤 ATK-LITE 圖示，預設開啟\n3、發現新版本改為檢測 ATK-LITE 專案 GitHub Release 並顯示更新日誌\n4、新增 UI 縮放與視窗尺寸位置儲存，支援手動拖曳縮小視窗\n5、精簡軟體本體並移除廣告、埋點與 ATK HUB 自帶更新檢測',
    'en-us': '1. Installer supports Simplified Chinese, Traditional Chinese, and English display language selection and language pack warning\n2. Added option to hide the ATK-LITE tray icon when taskbar battery display is enabled, enabled by default\n3. Changed update checks to the ATK-LITE GitHub Release with release notes\n4. Added UI scaling, window size and position persistence, and manual drag-to-shrink resizing\n5. Streamlined the app and removed ads, analytics, and ATK HUB built-in update checks'
  }
};
const ATK_LITE_UPDATE_FN = `async function iD(){try{
const __atlCur=${JSON.stringify(ATK_LITE_VERSION)};
if(/^beta/i.test(__atlCur))return;
const __atlLogs=${JSON.stringify(ATK_LITE_UPD_CHANGELOG)};
const __atlRepo="CHTTSWIT/ATK-LITE";
const __atlRes=await fetch("https://api.github.com/repos/"+__atlRepo+"/releases/latest",{headers:{Accept:"application/vnd.github+json"},cache:"no-store"});
if(!__atlRes||!__atlRes.ok)return;
const __atlData=await __atlRes.json();
const __atlTag=String(__atlData&&__atlData.tag_name||"").trim().replace(/^v/i,"");
if(!__atlTag)return;
const __atlParts=function(v){return String(v).split(".").map(function(n){return parseInt(n,10)||0})};
const __atlNew=__atlParts(__atlTag),__atlNow=__atlParts(__atlCur);
let __atlNewer=false;
for(let __atlI=0;__atlI<Math.max(__atlNew.length,__atlNow.length);__atlI++){const __atlA=__atlNew[__atlI]||0,__atlB=__atlNow[__atlI]||0;if(__atlA>__atlB){__atlNewer=true;break}if(__atlA<__atlB)break}
if(!__atlNewer)return;
let __atlLocale="zh-CN";try{__atlLocale=localStorage.getItem("__locale")||"zh-CN"}catch(__atlE){}
const __atlLang=__atlLocale==="en-us"?"en-us":(__atlLocale==="zh-TW"?"zh-TW":"zh-CN");
let __atlLog="";
if(__atlLogs[__atlTag]&&__atlLogs[__atlTag][__atlLang])__atlLog=__atlLogs[__atlTag][__atlLang];
if(!__atlLog&&__atlLogs[__atlTag]&&__atlLogs[__atlTag]["zh-CN"])__atlLog=__atlLogs[__atlTag]["zh-CN"];
if(!__atlLog){
const __atlLines=String(__atlData.body||"").split(/\\r?\\n/);
let __atlStart=0;
if(__atlLang==="en-us"){const __atlSep=__atlLines.findIndex(function(x){return x.trim()==="---"});if(__atlSep>=0)__atlStart=__atlSep+1}
const __atlItems=[];
for(let __atlJ=__atlStart;__atlJ<__atlLines.length;__atlJ++){
const __atlLn=__atlLines[__atlJ].trim();
if(__atlLang!=="en-us"&&__atlLn==="---")break;
if(__atlLn.indexOf("- ")!==0)continue;
__atlItems.push(__atlLn.slice(2).trim());
if(__atlItems.length>=6)break
}
if(__atlLang==="en-us")__atlLog=__atlItems.map(function(x,__atlK){return (__atlK+1)+". "+x}).join("\\n");
else __atlLog=__atlItems.map(function(x,__atlK){return (__atlK+1)+"、"+x}).join("\\n")
}
let __atlDl=__atlData.html_url||("https://github.com/"+__atlRepo+"/releases/tag/v"+__atlTag);
try{const __atlAssets=Array.isArray(__atlData.assets)?__atlData.assets:[];const __atlAsset=__atlAssets.find(function(x){return x&&x.name==="ATK-LITE-Setup.exe"})||__atlAssets.find(function(x){return x&&/setup.*\\.exe$/i.test(x.name||"")});if(__atlAsset&&__atlAsset.browser_download_url)__atlDl=__atlAsset.browser_download_url}catch(__atlE2){}
return {version:__atlTag,appVersion:"",description:__atlLog,downloadPath:__atlDl}
}catch(__atlErr){return}}`;
const COPYRIGHT_LINK_V1 = 've("div",G3t,[ve("a",{href:"' + ATK_REPO_URL + '",target:"_blank",rel:"noopener noreferrer",style:{color:"inherit",textDecoration:"underline",cursor:"pointer"},onClick:t=>{t.preventDefault(),window.open("' + ATK_REPO_URL + '")}},j("' + ATK_REPO_URL + '"),1)],1)';
const COPYRIGHT_LINK = 've("div",G3t,[ve("a",{href:"' + ATK_REPO_URL + '",target:"_blank",rel:"noopener noreferrer",title:"' + ATK_REPO_URL + '",style:{color:"inherit",textDecoration:"underline",cursor:"pointer"},onClick:t=>{t.preventDefault(),window.open("' + ATK_REPO_URL + '")}},j(m(t)("atkLite.repoLink")),1)])';
const CONFIG_MINLEN_OLD = 'enforceMaxLength:!0,minLength:3,maxLength:16';
const CONFIG_MINLEN_NEW = 'enforceMaxLength:!0,minLength:1,maxLength:16';
const FONT_FIX = [
  ['const Ze=(0,kp.debounce)(()=>{var e;W.value&&(W.value.style.fontSize=(h.deviceCount>3?20:28)+"px",UQt(W.value,{maxWidth:(null===(e=W.value.parentElement)||void 0===e?void 0:e.clientWidth)-32||0,maxFontSize:h.deviceCount>3?20:28,maxHeight:30}))},300);async function Qe(){', 'const Ze=()=>{var e;W.value&&(W.value.style.transition="none",W.value.style.fontSize=(h.deviceCount>3?20:28)+"px",UQt(W.value,{maxWidth:(null===(e=W.value.parentElement)||void 0===e?void 0:e.clientWidth)-32||0,maxFontSize:h.deviceCount>3?20:28,maxHeight:30}))};async function Qe(){', 'const Ze=()=>{var e;W.value&&(W.value.style.transition="none",W.value.style.fontSize=(h.deviceCount>3?20:28)+"px"'],
  ['ge(async()=>{R(),window.addEventListener("atk-via-json-cache-changed",R),await async function(){if(b.value||!f)return;', 'ge(async()=>{R(),Ze(),window.addEventListener("atk-via-json-cache-changed",R),await async function(){if(b.value||!f)return;', 'ge(async()=>{R(),Ze(),window.addEventListener("atk-via-json-cache-changed",R)'],
  ['}(),setTimeout(()=>{Ze()},300)}),be(()=>{window.removeEventListener("atk-via-json-cache-changed",R),$.value&&$.value.hide()})', '}()}),be(()=>{window.removeEventListener("atk-via-json-cache-changed",R),$.value&&$.value.hide()})', '}()}),be(()=>{window.removeEventListener("atk-via-json-cache-changed",R),$.value&&$.value.hide()})']
];
const UI_EXTRA = [
  ['EXt=async e=>Ud.get(`${Ra}/v1/exploration-center/external`,{headers:{"Accept-Language":e}}).then(e=>e.data).catch(e=>e.response.data)', 'EXt=async e=>null', 'EXt=async e=>null'],
  ['LXt=async e=>Ud.get(`${di}/v1/hub/home-ad/list`,{headers:{"Accept-Language":e}}).then(e=>e.data).catch(e=>{var t;return null==e||null===(t=e.response)||void 0===t?void 0:t.data})', 'LXt=async e=>null', 'LXt=async e=>null'],
  ['A=we(()=>[{routeName:"HoopsPet",titleKey:"hoopsPet.title",available:!n.value&&"win32"===uo()},{routeName:"AbyFriend",titleKey:"abyFriend.title",available:!n.value&&"win32"===uo()},{routeName:"WoodenFish",titleKey:"woodenFish.title",available:!n.value},{routeName:"MusicScoreTool",titleKey:"musicScore.title",available:!n.value}].filter(e=>e.available))', 'A=we(()=>[])', 'A=we(()=>[])'],
  [',Z(v,{href:"#Help",onClick:a[7]||(a[7]=ni(e=>Ge("Help"),["prevent"]))},{default:Ee(()=>[Q(j(m(t)(m(li).help)),1)]),_:1})', '', ''],
  [',Z(G7,{id:"Help",header:m(t)(m(li).help),blur:""},{default:Ee(()=>[ve("div",V3t,[(Se(!0),pe(Ie,null,fe(he.value,e=>(Se(),Fe(Xv,{class:"help",onClick:e.trigger},{default:Ee(()=>[Q(j(m(t)(e.title)),1)]),_:2},1032,["onClick"]))),256))])]),_:1},8,["header"])', '', ''],
  ['ve("div",W3t,[ve("div",{class:"link",onClick:Ze},j(m(t)("ATK")),1),ve("div",{class:"link",onClick:q},j(m(t)("historicalVersions")),1),n.value?Ne("",!0):(Se(),pe("div",{key:0,class:"link",onClick:Qe},j(m(t)("errorLog")),1)),(Se(),pe("div",{key:1,class:"link",onClick:a[13]||(a[13]=e=>B.value=!0)},j(m(t)("driverRating.entry")),1))])', 've("div",W3t,[])', 've("div",W3t,[])'],
  ['le=y([{title:li.exploreCenterPush,selected:!0,name:"exploreCenterPush",subTitle:li.exploreCenterPushHelp}])', 'le=y([])', 'le=y([])'],
  ['ve("div",A2t,[w.value?', 've("div",A2t,[0?', 've("div",A2t,[0?'],
  ['start(){!this.timer&&this.config.enabled&&(this.stopped=!1,this.timer=setInterval(()=>{this.flush()},this.config.flushMs||5e3),this.flush())}', 'start(){}', 'start(){}'],
  ['async persist(e,t,a){if(!this.config.enabled||this.stopped)return!1;', 'async persist(e,t,a){return!1;', 'async persist(e,t,a){return!1;'],
  ['{path:"/themeset",component:m6t,name:"Themeset",meta:{titleKey:"themeSet.personalizationTitle"}},', '', ''],
  ['Themeset:"theme",', '', ''],
  ['"/themeset":"theme_wallpaper_setting",', '', ''],
  ['V4t as d,', '', ''],
  ['U4t as f,', '', ''],
  ['O4t as p,', '', ''],
  ['tQ as at,', '', ''],
  ['eQ as ot,', '', ''],
  ['nQ as it,', '', ''],
  ['function fRe(e,t){if(Number.isFinite(t)&&!(t<=0))try{localStorage.setItem(`${hRe}${e}`,String(pRe(e)+t))}catch{}}', 'function fRe(e,t){}', 'function fRe(e,t){}'],
  ['loadConfig:function(a=!1){return e||(', 'loadConfig:function(a=!1){return Promise.resolve();e||(', 'loadConfig:function(a=!1){return Promise.resolve();'],
  ['n=oR({interval:1e3}),i=we(()=>rR(n.value)),o=we(()=>sR(n.value))', 'n=oR({interval:2147483647}),i=we(()=>rR(n.value)),o=we(()=>sR(n.value))', 'n=oR({interval:2147483647})'],
  [',{persist:{pick:["dailyUsage"]}});', ');', ''],
  ['function v(e){return l.value&&Object.hasOwn(a.value.eggs,e)&&a.value.eggs[e].enabled}', 'function v(e){return!1}', 'function v(e){return!1}'],
  ['"PcScriptPage"===e.name?lp().catch(e=>console.error("[pc-script] stylesheet load failed",e)):"PcScriptPage"===t.name&&rp();', '', ''],
  ['(null===(i=m(s).appConfig)||void 0===i?void 0:i.questionnaireConfig)?(Se(),pe("div",{key:0,class:"survey-entry"', '!1?(Se(),pe("div",{key:0,class:"survey-entry"', '!1?(Se(),pe("div",{key:0,class:"survey-entry"'],
  ['_e=()=>{var e;if(b("survey-click"),null===(e=s.appConfig)', '_e=()=>{return;var e;if(b("survey-click"),null===(e=s.appConfig)', '_e=()=>{return;var e;if(b("survey-click")'],
  ['ve("div",kre,[S.value?Ne("",!0):(Se(),pe("div",{key:0,class:"flex-1 flex items-center gap-[6px] cursor-pointer",onClick:Re},[Z(Yn,{class:"text-[--color-text-hint-60]",name:"v3-common-feedback"}),ve("div",xre,j(m(a)(m(Hn).bugFeedback)),1)])),ve("button"', 've("div",kre,[S.value?Ne("",!0):Ne("",!0),ve("button"', 've("div",kre,[S.value?Ne("",!0):Ne("",!0),ve("button"'],
  ['}}),Roe=Tn(Doe,[["__scopeId","data-v-23e55b08"]]);', '}}),Roe={render:()=>null};', '}}),Roe={render:()=>null};'],
  ['Re=async()=>{if(c.accessToken)await Ue(),v.value=!0;else try{', 'Re=async()=>{return;if(c.accessToken)await Ue(),v.value=!0;else try{', 'Re=async()=>{return;if(c.accessToken)'],
  ['Z(v,{href:"#FirmwareTools",onClick:a[5]||(a[5]=ni(e=>Ge("FirmwareTools"),["prevent"]))},{default:Ee(()=>[Q(j(m(t)(m(li).firmwareTools)),1)]),_:1}),', '', ''],
  ['super(e?jbe:dke,"device-upgrade-module")}static create(){return new e}static createV2(){return new e(!0)}syncShow(e){return super.syncShow(e)}}', 'super(e?jbe:dke,"device-upgrade-module")}static create(){return new e}static createV2(){return new e(!0)}syncShow(e){return Promise.resolve(!1)}}', 'super(e?jbe:dke,"device-upgrade-module")}static create(){return new e}static createV2(){return new e(!0)}syncShow(e){return Promise.resolve(!1)}}'],
  ['super(Sge,"multiple-devices-upgrade-module")}static create(){return new e}syncShow(e){return super.syncShow(e)}}', 'super(Sge,"multiple-devices-upgrade-module")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}', 'super(Sge,"multiple-devices-upgrade-module")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}'],
  ['super(yKt,"mouse-model-correction")}static create(){return new e}}', 'super(yKt,"mouse-model-correction")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}', 'super(yKt,"mouse-model-correction")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}'],
  ['super(ZKt,"mouse-pair")}static create(){return new e}syncShow(e){return super.syncShow(e)}}', 'super(ZKt,"mouse-pair")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}', 'super(ZKt,"mouse-pair")}static create(){return new e}syncShow(e){return Promise.resolve(!1)}}'],
  ['super(dNt,e.qualifiedName)}static create(){return new e}static isExist(){return super.isExist(this.qualifiedName)}syncShow(e){return super.syncShow(e)}}', 'super(dNt,e.qualifiedName)}static create(){return new e}static isExist(){return super.isExist(this.qualifiedName)}syncShow(e){return Promise.resolve(!1)}}', 'super(dNt,e.qualifiedName)}static create(){return new e}static isExist(){return super.isExist(this.qualifiedName)}syncShow(e){return Promise.resolve(!1)}}'],
  ['enter:async function(){l.value=!0;', 'enter:async function(){return;l.value=!0;', 'enter:async function(){return;l.value=!0;'],
  ['Promise.all([e(`${t}demo/rs6.json`,4252),e(`${t}demo/hex80.json`,4471)])', 'Promise.all([])', 'Promise.all([])'],
  ['e.path===m("default")?(Se(),Fe(Yn,{key:0,name:"v3-game-pre-defaultIcon",class:"size-8 text-[--color-text-hint-60]"})):(Se(),pe("img",{key:1,src:e.icon,alt:"",class:"size-8 rounded-full",draggable:"false"},null,8,oZt))', '(e.path===m("default")||!e.icon)?(Se(),Fe(Yn,{key:0,name:"v3-game-pre-defaultIcon",class:"size-8 text-[--color-text-hint-60]"})):(Se(),pe("img",{key:1,src:e.icon,alt:"",class:"size-8 rounded-lg object-contain",draggable:"false",onError:t=>{e.icon="",t.target.style.visibility="hidden"}},null,40,oZt))', 'e.path===m("default")||!e.icon'],
  ['ve("img",{src:e.icon,alt:e.name,class:"h-8 w-8 object-contain",draggable:"false"},null,8,W9e)', 'e.icon?(Se(),pe("img",{key:0,src:e.icon,alt:e.name,class:"h-8 w-8 object-contain",draggable:"false",onError:t=>{e.icon="",t.target.style.visibility="hidden"}},null,40,W9e)):(Se(),pe("span",{key:1,class:"flex h-8 w-8 items-center justify-center"},[Z(o,{name:"v3-game-pre-defaultIcon",class:"size-5 text-[var(--color-text-hint-60)]"})]))', 'v3-game-pre-defaultIcon",class:"size-5'],
  ['w=async(e=!0)=>{var t;const a=(await n.getAllLinkValues()).filter(e=>e.path!==c7e);null===(t=g.value)||void 0===t||t.open(a,e)}', 'w=async(e=!0)=>{var t;const a=(await n.getAllLinkValues()).filter(e=>e.path!==c7e),__atlIconSync={v:!1};await Promise.all(a.map(async e=>{if((!e.icon||2!==e.iconFix)&&e.path!=="default"){try{const r=await Zi("gameEngine_getAppInfo",{filePath:e.path});if(r&&r.success&&r.data&&r.data.icon){e.icon=r.data.icon,e.iconFix=2;await n.setApp(e.path,e);__atlIconSync.v=!0}}catch(q){}}}));__atlIconSync.v&&await u();null===(t=g.value)||void 0===t||t.open(a,e)}', '__atlIconSync'],
  ['return{path:e.path,name:e.name,modifyName:e.modifyName,icon:e.icon,extension:e.extension,devices:a}}', 'return{path:e.path,name:e.name,modifyName:e.modifyName,remark:(e.remark||"").trim()||((e.modifyName&&e.modifyName!==e.name&&e.modifyName!==e.name+".exe")?e.modifyName.trim():""),icon:e.icon,extension:e.extension,devices:a}}', 'remark:(e.remark||"").trim()||'],
  ['renameLinkedApp:async e=>{const t=(await n.getAllLinkValues()).filter(e=>e.path!==c7e).find(t=>t.path===e.path);t&&(t.modifyName=e.modifyName,await n.setApp(t.path,t))}', 'renameLinkedApp:async e=>{const t=(await n.getAllLinkValues()).filter(e=>e.path!==c7e).find(t=>t.path===e.path);if(t){const r=String(e.remark==null?"":e.remark).trim();t.remark=r,t.modifyName=r||void 0,await n.setApp(t.path,t)}}', 't.remark=r,t.modifyName=r||void 0'],
  ['e.path!==m("default")&&m(r)===e.path?(Se(),Fe(bF,{key:0,modelValue:e.modifyName,"onUpdate:modelValue":t=>e.modifyName=t,placeholder:e.name,size:"small",style:{width:"100px"},onChange:t=>k(e)},null,8,["modelValue","onUpdate:modelValue","placeholder","onChange"])):(Se(),Fe(vE,{key:1,content:m(t)(e.modifyName||e.name),placement:"bottom","popper-class":"no-border-tooltip-shadow"},{default:Ee(()=>[Z(i,{text:e.modifyName||e.name,class:"max-w-[7em] overflow-hidden text-ellipsis whitespace-nowrap leading-relaxed"},null,8,["text"])]),_:2},1032,["content"])),e.path!==m("default")&&m(r)!==e.path?(Se(),Fe(Yn,{key:2,name:"v3-common-edit",class:"w-[12px] h-[12px] cursor-pointer",onClick:t=>(e=>{r.value=r.value===e?"":e})(e.path)},null,8,["onClick"])):Ne("",!0)', 'e.path!==m("default")&&m(r)===e.path?(Se(),Fe(bF,{key:0,modelValue:e.remark,"onUpdate:modelValue":t=>e.remark=t,placeholder:"输入备注名",size:"small",style:{width:"112px"},onChange:t=>k(e)},null,8,["modelValue","onUpdate:modelValue","placeholder","onChange"])):(Se(),Fe(vE,{key:1,content:m(t)(e.remark||e.name),placement:"bottom","popper-class":"no-border-tooltip-shadow"},{default:Ee(()=>[Z(i,{text:e.remark||e.name,class:"max-w-[6em] overflow-hidden text-ellipsis whitespace-nowrap leading-relaxed"},null,8,["text"])]),_:2},1032,["content"])),e.path!==m("default")&&m(r)!==e.path?(Se(),pe("button",{key:2,type:"button",title:"设置备注名",class:"shrink-0 rounded border border-[var(--color-border-primary-16)] px-1 py-0.5 text-[10px] leading-none text-[var(--color-text-hint-60)] hover:text-[var(--color-text-head-100)]",onClick:t=>(e=>{r.value=r.value===e?"":e})(e.path)},[ve("span",null,"备注")],8,["onClick"])):Ne("",!0)', 'm(t)("atkLite.remarkTitle")'],
  ['let c=e.length>0?e[0].name:T7e.t(Qn.default);if(e.length>0){const t=(await S7e.getAllLinkValues()).find(t=>t.path===e[0].path);t&&(c=t.modifyName||t.name)}', 'let c=e.length>0?e[0].name:T7e.t(Qn.default);if(e.length>0){const t=(await S7e.getAllLinkValues()).find(t=>t.path===e[0].path);t&&(c=(t.remark||"").trim()||((t.modifyName&&t.modifyName!==t.name&&t.modifyName!==t.name+".exe")?t.modifyName.trim():t.name))}', 'c=(t.remark||"").trim()||'],
  ['const Ct=async()=>{const e=await pt();U.value=Array.isArray(e)?e.slice(0,30):[]};return ge(async()=>{', 'const Ct=async()=>{const e=await pt();U.value=Array.isArray(e)?e.slice(0,30):[]};const __atlDStore=vRa(),__atlDList=we(()=>__atlDStore.devices.map((e,i)=>{const d=e.deviceInfo||{},k=_7e(e);return{key:k,uid:String(e.endpointPath||i),title:d.title||d.productName||k,sub:d.connectInfo&&d.connectInfo.tooltip?t(d.connectInfo.tooltip):(d.name||""),hidden:!!window.__atlIsDeviceHidden(k)}}));return ge(async()=>{', '__atlDList'],
  ['Z(Gd,{selected:m(O).isV3,onChange:a[9]||(a[9]=e=>m(O).toggle())},null,8,["selected"])])]),_:1},8,["header"]),n.value?Ne("",!0):(Se(),Fe(G7,{key:0,id:"Notifications",header:m(t)(m(li).notifications),blur:""},{default:Ee(()=>[Z(l9,{items:ce.value,onChangeSelected:Ye},null,8,["items"]),', 'Z(Gd,{selected:m(O).isV3,onChange:a[9]||(a[9]=e=>m(O).toggle())},null,8,["selected"])])]),_:1},8,["header"]),Z(G7,{id:"DeviceVisibility",header:"设备隐藏管理",blur:""},{default:Ee(()=>[ve("p",{class:"text-[12px] leading-[18px] text-[var(--color-text-hint-60)]"},"这里读取主页上的全部设备。开启开关后，该设备会在主页和「关联游戏/应用」等页面中隐藏，不影响设备连接与自动切换。"),...__atlDList.value.map((e,t)=>ve("div",{key:e.uid,class:"flex justify-between items-center gap-4 mt-[16px]"},[ve("div",{class:"min-w-0"},[ve("div",{class:"setting-label break-all"},j(e.title),1),ve("p",{class:"text-[12px] mt-1 text-[var(--color-text-hint-60)]"},j(e.sub),1)]),Z(Gd,{selected:e.hidden,onChange:t=>window.__atlSetDeviceHidden(e.key,t)},null,8,["selected"])])),...(__atlDList.value.length?[]:[ve("p",{class:"text-[12px] mt-[16px] text-[var(--color-text-hint-60)]"},"当前主页暂无设备")])]),_:1}),n.value?Ne("",!0):(Se(),Fe(G7,{key:0,id:"Notifications",header:m(t)(m(li).notifications),blur:""},{default:Ee(()=>[Z(l9,{items:ce.value,onChangeSelected:Ye},null,8,["items"]),', 'header:"atkLite.deviceHideTitle"'],
  ['p=we(()=>C.enabled?C.demoDevices:r.devices.filter(e=>{const t=e.deviceHid??Vm.getDeviceHid(e.endpointPath),a=null==t?void 0:t.device;return!(14139===', 'p=we(()=>C.enabled?C.demoDevices:r.devices.filter(e=>{if(window.__atlIsDeviceHidden(_7e(e)))return!1;const t=e.deviceHid??Vm.getDeviceHid(e.endpointPath),a=null==t?void 0:t.device;return!(14139===', 'if(window.__atlIsDeviceHidden(_7e(e)))return!1;const t=e.deviceHid'],
  ['}(c.devices)),k=we(()=>{var e;return!C.enabled', '}(c.devices.filter(e=>!window.__atlIsDeviceHidden(_7e(e))))),k=we(()=>{var e;return!C.enabled', '}(c.devices.filter(e=>!window.__atlIsDeviceHidden(_7e(e))))),k=we'],
    ['Ke=we(()=>t("currentVersion")+": V"+Le.value);', 'Ke=we(()=>"ATK-LITE V1.6.8");', 'Ke=we(()=>"ATK-LITE V1.6.8")'],
    ['if(r&&s&&"getDongleVersion"in s)try{const{data:e}=await s.getDongleVersion();null!=e&&""!==e&&(l.receiveVersion=e)}catch(c){console.error("获取接收器版本失败:",c)}return l}', 'if(r&&s&&"getDongleVersion"in s)try{const{data:e}=await s.getDongleVersion();null!=e&&""!==e&&(l.receiveVersion=e)}catch(c){}/*atl-dongle-silent*/return l}', '/*atl-dongle-silent*/'],
    ['try{var f;p=(null===(f=e.getDeviceController())||void 0===f?void 0:f.getVersion)?(await e.getDeviceController().getVersion()).data:1}catch(y){console.error("获取设备版本失败:",y),p=1}', 'try{var f;p=(null===(f=e.getDeviceController())||void 0===f?void 0:f.getVersion)?(await e.getDeviceController().getVersion()).data:1}catch(y){p=1}/*atl-version-silent*/', '/*atl-version-silent*/'],
  ['a[35]||(a[35]=ve("div",{class:"setting-description"},"41373cca-234234-324234-34sdf234dfsdf",-1))', 'a[35]||(a[35]=ve("div",{class:"setting-description",style:"display:none"},"",-1))', 'a[35]||(a[35]=ve("div",{class:"setting-description",style:"display:none"},"",-1))'],
  ['ve("div",G3t,j(m(t)("copyright")),1)', COPYRIGHT_LINK, 'j(m(t)("atkLite.repoLink"))'],
  ['n3t={key:2,class:"flex justify-between items-center gap-4 mt-[16px]"}', 'n3t={key:2,class:"flex justify-between items-center gap-4 mt-[16px] relative"}', 'n3t={key:2,class:"flex justify-between items-center gap-4 mt-[16px] relative"}'],
  ['pe("div",n3t,[ve("div",null,[ve("div",i3t,j(m(t)("setting.taskbarBatteryEnabled")),1),ve("p",o3t,j(m(t)("setting.taskbarBatteryHint")),1)]),Z(Gd,', 'pe("div",n3t,[ve("div",null,[ve("div",i3t,j(m(t)("setting.taskbarBatteryEnabled")),1),ve("p",o3t,j(m(t)("setting.taskbarBatteryHint")),1)]),ve("span",{class:"atk-beta-badge",title:"Beta",style:{position:"absolute",top:"-16px",right:"0",padding:"1px 6px",borderRadius:"999px",fontSize:"10px",lineHeight:"14px",fontWeight:"600",letterSpacing:".3px",color:"#6366f1",background:"rgba(99,102,241,.12)",border:"1px solid rgba(99,102,241,.3)",pointerEvents:"none",userSelect:"none"}},"Beta"),Z(Gd,', 'class:"atk-beta-badge"'],
  ['n.value?Ne("",!0):(Se(),Fe(v,{key:1,href:"#Notifications",onClick:a[3]||(a[3]=ni(e=>Ge("Notifications"),["prevent"]))},{default:Ee(()=>[Q(j(m(t)(m(li).notifications)),1)]),_:1})),', '/*atk-no-notify-nav*/Ne("",!0),', '/*atk-no-notify-nav*/'],
  ['n.value?Ne("",!0):(Se(),pe("div",{key:6,class:"flex justify-between items-center cursor-pointer select-none rounded-[6px] -mx-1 px-1 py-2 hover:bg-[var(--color-background-button-8,rgba(255,255,255,0.06))]",onClick:it},[ve("span",C3t,j(m(t)(m(li).shortcutSettings)),1),Z(Yn,{class:"w-[16px] h-[16px] opacity-60",name:"arrow-right"})])),', '/*atk-no-shortcut-entry*/Ne("",!0),', '/*atk-no-shortcut-entry*/'],
  ['n.value?Ne("",!0):(Se(),pe("section",b3t,[ve("div",w3t,j(m(t)("setting.windowCloseBehavior")),1),Z(Ane,', 'n.value?Ne("",!0):(Se(),ve("div",{class:"mt-[16px]"},[Z(l9,{items:ce.value,onChangeSelected:Ye},null,8,["items"]),P.value.enable?(Se(),pe("div",T3t,[ve("span",null,j(m(t)("setting.lowChargeTips1")),1),Z(_,{modelValue:P.value.level,"onUpdate:modelValue":a[10]||(a[10]=e=>P.value.level=e),max:99,min:1,step:1,style:{width:"80px"}},{suffix:Ee(()=>[...a[28]||(a[28]=[Q(" %",-1)])]),_:1},8,["modelValue"]),ve("span",null,j(m(t)("setting.lowChargeTips2")),1)])):Ne("",!0)])),n.value?Ne("",!0):(Se(),pe("details",{key:4,class:"close-behavior",open:!0},[ve("summary",{class:"close-behavior__summary"},[ve("span",w3t,j(m(t)("setting.windowCloseBehavior")),1),ve("span",{class:"close-behavior__toggle","aria-hidden":"true"},"▾")]),Z(Ane,', 'class:"close-behavior__summary"'],
  ['Z(nv,{"segment-options":me.value,"segment-value":m(M).theme,size:"small",onChange:ye},null,8,["segment-options","segment-value"])])])]),_:1}', 'Z(nv,{"segment-options":me.value,"segment-value":m(M).theme,size:"small",onChange:ye},null,8,["segment-options","segment-value"])])]),ve("div",{class:"mt-[16px] grid grid-cols-2 gap-4 w-full"},[ve("div",{class:"flex flex-col gap-2 w-full"},[ve("span",{class:"setting-label"},j(m(t)("atkLite.uiScaleTitle")),1),Z(nv,{"segment-options":[{"label":"55%",value:55},{"label":"65%",value:65},{"label":"75%",value:75},{"label":"85%",value:85},{"label":"95%",value:95},{"label":"100%",value:100}],"segment-value":__atlUiScale().value,size:"small",onChange:e=>window.__atlSetUiScale(e)},null,8,["segment-value"])])])]),_:1}', 'atkLite.uiScaleTitle'],
  ['Z(G7,{id:"System",header:m(t)(m(li).system),blur:""}', 'Z(G7,{id:"System",header:"atkLite.systemTitle",blur:""}', 'Z(G7,{id:"System",header:"atkLite.systemTitle",blur:""}'],
  ['async function iD(){return Ud.get(`https://api.vxe.com/v1/device/update/${uo()}/version`).then(e=>e.data.data).catch(()=>{})}', ATK_LITE_UPDATE_FN, 'async function iD(){try{'],
  ['const k=y(!1);async function x(e){if(!i.value||!ne.value||k.value||p.value||"boolean"!=typeof e)return;const a=o.value;o.value=e,k.value=!0;try{await Zi("setSetting",{taskbarBatteryEnabled:e}),await h()}catch{o.value=a,rh.error(t("setting.taskbarBatterySaveFailed"))}finally{k.value=!1}}', 'const k=y(!1),atlHideTray=y(!0),atlHideTrayBusy=y(!1);async function x(e){if(!i.value||!ne.value||k.value||p.value||"boolean"!=typeof e)return;const a=o.value;o.value=e,k.value=!0;try{await Zi("setSetting",{taskbarBatteryEnabled:e}),await h()}catch{o.value=a,rh.error(t("setting.taskbarBatterySaveFailed"))}finally{k.value=!1}}async function atlSetHideTray(e){if(!i.value||!ne.value||atlHideTrayBusy.value||p.value||"boolean"!=typeof e)return;const a=atlHideTray.value;atlHideTray.value=e;atlHideTrayBusy.value=!0;try{await Zi("setSetting",{taskbarBatteryHideTrayIcon:e})}catch{atlHideTray.value=a,rh.error(t("setting.taskbarBatterySaveFailed"))}finally{atlHideTrayBusy.value=!1}}', 'atlHideTrayBusy=y(!1)'],
  ['o.value=i.value&&!0===e.taskbarBatteryEnabled,l.value=', 'o.value=i.value&&!0===e.taskbarBatteryEnabled,atlHideTray.value=!1!==e.taskbarBatteryHideTrayIcon,l.value=', 'atlHideTray.value=!1!==e.taskbarBatteryHideTrayIcon'],
  ['onChange:x},null,8,["selected","disabled","loading"])])):Ne("",!0),i.value&&o.value?(Se(),pe("section",l3t,[', 'onChange:x},null,8,["selected","disabled","loading"])])):Ne("",!0),i.value&&o.value?(Se(),pe("div",{key:"atlHideTray",class:"flex justify-between items-center gap-4 mt-[16px]"},[ve("div",null,[ve("div",{class:"setting-label",id:"atl-hide-tray-title"},j(m(t)("atkLite.hideTrayTitle")),1),ve("p",{class:"text-[12px] mt-1 text-[var(--color-text-hint-60)]",id:"atl-hide-tray-hint"},j(m(t)("atkLite.hideTrayHint")),1)]),Z(Gd,{selected:atlHideTray.value,disabled:!ne.value||atlHideTrayBusy.value||p.value,loading:atlHideTrayBusy.value,"aria-labelledby":"atl-hide-tray-title","aria-describedby":"atl-hide-tray-hint",onChange:atlSetHideTray},null,8,["selected","disabled","loading"])])):Ne("",!0),i.value&&o.value?(Se(),pe("section",l3t,[', 'atl-hide-tray-title'],
  ...FONT_FIX
];
const UI_REMOVE_OPS = [
  { marker: '/*atk-no-notify-card*/', start: 'n.value?Ne("",!0):(Se(),Fe(G7,{key:0,id:"Notifications"', end: 'Z(G7,{id:"InterfaceSettings"' }
];
const UI_ERRLOG_OLD = 've("div",W3t,[n.value?Ne("",!0):(Se(),pe("div",{key:0,class:"link",onClick:Qe},j(m(t)("errorLog")),1))])';
const UI_BLOCKS = [
  { start: 'Z(G7,{id:"FirmwareTools"', tail: 'A.value.length?(Se(),Fe(G7,{key:1,id:"BetaFeatures"', prefix: '!1&&' }
];
const UI_CUTS = [
  { start: 'b4t={class:"background-effect-controls"}', tail: ',y6t=' }
];
const UI_THEME_CLEAN_MARK = 'async setThemeBackgroundId(){}';
const UI_THEME_MIN_STORE = 'pQ=no("theme",{state:()=>({theme:"light",realTheme:"light",themeBackgroundId:"",themeBackground:"",currentEffects:{...dQ},preTheme:"",customBaseColor:{...vQ}}),getters:{backgroundFilter:e=>`blur(${e.currentEffects.blur}px) brightness(${e.currentEffects.brightness/100})`},actions:{setTheme(e){this.theme=e,this.realTheme=e,bQ()},setThemeBackground(e){this.themeBackground=e},async setThemeBackgroundId(){},loadThemeEffects(){},async updateEffects(){},async initializeTheme(){this.applyCustomBaseColor()},setCustomBaseColor(e,t){this.customBaseColor[e]=t,this.applyCustomBaseColor()},applyCustomBaseColor(){const e=this.realTheme,t=this.customBaseColor[e],a=this.hexToRgb(t);if(a){const{r:e,g:t,b:n}=a;document.documentElement.style.setProperty("--base-color",`${e}, ${t}, ${n}`)}},hexToRgb(e){const t=String(e||"").replace("#","");return t.length===6?{r:parseInt(t.slice(0,2),16),g:parseInt(t.slice(2,4),16),b:parseInt(t.slice(4,6),16)}:null}},persist:{key:uQ,storage:localStorage,pick:["theme","realTheme","preTheme","themeBackgroundId","currentEffects","customBaseColor"]}})';
function applyUiThemeCleanup(text) {
  let out = text;
  if (out.includes(UI_THEME_CLEAN_MARK)) return out;
  const cutBetween = (a, b) => {
    const s = out.indexOf(a);
    if (s < 0) throw new Error('theme cut start missing: ' + a.slice(0, 40));
    if (out.indexOf(a, s + 1) >= 0) throw new Error('theme cut start duplicated: ' + a.slice(0, 40));
    const e = out.indexOf(b, s);
    if (e < 0) throw new Error('theme cut tail missing: ' + b.slice(0, 40));
    out = out.slice(0, s) + out.slice(e);
  };
  cutBetween('function $Z(', 'c();var aQ=new class');
  cutBetween('var aQ=new class', 'c();var iQ=class{');
  cutBetween('var iQ=class{static async analyzeThemeImage', 'var rQ,sQ=i(');
  out = out.split('THEME_BACKGROUND_KEY:()=>THEME_BACKGROUND_KEY').join('THEME_BACKGROUND_KEY:()=>uQ');
  const s = out.indexOf('pQ=no("theme",');
  if (s < 0) throw new Error('theme store start missing');
  const e = out.indexOf(',fQ=matchMedia("(prefers-color-scheme: dark)")', s);
  if (e < 0) throw new Error('theme store tail missing');
  out = out.slice(0, s) + UI_THEME_MIN_STORE + out.slice(e);
  if (!out.includes(UI_THEME_CLEAN_MARK)) throw new Error('theme cleanup marker missing');
  return out;
}
const UI_FILE_PATCHES = {
  'static/load-pc-script-page-BLL2u054.js': 'export var a=function(){},i=async function(){return null},n=async function(){},r=function(){},t="atk-pc-script-plugin-updated";\n'
};
const REQUIRED_LOCALES = ['zh-CN', 'zh-TW', 'en-us'];
const ATK_LITE_I18N = {
  'zh-CN': {
    file: 'static/zh-CN-CJ5obsiw.js',
    defaultLabel: '桌面',
    messages: {
      repoLink: "项目仓库",
      uiScaleTitle: "UI缩放",
      systemTitle: "系统",
      remark: "备注",
      remarkPlaceholder: "输入备注名",
      remarkTitle: "设置备注名",
      deviceHideTitle: "设备隐藏管理",
      deviceHideDesc: "这里读取主页上的全部设备。开启开关后，该设备会在主页和「关联游戏/应用」等页面中隐藏，不影响设备连接与自动切换。",
      deviceHideEmpty: "当前主页暂无设备",
      hideTrayTitle: "隐藏托盘图标",
      hideTrayHint: "开启任务栏电量显示后，隐藏托盘中的 ATK-LITE 图标（默认开启）。",
      defaultConfigName: "配置{id}",
      profileNotFound: "本地配置不存在或已被删除",
      deviceUnsupported: "设备不支持本地配置写入",
      deviceWriteFailed: "设备写入配置失败",
      configSwitchTitle: "游戏配置切换",
      configApplied: "已应用本地配置：{name}"
    }
  },
  'zh-TW': {
    file: 'static/zh-TW-DuhGdDFq.js',
    defaultLabel: '桌面',
    messages: {
      repoLink: "專案倉庫",
      uiScaleTitle: "UI 縮放",
      systemTitle: "系統",
      remark: "備註",
      remarkPlaceholder: "輸入備註名稱",
      remarkTitle: "設定備註名稱",
      deviceHideTitle: "裝置隱藏管理",
      deviceHideDesc: "這裡讀取首頁上的全部裝置。開啟開關後，該裝置會在首頁和「關聯遊戲/應用程式」等頁面中隱藏，不影響裝置連線與自動切換。",
      deviceHideEmpty: "目前首頁暫無裝置",
      hideTrayTitle: "隱藏托盤圖示",
      hideTrayHint: "開啟工作列電量顯示後，隱藏托盤中的 ATK-LITE 圖示（預設開啟）。",
      defaultConfigName: "配置{id}",
      profileNotFound: "本地配置不存在或已被刪除",
      deviceUnsupported: "裝置不支援本地配置寫入",
      deviceWriteFailed: "裝置寫入配置失敗",
      configSwitchTitle: "遊戲配置切換",
      configApplied: "已套用本地配置：{name}"
    }
  },
  'en-us': {
    file: 'static/en-us-BKWcahuj.js',
    defaultLabel: 'Desktop',
    messages: {
      repoLink: "Project Repository",
      uiScaleTitle: "UI Scale",
      systemTitle: "System",
      remark: "Note",
      remarkPlaceholder: "Enter note name",
      remarkTitle: "Set note name",
      deviceHideTitle: "Device Visibility",
      deviceHideDesc: "Lists all devices on the Home page. When the switch is on, the device is hidden on the Home page, in Link Game/App, and on similar pages. Device connection and auto-switching are not affected.",
      deviceHideEmpty: "No devices on the Home page",
      hideTrayTitle: "Hide tray icon",
      hideTrayHint: "Hide the ATK-LITE icon in the system tray while taskbar battery display is enabled (on by default).",
      defaultConfigName: "Config {id}",
      profileNotFound: "Local configuration does not exist or has been deleted",
      deviceUnsupported: "This device does not support writing local configurations",
      deviceWriteFailed: "Failed to write configuration to device",
      configSwitchTitle: "Game Config Switch",
      configApplied: "Local configuration applied: {name}"
    }
  },
  'ja-jp': {
    file: 'static/ja-jp-D9zlUDoS.js',
    defaultLabel: 'デスクトップ',
    messages: {
      repoLink: "プロジェクトリポジトリ",
      uiScaleTitle: "UI スケール",
      systemTitle: "システム",
      remark: "メモ",
      remarkPlaceholder: "メモ名を入力",
      remarkTitle: "メモ名を設定",
      deviceHideTitle: "デバイス非表示管理",
      deviceHideDesc: "ここにはホームページ上のすべてのデバイスが表示されます。スイッチをオンにすると、そのデバイスはホームページや「ゲーム/アプリをリンク」などのページで非表示になります。デバイスの接続や自動切り替えには影響しません。",
      deviceHideEmpty: "ホームページにデバイスはありません",
      defaultConfigName: "設定{id}",
      profileNotFound: "ローカル設定が存在しないか、削除されています",
      deviceUnsupported: "このデバイスはローカル設定の書き込みに対応していません",
      deviceWriteFailed: "デバイスへの設定書き込みに失敗しました",
      configSwitchTitle: "ゲーム設定切り替え",
      configApplied: "ローカル設定を適用しました：{name}"
    }
  },
  'ko-KR': {
    file: 'static/ko-KR-jB6vSTSg.js',
    defaultLabel: '데스크톱',
    messages: {
      repoLink: "프로젝트 저장소",
      uiScaleTitle: "UI 배율",
      systemTitle: "시스템",
      remark: "메모",
      remarkPlaceholder: "메모 이름 입력",
      remarkTitle: "메모 이름 설정",
      deviceHideTitle: "기기 숨기기 관리",
      deviceHideDesc: "여기에서 홈페이지의 모든 기기를 불러옵니다. 스위치를 켜면 해당 기기는 홈페이지와 ‘게임/앱 연결’ 등 페이지에서 숨겨지며 기기 연결 및 자동 전환에는 영향을 주지 않습니다.",
      deviceHideEmpty: "현재 홈페이지에 기기가 없습니다",
      defaultConfigName: "구성 {id}",
      profileNotFound: "로컬 구성이 존재하지 않거나 삭제되었습니다",
      deviceUnsupported: "이 기기는 로컬 구성 쓰기를 지원하지 않습니다",
      deviceWriteFailed: "기기에 구성 쓰기 실패",
      configSwitchTitle: "게임 구성 전환",
      configApplied: "로컬 구성 적용됨: {name}"
    }
  },
  'de-DE': {
    file: 'static/de-DE-olnMdtV-.js',
    defaultLabel: 'Desktop',
    messages: {
      repoLink: "Projekt-Repository",
      uiScaleTitle: "UI-Skalierung",
      systemTitle: "System",
      remark: "Notiz",
      remarkPlaceholder: "Notiznamen eingeben",
      remarkTitle: "Notiznamen festlegen",
      deviceHideTitle: "Gerätesichtbarkeit",
      deviceHideDesc: "Hier werden alle Geräte der Startseite aufgelistet. Wenn der Schalter aktiviert ist, wird das Gerät auf der Startseite, in „Spiel/App verknüpfen“ und auf ähnlichen Seiten ausgeblendet. Geräteverbindung und automatische Umschaltung bleiben unberührt.",
      deviceHideEmpty: "Keine Geräte auf der Startseite",
      defaultConfigName: "Konfiguration {id}",
      profileNotFound: "Lokale Konfiguration existiert nicht oder wurde gelöscht",
      deviceUnsupported: "Dieses Gerät unterstützt das Schreiben lokaler Konfigurationen nicht",
      deviceWriteFailed: "Konfiguration konnte nicht auf das Gerät geschrieben werden",
      configSwitchTitle: "Spiel-Konfigurationswechsel",
      configApplied: "Lokale Konfiguration angewendet: {name}"
    }
  },
  'fr': {
    file: 'static/fr-CKAVHcaG.js',
    defaultLabel: 'Bureau',
    messages: {
      repoLink: "Dépôt du projet",
      uiScaleTitle: "Échelle de l’interface",
      systemTitle: "Système",
      remark: "Note",
      remarkPlaceholder: "Saisir le nom de la note",
      remarkTitle: "Définir le nom de la note",
      deviceHideTitle: "Visibilité des appareils",
      deviceHideDesc: "Tous les appareils de la page d'accueil sont listés ici. Lorsque l'interrupteur est activé, l'appareil est masqué sur la page d'accueil, dans « Associer le jeu/application » et sur les pages similaires, sans affecter la connexion ni le basculement automatique.",
      deviceHideEmpty: "Aucun appareil sur la page d'accueil",
      defaultConfigName: "Configuration {id}",
      profileNotFound: "La configuration locale n'existe pas ou a été supprimée",
      deviceUnsupported: "Cet appareil ne prend pas en charge l'écriture de configurations locales",
      deviceWriteFailed: "Échec de l'écriture de la configuration sur l'appareil",
      configSwitchTitle: "Changement de configuration de jeu",
      configApplied: "Configuration locale appliquée : {name}"
    }
  },
  'pt-BR': {
    file: 'static/pt-BR-C82oaoA0.js',
    defaultLabel: 'Área de Trabalho',
    messages: {
      repoLink: "Repositório do projeto",
      uiScaleTitle: "Escala da interface",
      systemTitle: "Sistema",
      remark: "Nota",
      remarkPlaceholder: "Digite o nome da nota",
      remarkTitle: "Definir nome da nota",
      deviceHideTitle: "Visibilidade de dispositivos",
      deviceHideDesc: "Todos os dispositivos da página inicial são listados aqui. Quando a chave é ativada, o dispositivo fica oculto na página inicial, em “Vincular Jogo/App” e em páginas semelhantes, sem afetar a conexão nem a troca automática.",
      deviceHideEmpty: "Nenhum dispositivo na página inicial",
      defaultConfigName: "Configuração {id}",
      profileNotFound: "A configuração local não existe ou foi excluída",
      deviceUnsupported: "Este dispositivo não suporta a gravação de configurações locais",
      deviceWriteFailed: "Falha ao gravar a configuração no dispositivo",
      configSwitchTitle: "Troca de Configuração de Jogo",
      configApplied: "Configuração local aplicada: {name}"
    }
  },
  'RU': {
    file: 'static/RU-CZHyrCbL.js',
    defaultLabel: 'Рабочий стол',
    messages: {
      repoLink: "Репозиторий проекта",
      uiScaleTitle: "Масштаб интерфейса",
      systemTitle: "Система",
      remark: "Заметка",
      remarkPlaceholder: "Введите название заметки",
      remarkTitle: "Задать название заметки",
      deviceHideTitle: "Управление видимостью устройств",
      deviceHideDesc: "Здесь отображаются все устройства с главной страницы. При включении переключателя устройство скрывается на главной странице, в разделе «Привязать игру или приложение» и на подобных страницах, не влияя на подключение и автопереключение.",
      deviceHideEmpty: "На главной странице нет устройств",
      defaultConfigName: "Конфигурация {id}",
      profileNotFound: "Локальная конфигурация не существует или удалена",
      deviceUnsupported: "Устройство не поддерживает запись локальных конфигураций",
      deviceWriteFailed: "Не удалось записать конфигурацию на устройство",
      configSwitchTitle: "Переключение игровой конфигурации",
      configApplied: "Локальная конфигурация применена: {name}"
    }
  },
  'tr-TR': {
    file: 'static/tr-TR-I1Cq1Ucj.js',
    defaultLabel: 'Masaüstü',
    messages: {
      repoLink: "Proje Deposu",
      uiScaleTitle: "Arayüz Ölçeği",
      systemTitle: "Sistem",
      remark: "Not",
      remarkPlaceholder: "Not adını girin",
      remarkTitle: "Not adını ayarla",
      deviceHideTitle: "Cihaz Görünürlüğü",
      deviceHideDesc: "Burada ana sayfadaki tüm cihazlar listelenir. Anahtar açıldığında cihaz ana sayfada, ‘Oyun/uygulama ilişkilendir’ ve benzeri sayfalarda gizlenir; cihaz bağlantısı ve otomatik geçiş etkilenmez.",
      deviceHideEmpty: "Ana sayfada cihaz yok",
      defaultConfigName: "Yapılandırma {id}",
      profileNotFound: "Yerel yapılandırma mevcut değil veya silinmiş",
      deviceUnsupported: "Bu cihaz yerel yapılandırma yazmayı desteklemiyor",
      deviceWriteFailed: "Cihaza yapılandırma yazma başarısız",
      configSwitchTitle: "Oyun Yapılandırması Geçişi",
      configApplied: "Yerel yapılandırma uygulandı: {name}"
    }
  }
};
const UI_LEAF_TEXT_PATCHES = {
  'static/keyboard-info.util-BlwgQkgC.js': [
    ['getDongleVersion(){throw new Error("Method not implemented.")}', 'async getDongleVersion(){return{data:null,msg:"unsupported",result:!1}}'],
    ['new ArrayBuffer(this._bufferSize)', 'new ArrayBuffer(Math.max(63,this._bufferSize))'],
    ['async transferForResult(e){e.raw=await this.transferForResultAsync(e.toUint8Array(),4);', 'async transferForResult(e){if(e.raw){if(e.raw.byteLength!==this._bufferSize){const o=e.raw,n=new DataView(new ArrayBuffer(this._bufferSize)),c=Math.min(o.byteLength,this._bufferSize);for(let l=0;l<c;l++)n.setUint8(l,o.getUint8(l));if(o.byteLength>=4&&o.getUint8(3)===ht.DATA_LEN)n.setUint8(3,this._maxdataLen);e.raw=n}if(e.raw.byteLength>=4&&e.raw.getUint8(3)===ht.DATA_LEN&&this._maxdataLen!==ht.DATA_LEN)e.raw.setUint8(3,this._maxdataLen)}e.raw=await this.transferForResultAsync(e.toUint8Array(),4);'],
    ['async getVersion(){let e=[];const t=new vt;if(this.isWireless){const i=await this.transferForResult(t.create(this._maxdataLen,0)),a=await this.transferForResult(t.create(38-this._maxdataLen,this._maxdataLen)),n=i.data.buffer.slice(0,this._maxdataLen),o=a.data.buffer.slice(0,this._maxdataLen);e.concat(Array.from(new Uint8Array(n)).concat(Array.from(new Uint8Array(o)))),e=[...Array.from(new Uint8Array(n)),...Array.from(new Uint8Array(o))]}else{const i=await this.transferForResult(t.create(38,0));e=[...Array.from(new Uint8Array(i.data.buffer))]}const i=e[29].toString(16).padStart(2)+e[28].toString(16).padStart(2,"0");return this.result(!0,i)}', 'async getVersion(){try{let e=[];const t=new vt;if(this.isWireless){const i=await this.transferForResult(t.create(this._maxdataLen,0)),a=await this.transferForResult(t.create(38-this._maxdataLen,this._maxdataLen));if(!i||!i.data||!a||!a.data)return this.result(!1,1);const n=i.data.buffer.slice(0,this._maxdataLen),o=a.data.buffer.slice(0,this._maxdataLen);e=[...Array.from(new Uint8Array(n)),...Array.from(new Uint8Array(o))]}else{const i=await this.transferForResult(t.create(38,0));if(!i||!i.data)return this.result(!1,1);e=[...Array.from(new Uint8Array(i.data.buffer))]}if(e.length<=29)return this.result(!1,1);const i=e[29].toString(16).padStart(2)+e[28].toString(16).padStart(2,"0");return this.result(!0,i)}catch(e){return this.result(!1,1)}}']
  ],
  'static/zh-CN-CJ5obsiw.js': [
    ['default:"默认",exist:"该应用已存在，请删除后再添加"', 'default:"桌面",exist:"该应用已存在，请删除后再添加"'],
    ['aboutAtkHub:"关于ATK HUB"', 'aboutAtkHub:"关于ATK-LITE"']
  ],
  'static/zh-TW-DuhGdDFq.js': [
    ['added:"已添加",default:"預設"', 'added:"已添加",default:"桌面"'],
    ['disabledReason:"在\uFFFD\uFFFD備配置頁面時，', 'disabledReason:"在設備配置頁面時，'],
    ['connectReportRateSub:"當滑鼠連接到接收器時，會依據不\uFFFD\uFFFD\uFFFD輪詢率對應的顏色點亮：', 'connectReportRateSub:"當滑鼠連接到接收器時，會依據不同輪詢率對應的顏色點亮：'],
    ['lowChargeTipsHelp2:"為持續\uFFFD\uFFFD測並保障設備電量穩定，', 'lowChargeTipsHelp2:"為持續監測並保障設備電量穩定，'],
    ['fontCurrentFile:"當前\uFFFD\uFFFD\uFFFD案",', 'fontCurrentFile:"當前檔案",'],
    ['aboutAtkHub:"關於ATK HUB"', 'aboutAtkHub:"關於ATK-LITE"']
  ],
  'static/en-us-BKWcahuj.js': [
    ['added:"Added",default:"Default"', 'added:"Added",default:"Desktop"'],
    ['aboutAtkHub:"About ATK HUB"', 'aboutAtkHub:"About ATK-LITE"']
  ],
  'static/ja-jp-D9zlUDoS.js': [
    ['added:"追加済み",default:"デフォルト"', 'added:"追加済み",default:"デスクトップ"'],
    ['aboutAtkHub:"ATK HUBについて"', 'aboutAtkHub:"ATK-LITEについて"']
  ],
  'static/ko-KR-jB6vSTSg.js': [
    ['added:"추가됨",default:"기본"', 'added:"추가됨",default:"데스크톱"'],
    ['aboutAtkHub:"ATK HUB 정보"', 'aboutAtkHub:"ATK-LITE 정보"']
  ],
  'static/de-DE-olnMdtV-.js': [
    ['added:"Hinzugefügt",default:"Standard"', 'added:"Hinzugefügt",default:"Desktop"'],
    ['aboutAtkHub:"Über ATK HUB"', 'aboutAtkHub:"Über ATK-LITE"']
  ],
  'static/fr-CKAVHcaG.js': [
    ['added:"Ajouté",default:"Par défaut"', 'added:"Ajouté",default:"Bureau"'],
    ["aboutAtkHub:\"À propos d'ATK HUB\"", "aboutAtkHub:\"À propos d'ATK-LITE\""]
  ],
  'static/pt-BR-C82oaoA0.js': [
    ['added:"Adicionado",default:"Padrão"', 'added:"Adicionado",default:"Área de Trabalho"'],
    ['aboutAtkHub:"Sobre o ATK HUB"', 'aboutAtkHub:"Sobre o ATK-LITE"']
  ],
  'static/RU-CZHyrCbL.js': [
    ['added:"Добавлено",default:"По умолчанию"', 'added:"Добавлено",default:"Рабочий стол"'],
    ['aboutAtkHub:"О ATK HUB"', 'aboutAtkHub:"О ATK-LITE"']
  ],
  'static/tr-TR-I1Cq1Ucj.js': [
    ['added:"Eklendi",default:"Varsayılan"', 'added:"Eklendi",default:"Masaüstü"'],
    ['aboutAtkHub:"ATK HUB Hakkında"', 'aboutAtkHub:"ATK-LITE Hakkında"']
  ]
};
const I18N_CHUNK_FILE = 'static/i18n-BY-wi8XQ.js';
const I18N_LOCALES_ANCHOR = 'var Ar=[{label:"简体中文",value:"zh-CN"},{label:"English",value:"en-us"},{label:"한국어",value:"ko-KR"},{label:"Russian",value:"RU"},{label:"日本語",value:"ja-jp"},{label:"Deutsch",value:"de-DE"},{label:"Français",value:"fr"},{label:"繁體中文",value:"zh-TW"},{label:"Türkçe",value:"tr-TR"}];';
const I18N_LOCALES_REPLACED = 'var __atlAllLocales=[{label:"简体中文",value:"zh-CN"},{label:"繁體中文",value:"zh-TW"},{label:"English",value:"en-us"},{label:"日本語",value:"ja-jp"},{label:"한국어",value:"ko-KR"},{label:"Deutsch",value:"de-DE"},{label:"Français",value:"fr"},{label:"Português",value:"pt-BR"},{label:"Russian",value:"RU"},{label:"Türkçe",value:"tr-TR"}];var __atlInstalledLocales=["zh-CN","zh-TW","en-us"];var Ar=__atlAllLocales.filter(function(x){return __atlInstalledLocales.indexOf(x.value)>=0});';
const I18N_INITIAL_ANCHOR = 's=()=>{const a="undefined"==typeof localStorage?"":localStorage.getItem(r)||"";if(a)return a;const o=e.detectBrowserLanguage();return t.some(e=>e.value===o)?o:n}';
const I18N_INITIAL_REPLACED = 's=()=>{const q=x=>t.some(e=>e.value===x);const a="undefined"==typeof localStorage?"":localStorage.getItem(r)||"";if(a&&q(a))return a;const o=e.detectBrowserLanguage();return q(o)?o:(q(n)?n:t[0].value)}';
const I18N_SWITCH_ANCHOR = 'async function Kr(e){const t=++Vr;try{';
const I18N_SWITCH_REPLACED = 'async function Kr(e){Mr.some(t=>t.value===e)||(e="zh-CN");const t=++Vr;try{';
function applyI18nChunk(text) {
  let out = text;
  if (out.includes(I18N_LOCALES_ANCHOR)) out = out.split(I18N_LOCALES_ANCHOR).join(I18N_LOCALES_REPLACED);
  if (!out.includes('var __atlAllLocales=')) throw new Error('i18n locales anchor missing');
  if (out.includes(I18N_INITIAL_ANCHOR)) out = out.split(I18N_INITIAL_ANCHOR).join(I18N_INITIAL_REPLACED);
  if (!out.includes(I18N_INITIAL_REPLACED)) throw new Error('i18n initial locale anchor missing');
  if (out.includes(I18N_SWITCH_ANCHOR)) out = out.split(I18N_SWITCH_ANCHOR).join(I18N_SWITCH_REPLACED);
  if (!out.includes(I18N_SWITCH_REPLACED)) throw new Error('i18n switch anchor missing');
  return out;
}
const UI_SEGMENT_FILE = 'static/atk-segment-BNSFfy0O.js';
const UI_SEGMENT_SETUP_ANCHOR = 'setup(e,{emit:s}){const u=e,c=s,';
const UI_SEGMENT_SETUP_REPLACED = 'setup(e,{emit:s}){const __atlLoc=P({useScope:"global"}).locale;const u=e,c=s,';
const UI_SEGMENT_WATCH_ANCHOR = 'return j(C,F),f(z,F),f(()=>u.modelValue,';
const UI_SEGMENT_WATCH_REPLACED = 'return j(C,F),f(z,F),f(__atlLoc,()=>{F()},{flush:"post"}),f(()=>u.modelValue,';
function applySegmentPatch(text) {
  let out = text;
  if (!out.includes(UI_SEGMENT_SETUP_REPLACED)) {
    const cnt = out.split(UI_SEGMENT_SETUP_ANCHOR).length - 1;
    if (cnt !== 1) throw new Error('segment setup anchor count mismatch: ' + cnt);
    out = out.split(UI_SEGMENT_SETUP_ANCHOR).join(UI_SEGMENT_SETUP_REPLACED);
  }
  if (!out.includes(UI_SEGMENT_WATCH_REPLACED)) {
    const cnt = out.split(UI_SEGMENT_WATCH_ANCHOR).length - 1;
    if (cnt !== 1) throw new Error('segment watch anchor count mismatch: ' + cnt);
    out = out.split(UI_SEGMENT_WATCH_ANCHOR).join(UI_SEGMENT_WATCH_REPLACED);
  }
  return out;
}
function uiSegmentStatusOf(buf, header, base) {
  const leaf = getLeaf(header, UI_SEGMENT_FILE);
  if (!leaf) return 'missing';
  const text = readLeaf(buf, base, { p: UI_SEGMENT_FILE, node: leaf }).toString('utf8');
  if (text.includes(UI_SEGMENT_SETUP_REPLACED) && text.includes(UI_SEGMENT_WATCH_REPLACED)) return 'patched';
  if (text.includes(UI_SEGMENT_SETUP_ANCHOR) && text.includes(UI_SEGMENT_WATCH_ANCHOR)) return 'original';
  return 'partial';
}
function localizeInjectedUi(out) {
  const reps = [
    ['j("项目仓库")', 'j(m(t)("atkLite.repoLink"))'],
    ['placeholder:"输入备注名"', 'placeholder:m(t)("atkLite.remarkPlaceholder")'],
    ['title:"设置备注名"', 'title:m(t)("atkLite.remarkTitle")'],
    ['[ve("span",null,"备注")]', '[ve("span",null,j(m(t)("atkLite.remark")),1)]'],
    ['header:"设备隐藏管理"', 'header:"atkLite.deviceHideTitle"'],
    ['header:m(t)("atkLite.deviceHideTitle")', 'header:"atkLite.deviceHideTitle"'],
    ['ve("p",{class:"text-[12px] leading-[18px] text-[var(--color-text-hint-60)]"},"这里读取主页上的全部设备。开启开关后，该设备会在主页和「关联游戏/应用」等页面中隐藏，不影响设备连接与自动切换。")', 've("p",{class:"text-[12px] leading-[18px] text-[var(--color-text-hint-60)]"},j(m(t)("atkLite.deviceHideDesc")),1)'],
    ['...__atlDList.value.map((e,t)=>ve(', '...__atlDList.value.map((e,x)=>ve('],
    ['onChange:t=>window.__atlSetDeviceHidden(e.key,t)', 'onChange:x=>window.__atlSetDeviceHidden(e.key,x)'],
    ['ve("p",{class:"text-[12px] mt-[16px] text-[var(--color-text-hint-60)]"},"当前主页暂无设备")', 've("p",{class:"text-[12px] mt-[16px] text-[var(--color-text-hint-60)]"},j(m(t)("atkLite.deviceHideEmpty")),1)']
  ];
  for (const [a, b] of reps) if (out.includes(a)) out = out.split(a).join(b);
  return out;
}
function localeDefaultAlias(text) {
  const m = text.match(/([A-Za-z0-9_$]+) as default[,}]/);
  if (!m) throw new Error('locale default export missing');
  return m[1];
}
function applyTrayOpenHubFix(text) {
  return text.replace(/(\{openHub:")([^"]*)(")/g, (m, a, v, b) => a + v.replace(/ATK\s*HUB/g, 'ATK-LITE') + b);
}
function hasLegacyTrayOpenHub(text) {
  const m = text.match(/\{openHub:"([^"]*)"/);
  return !!m && /ATK\s*HUB/.test(m[1]);
}
function uiLocalePayload(cfg, alias) {
  return 'var __atlLite=' + JSON.stringify(cfg.messages) + ';Object.assign(' + alias + ',{atkLite:__atlLite});\nexport{__atlLite as atkLite,';
}
function applyLocaleLite(text, cfg) {
  const alias = localeDefaultAlias(text);
  const payload = uiLocalePayload(cfg, alias);
  const marker = 'var __atlLite=';
  const existing = text.lastIndexOf(marker);
  let out;
  if (existing >= 0) {
    const ex = text.indexOf('export{__atlLite as atkLite,', existing);
    if (ex < 0) throw new Error('locale lite export missing: ' + cfg.file);
    out = text.slice(0, existing) + payload + text.slice(ex + 'export{__atlLite as atkLite,'.length);
  } else {
    const exp = text.lastIndexOf('export{');
    if (exp < 0) throw new Error('locale export missing: ' + cfg.file);
    out = text.slice(0, exp) + payload + text.slice(exp + 'export{'.length);
  }
  return applyTrayOpenHubFix(out);
}
function uiI18nStatusOf(buf, header, base) {
  const il = getLeaf(header, I18N_CHUNK_FILE);
  if (!il) return 'missing';
  const ic = readLeaf(buf, base, { p: I18N_CHUNK_FILE, node: il }).toString('utf8');
  if (!ic.includes('var __atlAllLocales=') || !ic.includes('var __atlInstalledLocales=') || !ic.includes('var Ar=__atlAllLocales.filter(function(x){return __atlInstalledLocales.indexOf(x.value)>=0});') || !ic.includes(I18N_INITIAL_REPLACED) || !ic.includes(I18N_SWITCH_REPLACED)) return 'partial';
  let present = 0;
  for (const [code, cfg] of Object.entries(ATK_LITE_I18N)) {
    const lf = getLeaf(header, cfg.file);
    if (!lf) {
      if (REQUIRED_LOCALES.includes(code)) return 'missing';
      continue;
    }
    present++;
    const cur = readLeaf(buf, base, { p: cfg.file, node: lf }).toString('utf8');
    if (!cur.includes(uiLocalePayload(cfg, localeDefaultAlias(cur)))) return 'partial';
    if (hasLegacyTrayOpenHub(cur)) return 'partial';
    const pairs = UI_LEAF_TEXT_PATCHES[cfg.file] || [];
    for (const [a, b] of pairs) if (cur.includes(a) || !cur.includes(b)) return 'partial';
  }
  if (present < REQUIRED_LOCALES.length) return 'partial';
  return 'patched';
}
const UI_DEP_FIX = [
  ['./WallpaperLibrary-BWjaW8rq.js', './load-pc-script-page-BLL2u054.js'],
  ['./WallpaperLibrary-B_EwrV8-.css', './useDevice-Byhqr8BM.css'],
  ['./FontSetting-DvwkG4YV.js', './load-pc-script-page-BLL2u054.js'],
  ['./IconLibraryPanel-B5jPEZgB.js', './load-pc-script-page-BLL2u054.js'],
  ['./IconLibraryPanel-BcEbu21N.css', './useDevice-Byhqr8BM.css'],
  ['./PcScriptPageHost-K-QjmtVt.js', './load-pc-script-page-BLL2u054.js'],
  ['./AbyFriend-nGv5wJsV.js', './load-pc-script-page-BLL2u054.js'],
  ['./AbyFriend-BNpKP1bl.css', './useDevice-Byhqr8BM.css'],
  ['./plugin-market-D24O4GXM.js', './load-pc-script-page-BLL2u054.js'],
  ['./plugin-market-BN0-_jtw.css', './useDevice-Byhqr8BM.css']
];

function applyUiDepFix(text) {
  for (const [a, b] of UI_DEP_FIX) {
    const q = '"' + a + '"';
    if (text.includes(q)) text = text.split(q).join('"' + b + '"');
  }
  return text;
}

function walkLeaves(header) {
  const out = [];
  (function walk(node, prefix) {
    for (const key of Object.keys(node.files || {})) {
      const v = node.files[key];
      const p = prefix ? prefix + '/' + key : key;
      if (v.files) walk(v, p);
      else out.push({ p, node: v });
    }
  })(header, '');
  return out;
}
const UI_ROUTE_APIS = [
  /component:\(\)=>Di\(\(\)=>import\("\.\/AbyFriend-[^"]+"\),__vite__mapDeps\(\[[^\]]*\]\),import\.meta\.url\)/,
  /component:\(\)=>Di\(\(\)=>import\("\.\/plugin-market-[^"]+"\),__vite__mapDeps\(\[[^\]]*\]\),import\.meta\.url\)/,
  /component:\(\)=>Di\(\(\)=>import\("\.\/PcScriptPageHost-[^"]+"\),__vite__mapDeps\(\[[^\]]*\]\),import\.meta\.url\)/
];
const UI_ROUTE_STUB = 'component:{render:()=>null}';
const UI_HTML_FILE = 'index.html';
const UI_HTML_RE = /<script>\s*var _hmt = _hmt \|\| \[\];[\s\S]*?<\/script>/;
const UI_HTML_MARK = 'hm.baidu.com';
const UI_DROP_FILES = [
  'static/AbyFriend-nGv5wJsV.js',
  'static/AbyFriend-BNpKP1bl.css',
  'static/aby-easter-egg-DDCn11Vg.webm',
  'static/aby-easter-egg-BeLD1xRb.png',
  'static/aby-DO3Qo_zi.webp',
  'static/plugin-market-D24O4GXM.js',
  'static/plugin-market-BN0-_jtw.css',
  'static/pmimg1-D6Iqkb6U.png',
  'static/pmimg2-BVfj6Sim.png',
  'static/pmimg3-BCSZS8Cf.png',
  'static/pmimg4-aKw8P4G1.gif',
  'icons/icon.icns',
  'static/WallpaperLibrary-BWjaW8rq.js',
  'static/WallpaperLibrary-B_EwrV8-.css',
  'wallpaper-previews/sonic-terrain.svg',
  'wallpaper-previews/spectrum-ring.svg',
  'wallpaper-previews/particle-field.svg',
  'wallpaper-previews/sonic-topography.svg',
  'static/FontSetting-DvwkG4YV.js',
  'static/IconLibraryPanel-B5jPEZgB.js',
  'static/IconLibraryPanel-BcEbu21N.css',
  'static/PcScriptPageHost-K-QjmtVt.js',
  'demo/rs6.json',
  'demo/hex80.json'
];
const BOOT_PATCHES = [
  ['!p.value&&r(Ni)()&&r(g).marketInstalled?', '!1?'],
  ['!p.value&&r(qo)()&&r(y).marketInstalled?', '!1?'],
  ['!p.value&&r(qo)()?(ht(),Lt(Zn,{key:7,content:r(U)("mainRouter.pluginMarket")', '!1?(ht(),Lt(Zn,{key:7,content:r(U)("mainRouter.pluginMarket")'],
  [',Q(Zn,{content:r(i).enabled?r(U)(r(Zt).exitDemoMode):r(U)(r(Zt).experienceDemoMode),"z-index":9999,placement:"top","popper-class":"no-border-tooltip-shadow"},{default:At(()=>[r(i).enabled?(ht(),Ge("div",{key:0,class:"demo-capsule",onClick:Be},[Q(Va,{class:"icon icon-white",name:"v3-common-presentation"}),We("span",null,H(r(U)(r(Zt).exitDemo)),1)])):(ht(),Lt(Va,{key:1,class:"icon",name:"v3-common-presentation",onClick:Be}))]),_:1},8,["content"])', ''],
  [',Q(Zn,{content:r(U)("themeSet.personalizationTitle"),"z-index":9999,placement:"top","popper-class":"no-border-tooltip-shadow"},{default:At(()=>[Q(Va,{id:"layout-header-theme-set",class:"icon",name:"v3-common-theme",onClick:t[2]||(t[2]=e=>r(s).push({name:"Themeset"}))})]),_:1},8,["content"])', ''],
  ['Q(hc,{blocked:V.value||Y.value||ee.value},null,8,["blocked"]),', '', ''],
  ['async function Ms(e){var t;const{data:a}=await sa.get("/messages",{params:{platform:"HUB",limit:100,...e?{cursor:e}:{}}});if(200!==a.statusCode||!Array.isArray(null===(t=a.data)||void 0===t?void 0:t.items))throw new Error(a.message||"获取消息失败");return a.data}', 'async function Ms(e){return{items:[],hasMore:!1,nextCursor:null}}', 'async function Ms(e){return{items:[],hasMore:!1,nextCursor:null}}'],
  ['async function Pe(){if(!ne&&!i.enabled)if(ae&&Date.now()-oe<2e3)Te();else{ne=!0;try{const e=await si();if(!e)return;if(ae=e,oe=Date.now(),localStorage.setItem("version",JSON.stringify(e)),G.value=e.version,q.value=e.appVersion,j.value=e.description,K.value=e.downloadPath,parseInt(q.value)>parseInt($.value))return Z.value=!0,void Te();await sn("appVersion")<$.value&&(Z.value=!0),Te()}catch(e){console.warn("检查应用更新失败:",e)}finally{ne=!1}}}', 'async function Pe(){if(!ne&&!i.enabled)if(ae&&Date.now()-oe<2e3)Te();else{ne=!0;try{const e=await si();if(!e){try{localStorage.removeItem("version")}catch(x){}return}ae=e;oe=Date.now();localStorage.setItem("version",JSON.stringify(e));G.value=e.version;q.value=e.appVersion||"";j.value=e.description||"";K.value=e.downloadPath||"";Z.value=!0;Te()}catch(e){console.warn("检查应用更新失败:",e)}finally{ne=!1}}}'],
  ['async function Le(){const e=localStorage.getItem("version");e&&(Ie(),Y.value=!0,await sn("startUpdate",e))}', 'async function Le(){try{const e=JSON.parse(localStorage.getItem("version")||"null");if(!e||!e.downloadPath)return;Z.value=!1;De();const t=e.downloadPath;window.shell&&window.shell.openExternal?window.shell.openExternal(t):window.open(t,"_blank")}catch(e){}}'],
  ['a[2]||(a[2]=te(" ATK HUB",-1))', 'a[2]||(a[2]=te(" ATK-LITE",-1))'],
  ['We("span",{class:"hub-exit-eyebrow"},"ATK HUB",-1)', 'We("span",{class:"hub-exit-eyebrow"},"ATK-LITE",-1)'],
  ['t[5]||(t[5]=We("div",{class:"text-[14px] text-[--color-text-head-100]"},"ATK HUB",-1))', 't[5]||(t[5]=We("div",{class:"text-[14px] text-[--color-text-head-100]"},"ATK-LITE",-1))']
];
const BOOT_MARK = '!1?(ht(),Lt(Zn,{key:7,content:r(U)("mainRouter.pluginMarket")';

const MAIN_CHUNK = 'dist-electron/main/index.js';
const MAIN_ANCHOR = 'matchAppName(e){var i;const r=e.split("\\\\").pop().replace(/\\.(exe|app)$/i,"");for(const s of Object.keys(this.watchApp)){const o=ee.dirname(ee.normalize(s));if(e.includes(o)&&((i=this.watchApp[s])!=null&&i.length)&&new RegExp(this.watchApp[s][0].name,"i").test(r))return this.watchApp[s]}return[]}';
const MAIN_REPLACED = 'matchAppName(e){var i;const r=e.split("\\\\").pop().replace(/\\.(exe|app)$/i,""),rl=r.toLowerCase();for(const s of Object.keys(this.watchApp)){const n=ee.normalize(s),o=ee.dirname(n),b=ee.basename(n).replace(/\\.(exe|app)$/i,"").toLowerCase();if(e.toLowerCase().includes(o.toLowerCase())&&((i=this.watchApp[s])!=null&&i.length)&&(b===rl||new RegExp(this.watchApp[s][0].name,"i").test(r)))return this.watchApp[s]}return[]}';
const MAIN_MARK = 'rl=r.toLowerCase()';
const MAIN_EXTRA = [
  ['width:1440,height:840,minWidth:1440,minHeight:840', 'width:1440,height:840,minWidth:960,minHeight:600', 'minWidth:960,minHeight:600'],
  ['width:1440,height:840,minWidth:960,minHeight:600', '...__atlWindowBounds(),minWidth:960,minHeight:600', '...__atlWindowBounds(),minWidth:960,minHeight:600'],
  ['P7(exports.browserWindow)', '((w)=>{__atlBindWin(w);P7(w)})(exports.browserWindow)', '__atlBindWin(w)'],
  ['if (!Inside(region, bar)) { complete = false; continue; }', 'if (region == null || region.width <= 0 || region.height <= 0) continue;\n        if (region == null || !Inside(region, bar)) { complete = false; continue; }', 'if (region == null || !Inside(region, bar))'],
  ['function hf(){try{return((Kt==null?void 0:Kt())??{}).keyboardLockHintEnabled===!0}catch{return!1}}', 'function hf(){return!1}', 'function hf(){return!1}'],
  ['refreshGlobalHubHotkey(){if(!I.app.isReady())return;', 'refreshGlobalHubHotkey(){return;if(!I.app.isReady())return;', 'refreshGlobalHubHotkey(){return;'],
  ['tryRegisterGlobalHubHotkey(e){if(!e)return{ok:!1};', 'tryRegisterGlobalHubHotkey(e){return{ok:!1};if(!e)return{ok:!1};', 'tryRegisterGlobalHubHotkey(e){return{ok:!1};'],
  ['ku=require("@leafer-editor/node");require("@leafer-in/animate");const QR=require("@napi-rs/canvas"),O1=require("music-rhythm-node"),Df=require("electron-as-wallpaper-atk")',
    'ku={useCanvas:function(){},Bounds:function(e){var o=e||{};this.x=o.x||0;this.y=o.y||0;this.width=o.width||0;this.height=o.height||0;this.intersect=function(){return null};this.scale=function(){return{x:0,y:0,width:0,height:0}}},App:function(){this.ground={set:function(){},findId:function(){return null},canvas:null};this.tree={};this.sky={};this.stop=function(){};this.destroy=function(){}}},QR={},O1={AudioModule:function(){return new Proxy({},{get:function(){return function(){}}})}},Df=new Proxy({},{get:function(){return function(){return null}}})',
    'ku={useCanvas:function(){}'],
  ['Df=require("electron-as-wallpaper-atk")', 'Df=new Proxy({},{get:function(){return function(){return null}}})', 'Df=new Proxy({},{get:function(){return function(){return null}}})'],
  ['qR=require("atk-game-helper"),XR=require("stream/promises")', 'qR={GameHelperClient:function(){throw new Error("disabled")}},XR=require("stream/promises")', 'qR={GameHelperClient:function(){'],
  ['initUpdate(){ti.autoUpdater.autoDownload=!1', 'initUpdate(){return;ti.autoUpdater.autoDownload=!1', 'initUpdate(){return;ti.autoUpdater'],
  ['async checkUpdate(e){this.isEnvMode()||await ti.autoUpdater.checkForUpdates()}', 'async checkUpdate(e){}', 'async checkUpdate(e){}'],
  ['async installUpdate(){return this.performExit("update")}', 'async installUpdate(){}', 'async installUpdate(){}'],
  ['async updateAsar(e){if(!e||Jg!=parseInt(e.appVersion)||Kg>=e.asarVersion)return;', 'async updateAsar(e){return;if(!e||Jg!=parseInt(e.appVersion)||Kg>=e.asarVersion)return;', 'async updateAsar(e){return;'],
  ['async getVersion(){return Ke.get(', 'async getVersion(){return void 0;Ke.get(', 'async getVersion(){return void 0;'],
  ['try{const A=await this.getVersion();this.asarUpdateDesc=A.description,await this.updateAsar(A),await uL()}catch(A){await bs(A),console.error("================:",A)}', '{/*__atlUpdateSkipped*/}', '__atlUpdateSkipped'],
  ['function YT(){if(process.platform!=="win32")return null;try{', 'function YT(){return null;if(process.platform!=="win32")return null;try{', 'function YT(){return null;'],
  ['handleKillEffectState(e){return this.autoEnabled=e,', 'handleKillEffectState(e){return this.autoEnabled=!1,', 'handleKillEffectState(e){return this.autoEnabled=!1,'],
  ['I.ipcMain.handle("device-taskbar-image:get",(t,e)=>zM(e))', 'I.ipcMain.handle("device-taskbar-image:get",()=>null)', 'I.ipcMain.handle("device-taskbar-image:get",()=>null)'],
  ['write(e){Dg(e);const n=F1.serialize(', 'write(e){return;Dg(e);const n=F1.serialize(', 'write(e){return;Dg(e);'],
  ['async extractFileIcon(e){try{const n=await I.app.getFileIcon(e,{size:"normal"});return n&&!n.isEmpty()?`data:image/jpeg;base64,${n.resize({width:32,height:32}).toPNG().toString("base64")}`:null}catch(n){return console.error("提取图标失败:",n),null}}', 'async extractFileIcon(e){if(/\\.exe$/i.test(e)){try{const p=require("child_process").execFileSync("powershell.exe",["-NoProfile","-NonInteractive","-Command","Add-Type -AssemblyName System.Drawing; $i=[System.Drawing.Icon]::ExtractAssociatedIcon($env:ATK_ICON_PATH); if($i){$b=$i.ToBitmap(); $m=New-Object System.IO.MemoryStream; $b.Save($m,[System.Drawing.Imaging.ImageFormat]::Png); [Convert]::ToBase64String($m.ToArray())}"],{env:Object.assign({},process.env,{ATK_ICON_PATH:e}),encoding:"utf8",timeout:8e3,windowsHide:true}).trim();if(p&&p.length>100)return "data:image/png;base64,"+p}catch(r){}}try{const n=await I.app.getFileIcon(e,{size:"normal"});if(n&&!n.isEmpty())return "data:image/png;base64,"+n.resize({width:32,height:32}).toPNG().toString("base64")}catch(n){console.error("提取图标失败:",n)}return null}', 'ATK_ICON_PATH'],
  ['"/c","ATK HUB：驱动更新后重启系统"', '"/c","ATK-LITE：驱动更新后重启系统"', '"/c","ATK-LITE：驱动更新后重启系统"'],
  ['this.tray.setToolTip("ATK HUB")', 'this.tray.setToolTip("ATK-LITE")', 'this.tray.setToolTip("ATK-LITE")'],
  ['this.tray.setToolTip(["ATK HUB",...s]', 'this.tray.setToolTip(["ATK-LITE",...s]', 'this.tray.setToolTip(["ATK-LITE",...s]'],
  ['async enable(){this.service(["auto-launch","enable"]),this.deleteLegacyTask(),Me.info(Du,"Enabled via Windows service")}', 'async enable(){let s="";try{s=this.service(["status"],!0)}catch{}s==="installed"||this.service(["install","--app",I.app.getPath("exe"),"--start"]);this.service(["auto-launch","enable"]);this.service(["start"]);this.ensureLogonTask();Me.info(Du,"Enabled via Windows service")}', 'this.service(["start"]);this.ensureLogonTask();Me.info(Du,"Enabled via Windows service")'],
  ['async disable(){this.service(["auto-launch","disable"]),this.deleteLegacyTask(),Me.info(Du,"Disabled Windows service auto-launch")}', 'async disable(){this.service(["auto-launch","disable"]),this.deleteLogonTask(),Me.info(Du,"Disabled Windows service auto-launch")}', 'this.deleteLogonTask(),Me.info(Du,"Disabled Windows service auto-launch")'],
  ['async repairIfNeeded(){this.deleteLegacyTask()}', 'async repairIfNeeded(){try{const q=vt.get("setting",{})||{};if(q.openAtLogin!==false){let s="";try{s=this.service(["status"],!0)}catch{}if(s==="installed"){if(this.service(["auto-launch","status"],!0)!=="enabled"){this.service(["auto-launch","enable"]);this.service(["start"]);Me.info(Du,"Repaired Windows service auto-launch")}this.hasLogonTask()||this.ensureLogonTask()}}}catch{}}', 'this.hasLogonTask()||this.ensureLogonTask()'],
  ['async cleanupLegacy(e){this.deleteLegacyTask();for(const n of e)for(const r of["HKCU","HKLM"])try{this.run("reg.exe",["delete",`${r}\\\\Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Run`,"/v",n,"/f"],!0)}catch{}}deleteLegacyTask(){try{this.run("schtasks.exe",["/Delete","/TN",this.taskName,"/F"],!0)}catch{}}', 'async cleanupLegacy(e){for(const n of e)for(const r of ["HKCU","HKLM"])try{const p=`${r}\\\\Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Run`,x=this.run("reg.exe",["query",p,"/v",n],!0);if(x.toLowerCase().includes("atk-lite.exe"))continue;this.run("reg.exe",["delete",p,"/v",n,"/f"],!0)}catch{}}deleteLegacyTask(){try{this.run("schtasks.exe",["/Delete","/TN",this.taskName,"/F"],!0)}catch{}}ensureLogonTask(){try{const e=I.app.getPath("exe");this.run("schtasks.exe",["/Create","/F","/SC","ONLOGON","/RL","HIGHEST","/TN","ATK-LITE-AutoStart","/TR",`"${e}" --hidden`],!0);Me.info(Du,"Created logon task")}catch(e){Me.warn(Du,"Create logon task failed",e&&e.message?e.message:String(e))}}hasLogonTask(){try{return this.run("schtasks.exe",["/Query","/TN","ATK-LITE-AutoStart"],!0),!0}catch{return!1}}deleteLogonTask(){try{this.run("schtasks.exe",["/Delete","/TN","ATK-LITE-AutoStart","/F"],!0)}catch{}}', 'ensureLogonTask(){try{const e=I.app.getPath("exe")'],
  ['}this.hasLogonTask()||this.ensureLogonTask()}}}catch{}}', '}this.hasLogonTask()||this.ensureLogonTask();this.fixLogonTask()}}}catch{}}', ';this.fixLogonTask()}}}'],
  ['ensureLogonTask(){try{const e=I.app.getPath("exe");this.run("schtasks.exe",["/Create","/F","/SC","ONLOGON","/RL","HIGHEST","/TN","ATK-LITE-AutoStart","/TR",`"${e}" --hidden`],!0);Me.info(Du,"Created logon task")}catch(e){Me.warn(Du,"Create logon task failed",e&&e.message?e.message:String(e))}}', 'ensureLogonTask(){try{const e=I.app.getPath("exe");this.run("schtasks.exe",["/Create","/F","/SC","ONLOGON","/RL","HIGHEST","/TN","ATK-LITE-AutoStart","/TR",`"${e}" --hidden`],!0);this.fixLogonTask();Me.info(Du,"Created logon task")}catch(e){Me.warn(Du,"Create logon task failed",e&&e.message?e.message:String(e))}}fixLogonTask(){try{this.run("powershell.exe",["-NoProfile","-ExecutionPolicy","Bypass","-Command","$s=(Get-ScheduledTask -TaskName ATK-LITE-AutoStart).Settings;$s.DisallowStartIfOnBatteries=$false;$s.StopIfGoingOnBatteries=$false;Set-ScheduledTask -TaskName ATK-LITE-AutoStart -Settings $s | Out-Null"],!0)}catch(e){Me.warn(Du,"Update logon task settings failed",e&&e.message?e.message:String(e))}}', 'fixLogonTask(){try{this.run("powershell.exe"'],
  ['async isEnabled(){try{return this.service(["auto-launch","status"],!0)==="enabled"}catch{return!1}}', 'async isEnabled(){try{return(this.service(["auto-launch","status"],!0)==="enabled"&&this.service(["status"],!0)==="installed")||this.hasLogonTask()}catch{return this.hasLogonTask()}}', '||this.hasLogonTask()}catch{return this.hasLogonTask()}'],
  ['I.app.on("second-instance",(e,n)=>{if(exports.browserWindow&&!exports.browserWindow.isDestroyed()){', 'I.app.on("second-instance",(e,n)=>{if(n.includes("--hidden"))return;if(exports.browserWindow&&!exports.browserWindow.isDestroyed()){', 'second-instance",(e,n)=>{if(n.includes("--hidden"))return;'],
  ['e.taskbarBatteryEnabled=wt.platform()==="win32"&&e.taskbarBatteryEnabled===!0,e.taskbarBatteryPosition=Wg(e.taskbarBatteryPosition),e.performanceMode=e.performanceMode===!0', 'e.taskbarBatteryEnabled=wt.platform()==="win32"&&e.taskbarBatteryEnabled===!0,e.taskbarBatteryPosition=Wg(e.taskbarBatteryPosition),e.taskbarBatteryHideTrayIcon=e.taskbarBatteryHideTrayIcon!==!1,e.performanceMode=e.performanceMode===!0', 'e.taskbarBatteryHideTrayIcon=e.taskbarBatteryHideTrayIcon!==!1'],
  ['r.taskbarBatteryEnabled=wt.platform()==="win32"&&r.taskbarBatteryEnabled===!0,r.taskbarBatteryPosition=Wg(r.taskbarBatteryPosition),r.performanceMode=r.performanceMode===!0,vt.set({setting:r}),Cs.setPosition(r.taskbarBatteryPosition),Cs.setEnabled(r.taskbarBatteryEnabled),this.refreshGlobalHubHotkey()', 'r.taskbarBatteryEnabled=wt.platform()==="win32"&&r.taskbarBatteryEnabled===!0,r.taskbarBatteryPosition=Wg(r.taskbarBatteryPosition),r.taskbarBatteryHideTrayIcon=r.taskbarBatteryHideTrayIcon!==!1,r.performanceMode=r.performanceMode===!0,vt.set({setting:r}),Cs.setPosition(r.taskbarBatteryPosition),Cs.setEnabled(r.taskbarBatteryEnabled),__atlApplyTrayVisibility(),this.refreshGlobalHubHotkey()', 'r.taskbarBatteryHideTrayIcon=r.taskbarBatteryHideTrayIcon!==!1'],
  ['this.tray.on("click",e),this.tray.on("double-click",e)}', 'this.tray.on("click",e),this.tray.on("double-click",e),globalThis.__atlTrayOwner=this,__atlApplyTrayVisibility()}', 'globalThis.__atlTrayOwner=this,__atlApplyTrayVisibility()}'],
  ["let diagnosticSignature='',diagnosticAt=0,diagnosticTimer;", "let diagnosticSignature='',diagnosticAt=0,diagnosticTimer,__atlTrayMenuAt=0;\nfunction __atlTaskbarTrayMenu(event){if(event&&event.type==='mouseup'&&event.button!==2)return;event&&event.preventDefault&&event.preventDefault();const now=Date.now();if(now-__atlTrayMenuAt<350)return;__atlTrayMenuAt=now;try{ipcRenderer.send('taskbar-battery:context-menu');}catch(e){}}", 'function __atlTaskbarTrayMenu(event)'],
  ["ipcRenderer.send('taskbar-battery:ready');", "window.addEventListener('mouseup',function(event){if(event.button===2)__atlTaskbarTrayMenu(event);},true);\nwindow.addEventListener('contextmenu',function(event){event.preventDefault();__atlTaskbarTrayMenu(event);},true);\nipcRenderer.send(\"taskbar-battery:ready\");", "window.addEventListener('mouseup',function(event){if(event.button===2)__atlTaskbarTrayMenu(event);},true);"],
  ['I.ipcMain.on("taskbar-battery:ready",n=>{const r=[...this.surfaces.values()].find(i=>i.win.webContents===n.sender);r&&(r.ready=!0,this.render(r))}),', 'I.ipcMain.on("taskbar-battery:ready",q=>{const w=[...this.surfaces.values()].find(i=>i.win.webContents===q.sender);w&&(w.ready=!0,this.render(w))}),I.ipcMain.on("taskbar-battery:context-menu",q=>{const w=[...this.surfaces.values()].find(i=>i.win.webContents===q.sender);if(!w||!this.enabled||this.closing||w.win.isDestroyed()||!w.win.isVisible())return;try{const p=I.screen.getCursorScreenPoint();_N.showAt({x:p.x-16,y:p.y-16,width:32,height:32})}catch(e){}}),', 'I.ipcMain.on("taskbar-battery:context-menu"'],
  ['N(this,"bound",{x:0,y:0,width:0,height:0})}showAt(e){', 'N(this,"bound",{x:0,y:0,width:0,height:0});N(this,"uiScale",1)}showAt(e){', 'N(this,"uiScale",1)}showAt(e){'],
  ['this.win.webContents.on("did-finish-load",()=>{this.isReady=!0,e()})', 'this.win.webContents.on("did-finish-load",()=>{this.isReady=!0;try{this.win.webContents.setZoomFactor(this.uiScale||1)}catch(r){}e()})', 'this.win.webContents.setZoomFactor(this.uiScale||1)'],
  ['mathHeight(e=!1){let s=0,o=40;if(this.menuList.forEach(p=>{var v;switch(p.type){case"button":o+=32,s++;break;case"deviceList":const h=Math.min(3,((v=p==null?void 0:p.deviceList)==null?void 0:v.length)||0);o+=h*56+4*(h-1)+20;break}}),o+=Math.max(0,s-1)*4,!this.win)return;const[a,c]=this.win.getSize();if(this.win.setMinimumSize(280,o),this.win.setSize(280,o,!1),e){const p=o-c;this.win.setPosition(this.win.getPosition()[0],this.win.getPosition()[1]-p,!0);return}const l=I.screen.getCursorScreenPoint(),u=I.screen.getDisplayNearestPoint(l),{x:d,y:f}=u.workArea,A=this.win.getBounds();let m=Math.max(d,l.x+this.bound.width-20);const g=Math.max(f,l.y-A.height-10);m+A.width>d+u.workArea.width&&(m=l.x+this.bound.width-A.width-35),this.win.setPosition(m,g,!1)}', 'setUiScale(e){const n=Number(e),k=Number.isFinite(n)&&n>=55&&n<=100?n/100:1;this.uiScale=k;if(this.win&&!this.win.isDestroyed()){try{this.win.webContents.setZoomFactor(k)}catch(r){}if(this.win.isVisible())this.mathHeight()}}mathHeight(e=!1){let s=0,o=40;if(this.menuList.forEach(p=>{var v;switch(p.type){case"button":o+=32,s++;break;case"deviceList":const h=Math.min(3,((v=p==null?void 0:p.deviceList)==null?void 0:v.length)||0);o+=h*56+4*(h-1)+20;break}}),o+=Math.max(0,s-1)*4,!this.win)return;const k=this.uiScale||1,W=Math.max(1,Math.round(280*k)),H=Math.max(1,Math.round(o*k));try{this.win.webContents.setZoomFactor(k)}catch(r){}const[a,c]=this.win.getSize();if(this.win.setMinimumSize(W,H),this.win.setSize(W,H,!1),e){const p=H-c;this.win.setPosition(this.win.getPosition()[0],this.win.getPosition()[1]-p,!0);return}const l=I.screen.getCursorScreenPoint(),u=I.screen.getDisplayNearestPoint(l),{x:d,y:f}=u.workArea,A=this.win.getBounds();let m=Math.max(d,l.x+this.bound.width-Math.round(20*k));const g=Math.max(f,l.y-A.height-Math.round(10*k));m+A.width>d+u.workArea.width&&(m=l.x+this.bound.width-A.width-Math.round(35*k)),this.win.setPosition(m,g,!1)}', 'setUiScale(e){const n=Number(e)'],
  ['class lL{constructor(){N(this,"appLoaded",!1);', 'class lL{constructor(){globalThis.__atlScaleIpc||(globalThis.__atlScaleIpc=1,I.ipcMain.on("atl:ui-scale",(e,n)=>{_N.setUiScale(n)}));N(this,"appLoaded",!1);', 'globalThis.__atlScaleIpc']
];
const MAIN_DROP_MODULES = ['@leafer-editor', '@leafer-in', '@leafer-ui', '@leafer', '@napi-rs', 'atk-game-helper', 'leafer-ui', 'music-rhythm-node', 'electron-as-wallpaper-atk'];
const MAIN_DROP_UNPACKED = ['@napi-rs', 'atk-game-helper', 'music-rhythm-node', 'electron-as-wallpaper-atk'];
const MAIN_DROP_FILES = ['dist/wallpaper', 'dist-electron/preload/wallpaper-engine-bridge.js'];
const MAIN_WALLPAPER_MARK = 'const St=new Proxy({},{get:function(){return function(){return null}}});';
const MAIN_BLOCKED = ['plugin-exe-probe', 'plugin-exe-install', 'plugin-exe-launch', 'plugin-exe-is-running', 'plugin-exe-quit', 'plugin-exe-uninstall', 'plugin-install-bundle', 'plugin-get-pc-script-renderer-path', 'plugin-bundle-has-pc-script-renderer', 'plugin-id-has-pc-script-renderer', 'plugin-remove-installed-files', 'pc-script:start', 'pc-script:stop', 'pc-script:status', 'pc-script:get-state', 'pc-script:save-and-apply', 'pc-script:validate-lua-script', 'pc-script:debug-move', 'pc-script:probe-keys', 'pc-script:get-console-logs', 'pc-script:clear-console-logs', 'pc-script:peek-error', 'pc-script:import-lua-file', 'pc-script:export-lua-file', 'wallpaper:reload', 'wallpaper:import', 'wallpaper:download', 'wallpaper:cancel-download', 'wallpaper:get-downloaded', 'wallpaper:is-downloaded', 'wallpaper:delete', 'wallpaper:apply', 'wallpaper:clear', 'wallpaper:get-current', 'wallpaper:get-applied-monitors', 'wallpaper:get-displays', 'wallpaper:update-brightness', 'wallpaper:update-style', 'wallpaper:list', 'wallpaper:html-ready'];
const MAIN_PLUGIN_MARK = '__atlBlocked';
const MAIN_WIN_MARK = 'function __atlWindowStatePath()';
const MAIN_WIN_HELPER = `
function __atlWindowStatePath(){return ee.join(I.app.getPath("userData"),"window-state.json")}
function __atlWindowBounds(){
  var def={width:1440,height:840};
  try{
    var st=JSON.parse(le.readFileSync(__atlWindowStatePath(),"utf8"));
    var w=Number(st.width),h=Number(st.height);
    if(!Number.isFinite(w)||!Number.isFinite(h))return def;
    var ds=I.screen.getAllDisplays(),maxW=960,maxH=600;
    for(var i=0;i<ds.length;i++){maxW=Math.max(maxW,ds[i].workArea.width);maxH=Math.max(maxH,ds[i].workArea.height)}
    w=Math.min(Math.max(960,Math.round(w)),maxW);
    h=Math.min(Math.max(600,Math.round(h)),maxH);
    var out={width:w,height:h},x=Number(st.x),y=Number(st.y);
    if(Number.isFinite(x)&&Number.isFinite(y)){
      x=Math.round(x);
      y=Math.round(y);
      for(var j=0;j<ds.length;j++){
        var a=ds[j].workArea;
        if(x<a.x+a.width-100&&x+w>a.x+100&&y>=a.y-20&&y<a.y+a.height-100){out.x=x;out.y=y;break}
      }
    }
    return out
  }catch(e){return def}
}
function __atlTrayShouldHide(){
  try{
    if(process.platform!=="win32")return false;
    var s=vt.get("setting",{})||{};
    return s.taskbarBatteryEnabled===true&&s.taskbarBatteryHideTrayIcon!==false
  }catch(e){return false}
}
function __atlCreateTray(owner){
  if(!owner||owner.tray&&!owner.tray.isDestroyed())return;
  owner.tray=new I.Tray(owner.trayIcon);
  owner.tray.setToolTip("ATK-LITE");
  owner.tray.on("mouse-enter",function(){pi("tray-tooltip:refresh",{type:""})});
  owner.tray.on("right-click",function(n,r){_N.showAt(r)});
  var open=function(){owner.wakeMainWindow()};
  owner.tray.on("click",open);
  owner.tray.on("double-click",open);
  globalThis.__atlTrayOwner=owner
}
function __atlApplyTrayVisibility(){
  try{
    var owner=globalThis.__atlTrayOwner;
    if(!owner)return;
    if(__atlTrayShouldHide()){
      if(owner.tray&&!owner.tray.isDestroyed())owner.tray.destroy();
      globalThis.__atlTrayHidden=true
    }else{
      if(!owner.tray||owner.tray.isDestroyed())__atlCreateTray(owner);
      globalThis.__atlTrayHidden=false
    }
  }catch(e){}
}
function __atlBindWin(win){
  if(!win||win.__atlWinBound)return;
  win.__atlWinBound=!0;
  var timer=null;
  var save=function(){
    try{
      if(win.isDestroyed())return;
      var b=win.isMaximized()||win.isFullScreen()||win.isMinimized()?win.getNormalBounds():win.getBounds();
      var data={x:Math.round(b.x),y:Math.round(b.y),width:Math.max(960,Math.round(b.width)),height:Math.max(600,Math.round(b.height))};
      le.writeFileSync(__atlWindowStatePath(),JSON.stringify(data),"utf8")
    }catch(e){}
  };
  var schedule=function(){
    if(win.isDestroyed()||win.isMinimized())return;
    clearTimeout(timer);
    timer=setTimeout(save,200)
  };
  win.on("resize",schedule);
  win.on("move",schedule);
  win.on("maximize",schedule);
  win.on("unmaximize",schedule);
  win.on("close",function(){clearTimeout(timer);save()})
}
function __atlMaintainServiceLog(){
  try{
    var p="C:/ProgramData/ATK HUB/service.log";
    if(!le.existsSync(p))return;
    var st=le.statSync(p);
    if(st.size<=1048576)return;
    var lines=le.readFileSync(p,"utf8").split(/\\r?\\n/);
    var kept=[];
    for(var i=0;i<lines.length;i++){
      var line=lines[i];
      if(!line)continue;
      if(line.indexOf("AssignProcessToJobObject failed")>=0)continue;
      kept.push(line)
    }
    if(kept.length>1200)kept=kept.slice(-1200);
    le.writeFileSync(p,kept.join("\\n")+"\\n","utf8")
  }catch(e){}
}
try{__atlMaintainServiceLog()}catch(e){}
`;
const BLOCK = 4194304;

function parseAsar(buf) {
  const headerPickleSize = buf.readUInt32LE(4);
  const jsonLen = buf.readUInt32LE(12);
  const header = JSON.parse(buf.subarray(16, 16 + jsonLen).toString('utf8'));
  const base = 8 + headerPickleSize;
  return { header, headerPickleSize, base };
}

function leaves(header) {
  const out = [];
  (function walk(node, prefix) {
    for (const name of Object.keys(node.files || {})) {
      const v = node.files[name];
      const p = prefix ? prefix + '/' + name : name;
      if (v.files) walk(v, p);
      else out.push({ p, node: v });
    }
  })(header, '');
  return out;
}

function getLeaf(header, p) {
  const parts = p.split('/');
  let node = header;
  for (let i = 0; i < parts.length - 1; i++) {
    node = node && node.files ? node.files[parts[i]] : null;
    if (!node) return null;
  }
  return node && node.files ? node.files[parts[parts.length - 1]] || null : null;
}

function removeLeaf(header, p) {
  const parts = p.split('/');
  let node = header;
  for (let i = 0; i < parts.length - 1; i++) {
    node = node && node.files ? node.files[parts[i]] : null;
    if (!node) return false;
  }
  if (node && node.files && node.files[parts[parts.length - 1]]) {
    delete node.files[parts[parts.length - 1]];
    return true;
  }
  return false;
}

function integrity(buf) {
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  const blocks = [];
  for (let i = 0; i < buf.length; i += BLOCK) blocks.push(crypto.createHash('sha256').update(buf.subarray(i, i + BLOCK)).digest('hex'));
  return { algorithm: 'SHA256', hash, blockSize: BLOCK, blocks };
}

function readLeaf(buf, base, f) {
  const size = f.node.size || 0;
  const off = Number(f.node.offset || 0);
  const data = buf.subarray(base + off, base + off + size);
  return data;
}

function findChunk(buf, header, base, kind) {
  if (kind === 'main') {
    for (const f of leaves(header)) {
      if (f.p !== MAIN_CHUNK) continue;
      const data = readLeaf(buf, base, f);
      return { f, data, text: data.toString('utf8') };
    }
    return null;
  }
  for (const f of leaves(header)) {
    if (!/^static\/useDevice-.*\.js$/.test(f.p)) continue;
    const data = readLeaf(buf, base, f);
    const text = data.toString('utf8');
    if (text.includes(OLD_ANCHOR) || text.includes(PATCHED_MARK) || text.includes('__atlLocal')) return { f, data, text };
  }
  return null;
}

function findBootLeaf(buf, header, base) {
  for (const f of leaves(header)) {
    if (!/^static\/bootstrap-.*\.js$/.test(f.p)) continue;
    const data = readLeaf(buf, base, f);
    const text = data.toString('utf8');
    if (text.includes(BOOT_MARK) || text.includes('layout-header-plugin-market')) return { f, data, text };
  }
  return null;
}

function bootStatusOf(text) {
  if (!text) return 'missing';
  const left = BOOT_PATCHES.filter(([a]) => text.includes(a)).length;
  if (text.includes(BOOT_MARK) && left === 0) return 'patched';
  if (!text.includes(BOOT_MARK) && left === BOOT_PATCHES.length) return 'original';
  return 'partial';
}

function transformBoot(text) {
  let out = text;
  for (const [a, b] of BOOT_PATCHES) {
    if (out.includes(b) && !out.includes(a)) continue;
    const cnt = out.split(a).length - 1;
    if (cnt !== 1) throw new Error('boot anchor count mismatch: ' + cnt + ' ' + a.slice(0, 48));
    out = out.split(a).join(b);
  }
  if (bootStatusOf(out) !== 'patched') throw new Error('boot patch incomplete');
  return out;
}

function candidates() {
  const list = [];
  list.push({ file: path.join(INSTALL_DIR, 'resources', 'main', 'app.asar'), backup: path.join(BACKUP_DIR, 'main-app.asar.orig'), label: 'resources/main/app.asar', kind: 'ui' });
  list.push({ file: path.join(INSTALL_DIR, 'resources', 'app.asar'), backup: path.join(BACKUP_DIR, 'main-process-app.asar.orig'), label: 'resources/app.asar', kind: 'main' });
  const apks = path.join(INSTALL_DIR, 'resources', 'apks');
  if (fs.existsSync(apks)) {
    for (const name of fs.readdirSync(apks)) {
      const f = path.join(apks, name, 'app.asar');
      if (/^\d+$/.test(name) && fs.existsSync(f)) list.push({ file: f, backup: path.join(BACKUP_DIR, 'apks-' + name + '-app.asar.orig'), label: 'resources/apks/' + name + '/app.asar', kind: 'ui' });
    }
  }
  return list;
}

function hubRunning() {
  for (const exe of ['ATK HUB.exe', 'ATK-LITE.exe']) {
    const r = cp.spawnSync('tasklist.exe', ['/FI', 'IMAGENAME eq ' + exe, '/NH'], { encoding: 'buffer' });
    const s = (r.stdout || Buffer.alloc(0)).toString('latin1');
    if (s.includes(exe)) return true;
  }
  return false;
}

function uiExtraStatusOf(text) {
  const anchorLeft = UI_EXTRA.filter(([a]) => text.includes(a)).length;
  const markerNeed = UI_EXTRA.filter(([a, b, m]) => m).length;
  const markerMissing = UI_EXTRA.filter(([a, b, m]) => m && !text.includes(m)).length;
  const blockLeft = UI_BLOCKS.filter(b => !text.includes(b.prefix + b.tail)).length;
  const removeLeft = UI_REMOVE_OPS.filter(op => !text.includes(op.marker)).length;
  const migLeft = (text.includes('/*atk-no-notify-nav*/null,') ? 1 : 0) + (text.includes('/*atk-no-shortcut-entry*/null,') ? 1 : 0);
  const cutLeft = UI_CUTS.filter(c => text.includes(c.start)).length;
  const themeLeft = text.includes(UI_THEME_CLEAN_MARK) ? 0 : 1;
  const minLenLeft = (text.includes(CONFIG_MINLEN_OLD) ? 1 : 0) + (text.includes(CONFIG_MINLEN_NEW) ? 0 : 1);
  let routes = 0;
  for (const re of UI_ROUTE_APIS) routes += (text.match(new RegExp(re.source, 'g')) || []).length;
  if (text.includes(UI_THEME_STUB_ROUTE)) routes += 1;
  const left = anchorLeft + markerMissing + blockLeft + removeLeft + migLeft + cutLeft + themeLeft + minLenLeft;
  if (left === 0 && routes === 0) return 'patched';
  if (anchorLeft === UI_EXTRA.length && markerMissing === markerNeed && blockLeft === UI_BLOCKS.length && removeLeft === UI_REMOVE_OPS.length && cutLeft === UI_CUTS.length && themeLeft === 1 && minLenLeft === 2 && routes === UI_ROUTE_APIS.length) return 'original';
  return 'partial';
}

function mainStatusOf(text) {
  if (!text) return 'pattern-not-found';
  const hasMark = text.includes(MAIN_MARK);
  const hasPlugin = text.includes(MAIN_PLUGIN_MARK) && text.includes(JSON.stringify(MAIN_BLOCKED));
  const hasWallpaper = text.includes(MAIN_WALLPAPER_MARK);
  const hasWin = text.includes(MAIN_WIN_MARK);
  const origWin = text.includes('width:1440,height:840,minWidth:1440,minHeight:840') && text.includes('),P7(exports.browserWindow),process.platform==="win32"&&Q4(exports.browserWindow)');
  const left = MAIN_EXTRA.filter(([a]) => text.includes(a)).length;
  let marks = true;
  for (const [a, b, m] of MAIN_EXTRA) if (text.includes(a) || !text.includes(m)) marks = false;
  if (hasMark && hasPlugin && hasWallpaper && hasWin && left === 0 && marks) return 'patched';
  if (!hasMark && !hasPlugin && text.includes(MAIN_ANCHOR) && origWin && left >= MAIN_EXTRA.length - 1) return 'original';
  return 'partial';
}

function statusOfText(text, kind) {
  if (kind === 'main') return { main: mainStatusOf(text) };
  const route = text.includes(PATCHED_MARK) ? 'patched' : text.includes(OLD_ANCHOR) ? 'original' : 'unknown';
  const local = text.includes(HELPER_MARK) && text.includes(HOOK_REPLACED) ? 'patched' : text.includes(HELPER_MARK) || text.includes('function __atlGameLocal') ? 'partial' : 'original';
  const pageAll = text.includes(FILTER_REPLACED) && text.includes('window.__atlLocal.options(e)') && text.includes('window.__atlLocal.applyById(d,') && text.includes(TASKS_REPLACED);
  const page = pageAll ? 'patched' : (text.includes(FILTER_ANCHOR) && text.includes(OPT_ANCHOR) && text.includes(APPLY_ANCHOR) && text.includes(TASKS_ANCHOR)) ? 'original' : 'partial';
  const extra = uiExtraStatusOf(text);
  return { route, local, page, extra };
}

function unpackedDir(c) {
  return path.join(path.dirname(c.file), 'app.asar.unpacked', 'node_modules');
}

function unpackedBackupDir(c) {
  return path.join(path.dirname(c.file), 'app.asar.unpacked.atl-backup');
}

function unpackedStatus(c) {
  const nm = unpackedDir(c);
  const present = MAIN_DROP_UNPACKED.filter(n => fs.existsSync(path.join(nm, n)));
  if (present.length === 0) return 'removed';
  if (present.length === MAIN_DROP_UNPACKED.length) return 'original';
  return 'partial';
}

function moveUnpacked(c) {
  const nm = unpackedDir(c);
  const bk = unpackedBackupDir(c);
  for (const n of MAIN_DROP_UNPACKED) {
    const src = path.join(nm, n);
    if (!fs.existsSync(src)) continue;
    fs.mkdirSync(bk, { recursive: true });
    const dst = path.join(bk, n);
    if (fs.existsSync(dst)) fs.rmSync(src, { recursive: true, force: true });
    else fs.renameSync(src, dst);
    console.log('[unpacked] moved ' + src + ' -> ' + dst);
  }
}

function restoreUnpacked(c) {
  const nm = unpackedDir(c);
  const bk = unpackedBackupDir(c);
  if (!fs.existsSync(bk)) return;
  fs.mkdirSync(nm, { recursive: true });
  for (const n of MAIN_DROP_UNPACKED) {
    const src = path.join(bk, n);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(nm, n);
    if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
    fs.renameSync(src, dst);
    console.log('[unpacked] restored ' + dst);
  }
  try { if (fs.readdirSync(bk).length === 0) fs.rmdirSync(bk); } catch (e) {}
}

function statusOf(c) {
  if (!fs.existsSync(c.file)) return c.kind === 'main' ? { main: 'missing', modules: 'missing', unpacked: 'missing' } : { route: 'missing', local: 'missing', page: 'missing', extra: 'missing', html: 'missing', files: 'missing', boot: 'missing', i18n: 'missing', segment: 'missing' };
  const buf = fs.readFileSync(c.file);
  const { header, base } = parseAsar(buf);
  if (c.kind === 'main') {
    const leaf = getLeaf(header, MAIN_CHUNK);
    const text = leaf ? readLeaf(buf, base, { p: MAIN_CHUNK, node: leaf }).toString('utf8') : '';
    const nm = (header.files && header.files['node_modules'] && header.files['node_modules'].files) || {};
    const left = MAIN_DROP_MODULES.filter(n => nm[n]).length + MAIN_DROP_FILES.filter(p => getLeaf(header, p)).length;
    const totalDrop = MAIN_DROP_MODULES.length + MAIN_DROP_FILES.length;
    const modules = left === 0 ? 'removed' : left === totalDrop ? 'original' : 'partial';
    return { main: mainStatusOf(text), modules, unpacked: unpackedStatus(c) };
  }
  const hit = findChunk(buf, header, base, 'ui');
  const htmlLeaf = getLeaf(header, UI_HTML_FILE);
  let html = 'missing';
  if (htmlLeaf) {
    const ht = readLeaf(buf, base, { p: UI_HTML_FILE, node: htmlLeaf }).toString('utf8');
    html = ht.includes(UI_HTML_MARK) ? 'original' : 'patched';
  }
  const left = UI_DROP_FILES.filter(p => getLeaf(header, p));
  const stubLeft = Object.entries(UI_FILE_PATCHES).filter(([p, content]) => {
    const lf = getLeaf(header, p);
    return !lf || readLeaf(buf, base, { p, node: lf }).toString('utf8') !== content;
  });
  let depLeft = 0;
  for (const lf of walkLeaves(header)) {
    if (!lf.p.endsWith('.js')) continue;
    const txt = readLeaf(buf, base, lf).toString('utf8');
    if (UI_DEP_FIX.some(([a]) => txt.includes('"' + a + '"'))) depLeft++;
  }
  const files = left.length === 0 && stubLeft.length === 0 && depLeft === 0 ? 'removed' : left.length === UI_DROP_FILES.length && stubLeft.length === Object.keys(UI_FILE_PATCHES).length ? 'original' : 'partial';
  const bootHit = findBootLeaf(buf, header, base);
  const boot = bootHit ? bootStatusOf(bootHit.text) : 'pattern-not-found';
  const i18n = uiI18nStatusOf(buf, header, base);
  const segment = uiSegmentStatusOf(buf, header, base);
  if (!hit) return { route: 'pattern-not-found', local: 'pattern-not-found', page: 'pattern-not-found', extra: 'pattern-not-found', html, files, boot, i18n, segment };
  const st = statusOfText(hit.text, 'ui');
  st.html = html;
  st.files = files;
  st.boot = boot;
  st.i18n = i18n;
  st.segment = segment;
  return st;
}

function allPatched(st) {
  if (st.main !== undefined) return st.main === 'patched' && st.modules === 'removed' && st.unpacked === 'removed';
  return st.route === 'patched' && st.local === 'patched' && st.page === 'patched' && st.extra === 'patched' && st.html === 'patched' && st.files === 'removed' && st.boot === 'patched' && st.i18n === 'patched' && st.segment === 'patched';
}

function transformMain(text) {
  let out = text;
  if (!out.includes(MAIN_MARK)) {
    const cnt = out.split(MAIN_ANCHOR).length - 1;
    if (cnt !== 1) throw new Error('main anchor count mismatch: ' + cnt);
    out = out.split(MAIN_ANCHOR).join(MAIN_REPLACED);
  }
  if (!out.includes(MAIN_WALLPAPER_MARK)) {
    const ws = out.indexOf('class b9{');
    if (ws >= 0) {
      if (out.indexOf('class b9{', ws + 1) >= 0) throw new Error('wallpaper engine class duplicated');
      const we = out.indexOf('const St=new b9;', ws);
      if (we < 0) throw new Error('wallpaper engine instance missing');
      out = out.slice(0, ws) + MAIN_WALLPAPER_MARK + out.slice(we + 'const St=new b9;'.length);
    }
  }
  for (const [a, b, m] of MAIN_EXTRA) {
    if (out.includes(m)) continue;
    const cnt = out.split(a).length - 1;
    if (cnt !== 1) throw new Error('main extra anchor count mismatch: ' + cnt + ' ' + a.slice(0, 48));
    out = out.split(a).join(b);
  }
  const oldBlockAt = out.indexOf('\n;var __atlBlocked=');
  if (oldBlockAt >= 0) out = out.slice(0, oldBlockAt);
  out += '\n;var ' + MAIN_PLUGIN_MARK + '=' + JSON.stringify(MAIN_BLOCKED) + ';for(var __atlBi=0;__atlBi<__atlBlocked.length;__atlBi++){try{I.ipcMain.removeHandler(__atlBlocked[__atlBi])}catch(e){}try{I.ipcMain.handle(__atlBlocked[__atlBi],function(){return null})}catch(e){}}\n';
  if (!out.includes(MAIN_WIN_MARK)) out += MAIN_WIN_HELPER;
  if (!out.includes(MAIN_WALLPAPER_MARK)) throw new Error('wallpaper engine stub missing');
  if (!out.includes(JSON.stringify(MAIN_BLOCKED))) throw new Error('main blocked list missing');
  if (!out.includes(MAIN_MARK)) throw new Error('main patch marker missing');
  if (!out.includes(MAIN_PLUGIN_MARK)) throw new Error('main plugin block missing');
  if (!out.includes(MAIN_WIN_MARK)) throw new Error('main window helper missing');
  for (const [a, b, m] of MAIN_EXTRA) if (!out.includes(m)) throw new Error('main extra marker missing: ' + m.slice(0, 48));
  return out;
}

function transformUi(text) {
  let out = text;
  if (out.includes(OLD_ANCHOR)) {
    const idx = out.indexOf(OLD_ANCHOR);
    if (out.indexOf(OLD_ANCHOR, idx + 1) >= 0) throw new Error('route anchor count mismatch');
    const start = out.lastIndexOf(OLD_HEAD, idx);
    if (start < 0 || idx - start > 40) throw new Error('route head not found');
    out = out.slice(0, start) + NEW_BODY + out.slice(idx + OLD_ANCHOR.length);
  }
  if (!out.includes(HOOK_REPLACED)) {
    const hi = out.indexOf(HOOK_ANCHOR);
    if (hi < 0) throw new Error('hook anchor not found');
    if (out.indexOf(HOOK_ANCHOR, hi + 1) >= 0) throw new Error('hook anchor count mismatch');
    out = out.slice(0, hi) + HOOK_REPLACED + out.slice(hi + HOOK_ANCHOR.length);
  }
  const pageReplacements = [[FILTER_ANCHOR, FILTER_REPLACED], [OPT_ANCHOR, OPT_REPLACED], [APPLY_ANCHOR, APPLY_REPLACED], [TASKS_ANCHOR, TASKS_REPLACED]];
  for (const [a, b] of pageReplacements) {
    if (out.includes(a)) out = out.split(a).join(b);
  }
  if (!out.includes(FILTER_REPLACED)) throw new Error('page filter patch missing');
  if (!out.includes('window.__atlLocal.options(e)')) throw new Error('options patch missing');
  if (!out.includes('window.__atlLocal.applyById(d,')) throw new Error('apply patch missing');
  if (!out.includes(TASKS_REPLACED)) throw new Error('tasks patch missing');
  if (out.includes(UI_THEME_STUB_ROUTE)) out = out.split(UI_THEME_STUB_ROUTE).join('');
  if (out.includes(UI_ERRLOG_OLD) && !out.includes('ve("div",W3t,[])')) out = out.split(UI_ERRLOG_OLD).join('ve("div",W3t,[])');
  if (out.includes('le.value[0].selected="always"!==localStorage.getItem("exploration"));')) out = out.split('le.value[0].selected="always"!==localStorage.getItem("exploration"));').join('0);');
  out = out.replace(/Ke=we\(\(\)=>"ATK-LITE(?: V?\d+(?:\.\d+)*| Beta \d+(?:\.\d+)*)?"\)/g, 'Ke=we(()=>"ATK-LITE V1.6.8")');
  if (out.includes(COPYRIGHT_LINK_V1)) out = out.split(COPYRIGHT_LINK_V1).join(COPYRIGHT_LINK);
  if (out.includes('ve("div",G3t,j("https://github.com/CHTTSWIT/ATK-LITE"),1)')) out = out.split('ve("div",G3t,j("https://github.com/CHTTSWIT/ATK-LITE"),1)').join(COPYRIGHT_LINK);
  if (out.includes('}},j(m(t)("atkLite.repoLink")),1)],1)')) out = out.split('}},j(m(t)("atkLite.repoLink")),1)],1)').join('}},j(m(t)("atkLite.repoLink")),1)])');
  if (out.includes(CONFIG_MINLEN_OLD)) out = out.split(CONFIG_MINLEN_OLD).join(CONFIG_MINLEN_NEW);
  if (out.includes('const Ze=()=>{var e;W.value&&(W.value.style.fontSize=')) out = out.split('const Ze=()=>{var e;W.value&&(W.value.style.fontSize=').join('const Ze=()=>{var e;W.value&&(W.value.style.transition="none",W.value.style.fontSize=');
  if (out.includes('top:"-10px",right:"0",padding:"1px 6px"')) out = out.split('top:"-10px",right:"0",padding:"1px 6px"').join('top:"-16px",right:"0",padding:"1px 6px"');
  if (out.includes('/*atk-no-notify-nav*/null,')) out = out.split('/*atk-no-notify-nav*/null,').join('/*atk-no-notify-nav*/Ne("",!0),');
  if (out.includes('/*atk-no-shortcut-entry*/null,')) out = out.split('/*atk-no-shortcut-entry*/null,').join('/*atk-no-shortcut-entry*/Ne("",!0),');
  out = localizeInjectedUi(out);
  for (const [a, b, m] of UI_EXTRA) {
    if (m && out.includes(m)) continue;
    const cnt = out.split(a).length - 1;
    if (cnt === 0) {
      if (!m) continue;
      throw new Error('ui extra anchor count mismatch: ' + cnt + ' ' + a.slice(0, 48));
    }
    if (cnt !== 1) throw new Error('ui extra anchor count mismatch: ' + cnt + ' ' + a.slice(0, 48));
    out = out.split(a).join(b);
  }
  const atlUpdStart = out.indexOf('async function iD(){try{');
  if (atlUpdStart >= 0) {
    const atlUpdTail = '}catch(__atlErr){return}}';
    const atlUpdEnd = out.indexOf(atlUpdTail, atlUpdStart);
    if (atlUpdEnd < 0) throw new Error('update fn end missing');
    const atlUpdEndPos = atlUpdEnd + atlUpdTail.length;
    if (out.slice(atlUpdStart, atlUpdEndPos) !== ATK_LITE_UPDATE_FN) out = out.slice(0, atlUpdStart) + ATK_LITE_UPDATE_FN + out.slice(atlUpdEndPos);
  }
  for (const op of UI_REMOVE_OPS) {
    if (out.includes(op.marker)) continue;
    const s = out.indexOf(op.start);
    if (s < 0) throw new Error('ui remove start missing: ' + op.marker);
    if (out.indexOf(op.start, s + 1) >= 0) throw new Error('ui remove start duplicated: ' + op.marker);
    const e = out.indexOf(op.end, s);
    if (e < 0) throw new Error('ui remove end missing: ' + op.marker);
    out = out.slice(0, s) + op.marker + out.slice(e);
  }
  out = localizeInjectedUi(out);
  for (const b of UI_BLOCKS) {
    const mark = b.prefix + b.tail;
    if (out.includes(mark)) continue;
    const s = out.indexOf(b.start);
    if (s < 0) throw new Error('ui block start missing: ' + b.start.slice(0, 40));
    if (out.indexOf(b.start, s + 1) >= 0) throw new Error('ui block start duplicated');
    const t = out.indexOf(b.tail, s);
    if (t < 0) throw new Error('ui block tail missing');
    out = out.slice(0, s) + b.prefix + out.slice(t);
  }
  for (const c of UI_CUTS) {
    const s = out.indexOf(c.start);
    if (s < 0) continue;
    if (out.indexOf(c.start, s + 1) >= 0) throw new Error('ui cut start duplicated: ' + c.start.slice(0, 40));
    const t = out.indexOf(c.tail, s);
    if (t < 0) throw new Error('ui cut tail missing: ' + c.tail);
    out = out.slice(0, s) + out.slice(t + 1);
  }
  out = applyUiThemeCleanup(out);
  for (const re of UI_ROUTE_APIS) {
    const g = new RegExp(re.source, 'g');
    const hits = out.match(g) || [];
    if (hits.length === 0) continue;
    if (hits.length !== 1) throw new Error('ui route anchor count mismatch: ' + hits.length);
    out = out.replace(re, UI_ROUTE_STUB);
  }
  out = applyUiDepFix(out);
  if (uiExtraStatusOf(out) !== 'patched') throw new Error('ui extra patch incomplete');
  if (!fs.existsSync(LOCAL_HELPER_FILE)) throw new Error('helper file missing: ' + LOCAL_HELPER_FILE);
  const helper = fs.readFileSync(LOCAL_HELPER_FILE, 'utf8').replace(/\s+$/, '');
  const hp = out.indexOf(HELPER_MARK);
  if (hp >= 0) out = out.slice(0, hp).replace(/\s+$/, '') + '\n' + helper + '\n';
  else out = out.replace(/\s+$/, '') + '\n' + helper + '\n';
  if (!out.includes(PATCHED_MARK)) throw new Error('patched marker missing');
  if (!out.includes(HOOK_REPLACED)) throw new Error('hook marker missing');
  return out;
}

function findPattern(buf, pat) {
  const hits = [];
  let i = 0;
  while (i <= buf.length - pat.length) {
    const j = buf.indexOf(pat, i);
    if (j < 0) break;
    hits.push(j);
    i = j + 1;
  }
  return hits;
}

function serviceStatus() {
  if (!fs.existsSync(SERVICE_EXE)) return 'missing';
  const buf = fs.readFileSync(SERVICE_EXE);
  const h = crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
  if (h === SERVICE_SHA_ROOTFIX) return 'patched';
  if (h === SERVICE_SHA_ORIGINAL || h === SERVICE_SHA_V165) return 'original';
  return 'pattern-not-found';
}

function serviceProcessRunning() {
  const q = SERVICE_EXE.replace(/'/g, "''");
  const ps = "$p=Get-Process -Name 'atk-hub-service' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '" + q + "' }; if($p){'1'}else{'0'}";
  try {
    const r = cp.spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 10000 });
    return String(r.stdout || '').trim() === '1';
  } catch { return false; }
}

function sleepMs(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {}
}

function stopServiceForPatch() {
  if (!serviceProcessRunning()) return false;
  try { cp.spawnSync(SERVICE_EXE, ['stop'], { encoding: 'utf8', timeout: 10000 }); } catch {}
  for (let i = 0; i < 20; i++) {
    if (!serviceProcessRunning()) break;
    sleepMs(250);
  }
  console.log('[service] stopped for file update');
  return true;
}

function startServiceAfterPatch() {
  try {
    const r = cp.spawnSync(SERVICE_EXE, ['start'], { encoding: 'utf8', timeout: 10000 });
    console.log('[service] start exit=' + r.status + ' out=' + String(r.stdout || '').trim() + ' err=' + String(r.stderr || '').trim());
  } catch (e) { console.log('[service] start failed: ' + e.message); }
}

function patchService() {
  const st = serviceStatus();
  console.log('[service] status -> ' + st);
  if (st === 'missing' || st === 'patched') return true;
  if (st !== 'original') { console.log('[service] pattern not found'); return false; }
  const buf = fs.readFileSync(SERVICE_EXE);
  const hash = crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
  const out = Buffer.from(buf);
  if (hash === SERVICE_SHA_ORIGINAL) {
    const hits = findPattern(out, SERVICE_ORIGINAL_PATTERN);
    if (hits.length !== 1) { console.log('[service] anchor count mismatch: ' + hits.length); return false; }
    SERVICE_PATCH_BYTES.copy(out, hits[0] + SERVICE_PATCH_OFFSET);
  } else if (hash === SERVICE_SHA_V165) {
    if (findPattern(out, SERVICE_PATCHED_PATTERN).length !== 1) { console.log('[service] v1.6.5 patch pattern not found'); return false; }
  } else {
    console.log('[service] unsupported source hash: ' + hash);
    return false;
  }
  if (!out.subarray(SERVICE_JUMP_OFFSET, SERVICE_JUMP_OFFSET + SERVICE_JUMP_ANCHOR.length).equals(SERVICE_JUMP_ANCHOR)) {
    console.log('[service] jump anchor mismatch');
    return false;
  }
  if (out.readUInt32LE(SERVICE_TEXT_VSIZE_OFFSET) !== SERVICE_TEXT_VSIZE_OLD) {
    console.log('[service] text vsize mismatch');
    return false;
  }
  const pad = out.subarray(SERVICE_HELPER_OFFSET, SERVICE_HELPER_OFFSET + SERVICE_HELPER_PADDING);
  for (let i = 0; i < pad.length; i++) {
    if (pad[i] !== 0) { console.log('[service] helper padding not empty'); return false; }
  }
  SERVICE_JUMP_BYTES.copy(out, SERVICE_JUMP_OFFSET);
  SERVICE_HELPER_BYTES.copy(out, SERVICE_HELPER_OFFSET);
  out.writeUInt32LE(SERVICE_TEXT_VSIZE_NEW, SERVICE_TEXT_VSIZE_OFFSET);
  const outHash = crypto.createHash('sha256').update(out).digest('hex').toUpperCase();
  if (outHash !== SERVICE_SHA_ROOTFIX) { console.log('[service] patched hash mismatch: ' + outHash); return false; }
  if (!fs.existsSync(SERVICE_BACKUP)) {
    fs.mkdirSync(path.dirname(SERVICE_BACKUP), { recursive: true });
    let backup = Buffer.from(buf);
    if (hash === SERVICE_SHA_V165) {
      const bh = findPattern(backup, SERVICE_PATCHED_PATTERN);
      if (bh.length === 1) backup.fill(Buffer.from('0f8493000000', 'hex'), bh[0] + SERVICE_PATCH_OFFSET, bh[0] + SERVICE_PATCH_OFFSET + 6);
    }
    fs.writeFileSync(SERVICE_BACKUP, backup);
    console.log('[backup] ' + SERVICE_BACKUP);
  }
  const stopped = stopServiceForPatch();
  const tmp = SERVICE_EXE + '.new';
  fs.writeFileSync(tmp, out);
  try { fs.renameSync(tmp, SERVICE_EXE); }
  catch (e) { fs.copyFileSync(tmp, SERVICE_EXE); fs.unlinkSync(tmp); }
  const after = serviceStatus();
  console.log('[service] patch verify ' + after);
  if (stopped) startServiceAfterPatch();
  return after === 'patched';
}

function restoreService() {
  const st = serviceStatus();
  console.log('[service] status -> ' + st);
  if (st === 'missing') { console.log('[skip] service exe missing'); return true; }
  if (!fs.existsSync(SERVICE_BACKUP)) { console.log('[skip] no backup for service'); return false; }
  if (st === 'original') { console.log('[skip] service already original'); return true; }
  const stopped = stopServiceForPatch();
  fs.copyFileSync(SERVICE_BACKUP, SERVICE_EXE);
  const after = serviceStatus();
  console.log('[restore] service <- ' + SERVICE_BACKUP + ' verify ' + after);
  if (stopped) startServiceAfterPatch();
  return after === 'original';
}

function backupIfNeeded(c) {
  if (fs.existsSync(c.backup)) return;
  fs.mkdirSync(path.dirname(c.backup), { recursive: true });
  fs.copyFileSync(c.file, c.backup);
  console.log('[backup] ' + c.backup);
}

function rebuild(c, buf, header, base, changes, drop) {
  for (const p of drop) removeLeaf(header, p);
  const packed = leaves(header).filter(x => !x.node.unpacked && x.node.offset !== undefined).sort((a, b) => Number(a.node.offset || 0) - Number(b.node.offset || 0));
  const parts = [];
  let running = 0;
  for (const x of packed) {
    let data;
    if (changes.has(x.p)) data = changes.get(x.p);
    else {
      const off = Number(x.node.offset), size = x.node.size || 0;
      data = buf.subarray(base + off, base + off + size);
    }
    x.node.size = data.length;
    x.node.offset = String(running);
    if (changes.has(x.p)) x.node.integrity = integrity(data);
    running += data.length;
    parts.push(data);
  }
  const jsonBuf = Buffer.from(JSON.stringify(header), 'utf8');
  const jsonLen = jsonBuf.length;
  const padLen = (4 - ((4 + jsonLen) % 4)) % 4;
  const payloadSize = 4 + jsonLen + padLen;
  const headerPickleSize = payloadSize + 4;
  const total = 8 + headerPickleSize + running;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(4, 0);
  out.writeUInt32LE(headerPickleSize, 4);
  out.writeUInt32LE(payloadSize, 8);
  out.writeUInt32LE(jsonLen, 12);
  jsonBuf.copy(out, 16);
  let p = 8 + headerPickleSize;
  for (const part of parts) { part.copy(out, p); p += part.length; }
  const tmp = c.file + '.new';
  fs.writeFileSync(tmp, out);
  try { fs.renameSync(tmp, c.file); }
  catch (e) { fs.copyFileSync(tmp, c.file); fs.unlinkSync(tmp); }
  return out.length;
}

function patchOne(c) {
  const st = statusOf(c);
  console.log('[status] ' + c.label + ' -> ' + JSON.stringify(st));
  if (!fs.existsSync(c.file)) return false;
  const buf = fs.readFileSync(c.file);
  const { header, base } = parseAsar(buf);
  const hit = findChunk(buf, header, base, c.kind);
  if (!hit) { console.log('[skip] ' + c.label + ' 未找到可替换的代码段（版本不匹配或文件缺失）'); return false; }
  const changes = new Map();
  const drop = new Set();
  if (c.kind === 'main') {
    const newText = transformMain(hit.text);
    if (newText !== hit.text) changes.set(hit.f.p, Buffer.from(newText, 'utf8'));
    const nm = (header.files && header.files['node_modules'] && header.files['node_modules'].files) || {};
    for (const name of MAIN_DROP_MODULES) if (nm[name]) drop.add('node_modules/' + name);
    for (const p of MAIN_DROP_FILES) if (getLeaf(header, p)) drop.add(p);
    if (!changes.size && !drop.size) {
      console.log('[skip] ' + c.label + ' 已是补丁状态');
      return allPatched(st);
    }
    backupIfNeeded(c);
    console.log('[patch] ' + c.label + ' chunk ' + hit.f.p + ' size ' + hit.data.length + ' -> ' + newText.length + ' drop ' + Array.from(drop).map(x => x.slice(13)).join(','));
    const total = rebuild(c, buf, header, base, changes, drop);
    moveUnpacked(c);
    const after = statusOf(c);
    console.log('[done] ' + c.label + ' bytes ' + buf.length + ' -> ' + total + ' verify ' + JSON.stringify(after));
    return allPatched(after);
  }
  const newText = transformUi(hit.text);
  if (newText !== hit.text) changes.set(hit.f.p, Buffer.from(newText, 'utf8'));
  const htmlLeaf = getLeaf(header, UI_HTML_FILE);
  if (htmlLeaf) {
    const ht = readLeaf(buf, base, { p: UI_HTML_FILE, node: htmlLeaf }).toString('utf8');
    if (ht.includes(UI_HTML_MARK)) {
      if (!UI_HTML_RE.test(ht)) throw new Error('index.html baidu script anchor not found');
      changes.set(UI_HTML_FILE, Buffer.from(ht.replace(UI_HTML_RE, '').replace('<title>ATK HUB</title>', '<title>ATK-LITE</title>'), 'utf8'));
    }
  }
  const bootHit = findBootLeaf(buf, header, base);
  if (bootHit) {
    const bt = transformBoot(bootHit.text);
    if (bt !== bootHit.text) changes.set(bootHit.f.p, Buffer.from(bt, 'utf8'));
  }
  for (const [p, content] of Object.entries(UI_FILE_PATCHES)) {
    const lf = getLeaf(header, p);
    if (!lf) continue;
    const cur = readLeaf(buf, base, { p, node: lf }).toString('utf8');
    if (cur !== content) changes.set(p, Buffer.from(content, 'utf8'));
  }
  const i18nLeaf = getLeaf(header, I18N_CHUNK_FILE);
  if (!i18nLeaf) throw new Error('i18n chunk missing: ' + I18N_CHUNK_FILE);
  const i18nCur = readLeaf(buf, base, { p: I18N_CHUNK_FILE, node: i18nLeaf }).toString('utf8');
  const i18nNext = applyI18nChunk(i18nCur);
  if (i18nNext !== i18nCur) changes.set(I18N_CHUNK_FILE, Buffer.from(i18nNext, 'utf8'));
  for (const [p, pairs] of Object.entries(UI_LEAF_TEXT_PATCHES)) {
    const lf = getLeaf(header, p);
    if (!lf) continue;
    let cur = changes.has(p) ? changes.get(p).toString('utf8') : readLeaf(buf, base, { p, node: lf }).toString('utf8');
    const orig = cur;
    for (const [a, b] of pairs) {
      if (cur.includes(a)) cur = cur.split(a).join(b);
      else if (!cur.includes(b)) throw new Error('ui leaf anchor missing: ' + p + ' ' + a.slice(0, 40));
    }
    if (cur !== orig) changes.set(p, Buffer.from(cur, 'utf8'));
  }
  const segLeaf = getLeaf(header, UI_SEGMENT_FILE);
  if (!segLeaf) throw new Error('ui segment chunk missing: ' + UI_SEGMENT_FILE);
  const segCur = changes.has(UI_SEGMENT_FILE) ? changes.get(UI_SEGMENT_FILE).toString('utf8') : readLeaf(buf, base, { p: UI_SEGMENT_FILE, node: segLeaf }).toString('utf8');
  const segNext = applySegmentPatch(segCur);
  if (segNext !== segCur) changes.set(UI_SEGMENT_FILE, Buffer.from(segNext, 'utf8'));
  for (const [code, cfg] of Object.entries(ATK_LITE_I18N)) {
    const lf = getLeaf(header, cfg.file);
    if (!lf) {
      if (REQUIRED_LOCALES.includes(code)) throw new Error('locale file missing: ' + cfg.file);
      continue;
    }
    const cur = changes.has(cfg.file) ? changes.get(cfg.file).toString('utf8') : readLeaf(buf, base, { p: cfg.file, node: lf }).toString('utf8');
    const next = applyLocaleLite(cur, cfg);
    if (next !== cur) changes.set(cfg.file, Buffer.from(next, 'utf8'));
  }
  for (const lf of walkLeaves(header)) {
    if (!lf.p.endsWith('.js') || changes.has(lf.p) || UI_DROP_FILES.includes(lf.p)) continue;
    const cur = readLeaf(buf, base, lf).toString('utf8');
    const fixed = applyUiDepFix(cur);
    if (fixed !== cur) changes.set(lf.p, Buffer.from(fixed, 'utf8'));
  }
  for (const p of UI_DROP_FILES) if (getLeaf(header, p)) drop.add(p);
  if (!changes.size && !drop.size) {
    console.log('[skip] ' + c.label + ' 已是补丁状态');
    return allPatched(st);
  }
  backupIfNeeded(c);
  console.log('[patch] ' + c.label + ' chunk ' + hit.f.p + ' size ' + hit.data.length + ' -> ' + newText.length + ' change ' + Array.from(changes.keys()).join(',') + ' drop ' + Array.from(drop).join(','));
  const total = rebuild(c, buf, header, base, changes, drop);
  const after = statusOf(c);
  console.log('[done] ' + c.label + ' bytes ' + buf.length + ' -> ' + total + ' verify ' + JSON.stringify(after));
  return allPatched(after);
}

function restoreOne(c) {
  if (!fs.existsSync(c.backup)) { console.log('[skip] no backup for ' + c.label); return false; }
  fs.copyFileSync(c.backup, c.file);
  if (c.kind === 'main') restoreUnpacked(c);
  const st = statusOf(c);
  console.log('[restore] ' + c.label + ' <- ' + c.backup + ' verify ' + JSON.stringify(st));
  return true;
}

function ensureMapFile() {
  if (!fs.existsSync(MAP_PATH)) {
    fs.mkdirSync(path.dirname(MAP_PATH), { recursive: true });
    fs.writeFileSync(MAP_PATH, '{}\n', 'utf8');
    console.log('[map] created ' + MAP_PATH);
  } else {
    console.log('[map] exists ' + MAP_PATH);
  }
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function cleanupUserData() {
  if (process.env.ATK_HUB_DIR) { console.log('[userdata] skip (ATK_HUB_DIR set)'); return; }
  const udBackup = path.join(BACKUP_DIR, 'userdata');
  fs.mkdirSync(udBackup, { recursive: true });
  for (const name of ['aby-friend.json', 'desktop-pet.dat', 'desktop-pet.dat.bak', 'wooden-fish.json']) {
    const src = path.join(USERDATA_DIR, name);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(udBackup, name);
    if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
    fs.rmSync(src, { force: true });
    console.log('[userdata] removed ' + name);
  }
  if (hubRunning()) { console.log('[userdata] cache skip (ATK HUB running)'); return; }
  const plugDir = path.join(USERDATA_DIR, 'plugins');
  if (fs.existsSync(plugDir)) {
    const dst = path.join(udBackup, 'plugins');
    if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
    copyDir(plugDir, dst);
    fs.rmSync(plugDir, { recursive: true, force: true });
    console.log('[userdata] plugin market plugins backed up & removed: ' + plugDir);
  }
  for (const name of ['wallpapers', 'wallpapers-meta.json', 'wallpaper-config.json', 'fonts', '.updaterId', 'DevToolsActivePort']) {
    const p = path.join(USERDATA_DIR, name);
    if (!fs.existsSync(p)) continue;
    try { fs.rmSync(p, { recursive: true, force: true }); console.log('[userdata] removed theme residue ' + name); }
    catch (e) { console.log('[userdata] remove fail ' + name + ' : ' + e.message); }
  }
  for (const name of ['Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'DawnCache', 'Code Cache', 'CachedData', 'GrShaderCache', 'ShaderCache', 'logs']) {
    const dir = path.join(USERDATA_DIR, name);
    if (!fs.existsSync(dir)) continue;
    try { fs.rmSync(dir, { recursive: true, force: true }); console.log('[userdata] cleared ' + name); }
    catch (e) { console.log('[userdata] clear fail ' + name + ' : ' + e.message); }
  }
}

function applySettings() {
  if (!fs.existsSync(CONFIG_PATH)) { console.log('[settings] config.json not found: ' + CONFIG_PATH); return; }
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  cfg.setting = Object.assign({}, cfg.setting || {}, { startMinimized: true, closeMinimizeTray: true, configSchemeOsdEnabled: true, performanceMode: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
  console.log('[settings] startMinimized/closeMinimizeTray/configSchemeOsdEnabled/performanceMode -> true');
  if (fs.existsSync(SERVICE_EXE)) {
    let appExe = path.join(INSTALL_DIR, 'ATK HUB.exe');
    const liteExe = path.join(INSTALL_DIR, 'ATK-LITE.exe');
    if (!fs.existsSync(appExe) && fs.existsSync(liteExe)) appExe = liteExe;
    let st = '';
    try {
      const q = cp.spawnSync(SERVICE_EXE, ['status'], { encoding: 'utf8' });
      st = String(q.stdout || '').trim();
    } catch {}
    if (st !== 'installed') {
      const ins = cp.spawnSync(SERVICE_EXE, ['install', '--app', appExe, '--start'], { encoding: 'utf8' });
      console.log('[autostart] install exit=' + ins.status + ' out=' + String(ins.stdout || '').trim() + ' err=' + String(ins.stderr || '').trim());
    }
    const r = cp.spawnSync(SERVICE_EXE, ['auto-launch', 'enable'], { encoding: 'utf8' });
    console.log('[autostart] enable exit=' + r.status + ' out=' + String(r.stdout || '').trim() + ' err=' + String(r.stderr || '').trim());
    const start = cp.spawnSync(SERVICE_EXE, ['start'], { encoding: 'utf8' });
    console.log('[autostart] start exit=' + start.status + ' out=' + String(start.stdout || '').trim() + ' err=' + String(start.stderr || '').trim());
    const s = cp.spawnSync(SERVICE_EXE, ['auto-launch', 'status'], { encoding: 'utf8' });
    console.log('[autostart] status=' + String(s.stdout || '').trim());
  } else {
    console.log('[autostart] service exe not found: ' + SERVICE_EXE);
  }
  cleanupUserData();
}

function main() {
  const cmd = process.argv[2] || 'status';
  const noSettings = process.argv.includes('--no-settings');
  const cs = candidates();
  if (cmd === 'status') {
    for (const c of cs) { const st = statusOf(c); console.log(c.label + ' : ' + JSON.stringify(st)); }
    console.log('resources/service/atk-hub-service.exe : ' + serviceStatus());
    if (fs.existsSync(CONFIG_PATH)) console.log('config.setting : ' + JSON.stringify(JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')).setting || {}));
    console.log('game-macro-map : ' + (fs.existsSync(MAP_PATH) ? fs.readFileSync(MAP_PATH, 'utf8').trim() : '(missing)'));
    return;
  }
  if (cmd !== 'apply' && cmd !== 'restore') { console.log('usage: node patch-atk-hub.js apply|restore|status [--no-settings]'); process.exitCode = 1; return; }
  if (hubRunning() && !process.env.ATL_FORCE) {
    console.log('ATK HUB 正在运行，请先完全退出（托盘右键退出）后再执行 ' + cmd);
    process.exitCode = 2;
    return;
  }
  if (cmd === 'apply') {
    let ok = true;
    try { ok = patchService() && ok; }
    catch (e) { console.log('[error] service : ' + e.message); ok = false; }
    for (const c of cs) {
      try { ok = patchOne(c) && ok; }
      catch (e) { console.log('[error] ' + c.label + ' : ' + e.message); ok = false; }
    }
    ensureMapFile();
    if (!noSettings) applySettings();
    if (!ok) process.exitCode = 3;
  } else {
    try { restoreService(); }
    catch (e) { console.log('[error] service : ' + e.message); }
    for (const c of cs) restoreOne(c);
  }
}

main();