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
const COPYRIGHT_LINK_V1 = 've("div",G3t,[ve("a",{href:"' + ATK_REPO_URL + '",target:"_blank",rel:"noopener noreferrer",style:{color:"inherit",textDecoration:"underline",cursor:"pointer"},onClick:t=>{t.preventDefault(),window.open("' + ATK_REPO_URL + '")}},j("' + ATK_REPO_URL + '"),1)],1)';
const COPYRIGHT_LINK = 've("div",G3t,[ve("a",{href:"' + ATK_REPO_URL + '",target:"_blank",rel:"noopener noreferrer",title:"' + ATK_REPO_URL + '",style:{color:"inherit",textDecoration:"underline",cursor:"pointer"},onClick:t=>{t.preventDefault(),window.open("' + ATK_REPO_URL + '")}},j("项目仓库"),1)],1)';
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
  ['e.path!==m("default")&&m(r)===e.path?(Se(),Fe(bF,{key:0,modelValue:e.modifyName,"onUpdate:modelValue":t=>e.modifyName=t,placeholder:e.name,size:"small",style:{width:"100px"},onChange:t=>k(e)},null,8,["modelValue","onUpdate:modelValue","placeholder","onChange"])):(Se(),Fe(vE,{key:1,content:m(t)(e.modifyName||e.name),placement:"bottom","popper-class":"no-border-tooltip-shadow"},{default:Ee(()=>[Z(i,{text:e.modifyName||e.name,class:"max-w-[7em] overflow-hidden text-ellipsis whitespace-nowrap leading-relaxed"},null,8,["text"])]),_:2},1032,["content"])),e.path!==m("default")&&m(r)!==e.path?(Se(),Fe(Yn,{key:2,name:"v3-common-edit",class:"w-[12px] h-[12px] cursor-pointer",onClick:t=>(e=>{r.value=r.value===e?"":e})(e.path)},null,8,["onClick"])):Ne("",!0)', 'e.path!==m("default")&&m(r)===e.path?(Se(),Fe(bF,{key:0,modelValue:e.remark,"onUpdate:modelValue":t=>e.remark=t,placeholder:"输入备注名",size:"small",style:{width:"112px"},onChange:t=>k(e)},null,8,["modelValue","onUpdate:modelValue","placeholder","onChange"])):(Se(),Fe(vE,{key:1,content:m(t)(e.remark||e.name),placement:"bottom","popper-class":"no-border-tooltip-shadow"},{default:Ee(()=>[Z(i,{text:e.remark||e.name,class:"max-w-[6em] overflow-hidden text-ellipsis whitespace-nowrap leading-relaxed"},null,8,["text"])]),_:2},1032,["content"])),e.path!==m("default")&&m(r)!==e.path?(Se(),pe("button",{key:2,type:"button",title:"设置备注名",class:"shrink-0 rounded border border-[var(--color-border-primary-16)] px-1 py-0.5 text-[10px] leading-none text-[var(--color-text-hint-60)] hover:text-[var(--color-text-head-100)]",onClick:t=>(e=>{r.value=r.value===e?"":e})(e.path)},[ve("span",null,"备注")],8,["onClick"])):Ne("",!0)', 'placeholder:"输入备注名"'],
  ['let c=e.length>0?e[0].name:T7e.t(Qn.default);if(e.length>0){const t=(await S7e.getAllLinkValues()).find(t=>t.path===e[0].path);t&&(c=t.modifyName||t.name)}', 'let c=e.length>0?e[0].name:T7e.t(Qn.default);if(e.length>0){const t=(await S7e.getAllLinkValues()).find(t=>t.path===e[0].path);t&&(c=(t.remark||"").trim()||((t.modifyName&&t.modifyName!==t.name&&t.modifyName!==t.name+".exe")?t.modifyName.trim():t.name))}', 'c=(t.remark||"").trim()||'],
  ['const Ct=async()=>{const e=await pt();U.value=Array.isArray(e)?e.slice(0,30):[]};return ge(async()=>{', 'const Ct=async()=>{const e=await pt();U.value=Array.isArray(e)?e.slice(0,30):[]};const __atlDStore=vRa(),__atlDList=we(()=>__atlDStore.devices.map((e,i)=>{const d=e.deviceInfo||{},k=_7e(e);return{key:k,uid:String(e.endpointPath||i),title:d.title||d.productName||k,sub:d.connectInfo&&d.connectInfo.tooltip?t(d.connectInfo.tooltip):(d.name||""),hidden:!!window.__atlIsDeviceHidden(k)}}));return ge(async()=>{', '__atlDList'],
  ['Z(Gd,{selected:m(O).isV3,onChange:a[9]||(a[9]=e=>m(O).toggle())},null,8,["selected"])])]),_:1},8,["header"]),n.value?Ne("",!0):(Se(),Fe(G7,{key:0,id:"Notifications",header:m(t)(m(li).notifications),blur:""},{default:Ee(()=>[Z(l9,{items:ce.value,onChangeSelected:Ye},null,8,["items"]),', 'Z(Gd,{selected:m(O).isV3,onChange:a[9]||(a[9]=e=>m(O).toggle())},null,8,["selected"])])]),_:1},8,["header"]),Z(G7,{id:"DeviceVisibility",header:"设备隐藏管理",blur:""},{default:Ee(()=>[ve("p",{class:"text-[12px] leading-[18px] text-[var(--color-text-hint-60)]"},"这里读取主页上的全部设备。开启开关后，该设备会在主页和「关联游戏/应用」等页面中隐藏，不影响设备连接与自动切换。"),...__atlDList.value.map((e,t)=>ve("div",{key:e.uid,class:"flex justify-between items-center gap-4 mt-[16px]"},[ve("div",{class:"min-w-0"},[ve("div",{class:"setting-label break-all"},j(e.title),1),ve("p",{class:"text-[12px] mt-1 text-[var(--color-text-hint-60)]"},j(e.sub),1)]),Z(Gd,{selected:e.hidden,onChange:t=>window.__atlSetDeviceHidden(e.key,t)},null,8,["selected"])])),...(__atlDList.value.length?[]:[ve("p",{class:"text-[12px] mt-[16px] text-[var(--color-text-hint-60)]"},"当前主页暂无设备")])]),_:1}),n.value?Ne("",!0):(Se(),Fe(G7,{key:0,id:"Notifications",header:m(t)(m(li).notifications),blur:""},{default:Ee(()=>[Z(l9,{items:ce.value,onChangeSelected:Ye},null,8,["items"]),', '设备隐藏管理'],
  ['p=we(()=>C.enabled?C.demoDevices:r.devices.filter(e=>{const t=e.deviceHid??Vm.getDeviceHid(e.endpointPath),a=null==t?void 0:t.device;return!(14139===', 'p=we(()=>C.enabled?C.demoDevices:r.devices.filter(e=>{if(window.__atlIsDeviceHidden(_7e(e)))return!1;const t=e.deviceHid??Vm.getDeviceHid(e.endpointPath),a=null==t?void 0:t.device;return!(14139===', 'if(window.__atlIsDeviceHidden(_7e(e)))return!1;const t=e.deviceHid'],
  ['}(c.devices)),k=we(()=>{var e;return!C.enabled', '}(c.devices.filter(e=>!window.__atlIsDeviceHidden(_7e(e))))),k=we(()=>{var e;return!C.enabled', '}(c.devices.filter(e=>!window.__atlIsDeviceHidden(_7e(e))))),k=we'],
    ['Ke=we(()=>t("currentVersion")+": V"+Le.value);', 'Ke=we(()=>"ATK-LITE V1.0.0");', 'Ke=we(()=>"ATK-LITE V1.0.0")'],
  ['a[35]||(a[35]=ve("div",{class:"setting-description"},"41373cca-234234-324234-34sdf234dfsdf",-1))', 'a[35]||(a[35]=ve("div",{class:"setting-description",style:"display:none"},"",-1))', 'a[35]||(a[35]=ve("div",{class:"setting-description",style:"display:none"},"",-1))'],
  ['ve("div",G3t,j(m(t)("copyright")),1)', COPYRIGHT_LINK, 'window.open("https://github.com/CHTTSWIT/ATK-LITE")'],
  ...FONT_FIX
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
const UI_LEAF_TEXT_PATCHES = {
  'static/zh-CN-CJ5obsiw.js': [
    ['default:"默认",exist:"该应用已存在，请删除后再添加"', 'default:"桌面",exist:"该应用已存在，请删除后再添加"']
  ]
};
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
  ['async function Ms(e){var t;const{data:a}=await sa.get("/messages",{params:{platform:"HUB",limit:100,...e?{cursor:e}:{}}});if(200!==a.statusCode||!Array.isArray(null===(t=a.data)||void 0===t?void 0:t.items))throw new Error(a.message||"获取消息失败");return a.data}', 'async function Ms(e){return{items:[],hasMore:!1,nextCursor:null}}', 'async function Ms(e){return{items:[],hasMore:!1,nextCursor:null}}']
];
const BOOT_MARK = '!1?(ht(),Lt(Zn,{key:7,content:r(U)("mainRouter.pluginMarket")';

const MAIN_CHUNK = 'dist-electron/main/index.js';
const MAIN_ANCHOR = 'matchAppName(e){var i;const r=e.split("\\\\").pop().replace(/\\.(exe|app)$/i,"");for(const s of Object.keys(this.watchApp)){const o=ee.dirname(ee.normalize(s));if(e.includes(o)&&((i=this.watchApp[s])!=null&&i.length)&&new RegExp(this.watchApp[s][0].name,"i").test(r))return this.watchApp[s]}return[]}';
const MAIN_REPLACED = 'matchAppName(e){var i;const r=e.split("\\\\").pop().replace(/\\.(exe|app)$/i,""),rl=r.toLowerCase();for(const s of Object.keys(this.watchApp)){const n=ee.normalize(s),o=ee.dirname(n),b=ee.basename(n).replace(/\\.(exe|app)$/i,"").toLowerCase();if(e.toLowerCase().includes(o.toLowerCase())&&((i=this.watchApp[s])!=null&&i.length)&&(b===rl||new RegExp(this.watchApp[s][0].name,"i").test(r)))return this.watchApp[s]}return[]}';
const MAIN_MARK = 'rl=r.toLowerCase()';
const MAIN_EXTRA = [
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
  ['function YT(){if(process.platform!=="win32")return null;try{', 'function YT(){return null;if(process.platform!=="win32")return null;try{', 'function YT(){return null;'],
  ['handleKillEffectState(e){return this.autoEnabled=e,', 'handleKillEffectState(e){return this.autoEnabled=!1,', 'handleKillEffectState(e){return this.autoEnabled=!1,'],
  ['I.ipcMain.handle("device-taskbar-image:get",(t,e)=>zM(e))', 'I.ipcMain.handle("device-taskbar-image:get",()=>null)', 'I.ipcMain.handle("device-taskbar-image:get",()=>null)'],
  ['write(e){Dg(e);const n=F1.serialize(', 'write(e){return;Dg(e);const n=F1.serialize(', 'write(e){return;Dg(e);'],
  ['async extractFileIcon(e){try{const n=await I.app.getFileIcon(e,{size:"normal"});return n&&!n.isEmpty()?`data:image/jpeg;base64,${n.resize({width:32,height:32}).toPNG().toString("base64")}`:null}catch(n){return console.error("提取图标失败:",n),null}}', 'async extractFileIcon(e){if(/\\.exe$/i.test(e)){try{const p=require("child_process").execFileSync("powershell.exe",["-NoProfile","-NonInteractive","-Command","Add-Type -AssemblyName System.Drawing; $i=[System.Drawing.Icon]::ExtractAssociatedIcon($env:ATK_ICON_PATH); if($i){$b=$i.ToBitmap(); $m=New-Object System.IO.MemoryStream; $b.Save($m,[System.Drawing.Imaging.ImageFormat]::Png); [Convert]::ToBase64String($m.ToArray())}"],{env:Object.assign({},process.env,{ATK_ICON_PATH:e}),encoding:"utf8",timeout:8e3,windowsHide:true}).trim();if(p&&p.length>100)return "data:image/png;base64,"+p}catch(r){}}try{const n=await I.app.getFileIcon(e,{size:"normal"});if(n&&!n.isEmpty())return "data:image/png;base64,"+n.resize({width:32,height:32}).toPNG().toString("base64")}catch(n){console.error("提取图标失败:",n)}return null}', 'ATK_ICON_PATH'],
  ['"/c","ATK HUB：驱动更新后重启系统"', '"/c","ATK-LITE：驱动更新后重启系统"', '"/c","ATK-LITE：驱动更新后重启系统"'],
  ['this.tray.setToolTip("ATK HUB")', 'this.tray.setToolTip("ATK-LITE")', 'this.tray.setToolTip("ATK-LITE")'],
  ['this.tray.setToolTip(["ATK HUB",...s]', 'this.tray.setToolTip(["ATK-LITE",...s]', 'this.tray.setToolTip(["ATK-LITE",...s]'],
  ['async enable(){this.service(["auto-launch","enable"]),this.deleteLegacyTask(),Me.info(Du,"Enabled via Windows service")}', 'async enable(){let s="";try{s=this.service(["status"],!0)}catch{}s==="installed"||this.service(["install","--app",I.app.getPath("exe"),"--start"]);this.service(["auto-launch","enable"]);this.service(["start"]);this.deleteLegacyTask();Me.info(Du,"Enabled via Windows service")}', 'this.service(["auto-launch","enable"]);this.service(["start"])'],
  ['async isEnabled(){try{return this.service(["auto-launch","status"],!0)==="enabled"}catch{return!1}}', 'async isEnabled(){try{return this.service(["auto-launch","status"],!0)==="enabled"&&this.service(["status"],!0)==="installed"}catch{return!1}}', 'this.service(["auto-launch","status"],!0)==="enabled"&&this.service(["status"],!0)==="installed"'],
  ['I.app.on("second-instance",(e,n)=>{if(exports.browserWindow&&!exports.browserWindow.isDestroyed()){', 'I.app.on("second-instance",(e,n)=>{if(n.includes("--hidden"))return;if(exports.browserWindow&&!exports.browserWindow.isDestroyed()){', 'second-instance",(e,n)=>{if(n.includes("--hidden"))return;']
];
const MAIN_DROP_MODULES = ['@leafer-editor', '@leafer-in', '@leafer-ui', '@leafer', '@napi-rs', 'atk-game-helper', 'leafer-ui', 'music-rhythm-node', 'electron-as-wallpaper-atk'];
const MAIN_DROP_UNPACKED = ['@napi-rs', 'atk-game-helper', 'music-rhythm-node', 'electron-as-wallpaper-atk'];
const MAIN_DROP_FILES = ['dist/wallpaper', 'dist-electron/preload/wallpaper-engine-bridge.js'];
const MAIN_WALLPAPER_MARK = 'const St=new Proxy({},{get:function(){return function(){return null}}});';
const MAIN_BLOCKED = ['plugin-exe-probe', 'plugin-exe-install', 'plugin-exe-launch', 'plugin-exe-is-running', 'plugin-exe-quit', 'plugin-exe-uninstall', 'plugin-install-bundle', 'plugin-get-pc-script-renderer-path', 'plugin-bundle-has-pc-script-renderer', 'plugin-id-has-pc-script-renderer', 'plugin-remove-installed-files', 'pc-script:start', 'pc-script:stop', 'pc-script:status', 'pc-script:get-state', 'pc-script:save-and-apply', 'pc-script:validate-lua-script', 'pc-script:debug-move', 'pc-script:probe-keys', 'pc-script:get-console-logs', 'pc-script:clear-console-logs', 'pc-script:peek-error', 'pc-script:import-lua-file', 'pc-script:export-lua-file', 'wallpaper:reload', 'wallpaper:import', 'wallpaper:download', 'wallpaper:cancel-download', 'wallpaper:get-downloaded', 'wallpaper:is-downloaded', 'wallpaper:delete', 'wallpaper:apply', 'wallpaper:clear', 'wallpaper:get-current', 'wallpaper:get-applied-monitors', 'wallpaper:get-displays', 'wallpaper:update-brightness', 'wallpaper:update-style', 'wallpaper:list', 'wallpaper:html-ready'];
const MAIN_PLUGIN_MARK = '__atlBlocked';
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
  const cutLeft = UI_CUTS.filter(c => text.includes(c.start)).length;
  const themeLeft = text.includes(UI_THEME_CLEAN_MARK) ? 0 : 1;
  const minLenLeft = (text.includes(CONFIG_MINLEN_OLD) ? 1 : 0) + (text.includes(CONFIG_MINLEN_NEW) ? 0 : 1);
  let routes = 0;
  for (const re of UI_ROUTE_APIS) routes += (text.match(new RegExp(re.source, 'g')) || []).length;
  if (text.includes(UI_THEME_STUB_ROUTE)) routes += 1;
  const left = anchorLeft + markerMissing + blockLeft + cutLeft + themeLeft + minLenLeft;
  if (left === 0 && routes === 0) return 'patched';
  if (anchorLeft === UI_EXTRA.length && markerMissing === markerNeed && blockLeft === UI_BLOCKS.length && cutLeft === UI_CUTS.length && themeLeft === 1 && minLenLeft === 2 && routes === UI_ROUTE_APIS.length) return 'original';
  return 'partial';
}

function mainStatusOf(text) {
  if (!text) return 'pattern-not-found';
  const hasMark = text.includes(MAIN_MARK);
  const hasPlugin = text.includes(MAIN_PLUGIN_MARK) && text.includes(JSON.stringify(MAIN_BLOCKED));
  const hasWallpaper = text.includes(MAIN_WALLPAPER_MARK);
  const left = MAIN_EXTRA.filter(([a]) => text.includes(a)).length;
  let marks = true;
  for (const [a, b, m] of MAIN_EXTRA) if (text.includes(a) || !text.includes(m)) marks = false;
  if (hasMark && hasPlugin && hasWallpaper && left === 0 && marks) return 'patched';
  if (!hasMark && !hasPlugin && text.includes(MAIN_ANCHOR) && left === MAIN_EXTRA.length) return 'original';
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
  if (!fs.existsSync(c.file)) return c.kind === 'main' ? { main: 'missing', modules: 'missing', unpacked: 'missing' } : { route: 'missing', local: 'missing', page: 'missing', extra: 'missing', html: 'missing', files: 'missing', boot: 'missing' };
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
  if (!hit) return { route: 'pattern-not-found', local: 'pattern-not-found', page: 'pattern-not-found', extra: 'pattern-not-found', html, files, boot };
  const st = statusOfText(hit.text, 'ui');
  st.html = html;
  st.files = files;
  st.boot = boot;
  return st;
}

function allPatched(st) {
  if (st.main !== undefined) return st.main === 'patched' && st.modules === 'removed' && st.unpacked === 'removed';
  return st.route === 'patched' && st.local === 'patched' && st.page === 'patched' && st.extra === 'patched' && st.html === 'patched' && st.files === 'removed' && st.boot === 'patched';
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
  if (!out.includes(MAIN_WALLPAPER_MARK)) throw new Error('wallpaper engine stub missing');
  if (!out.includes(JSON.stringify(MAIN_BLOCKED))) throw new Error('main blocked list missing');
  if (!out.includes(MAIN_MARK)) throw new Error('main patch marker missing');
  if (!out.includes(MAIN_PLUGIN_MARK)) throw new Error('main plugin block missing');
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
  if (out.includes('Ke=we(()=>"ATK-LITE")')) out = out.split('Ke=we(()=>"ATK-LITE")').join('Ke=we(()=>"ATK-LITE V1.0.0")');
  if (out.includes(COPYRIGHT_LINK_V1)) out = out.split(COPYRIGHT_LINK_V1).join(COPYRIGHT_LINK);
  if (out.includes('ve("div",G3t,j("https://github.com/CHTTSWIT/ATK-LITE"),1)')) out = out.split('ve("div",G3t,j("https://github.com/CHTTSWIT/ATK-LITE"),1)').join(COPYRIGHT_LINK);
  if (out.includes(CONFIG_MINLEN_OLD)) out = out.split(CONFIG_MINLEN_OLD).join(CONFIG_MINLEN_NEW);
  if (out.includes('const Ze=()=>{var e;W.value&&(W.value.style.fontSize=')) out = out.split('const Ze=()=>{var e;W.value&&(W.value.style.fontSize=').join('const Ze=()=>{var e;W.value&&(W.value.style.transition="none",W.value.style.fontSize=');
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
  for (const [p, pairs] of Object.entries(UI_LEAF_TEXT_PATCHES)) {
    const lf = getLeaf(header, p);
    if (!lf) continue;
    let cur = readLeaf(buf, base, { p, node: lf }).toString('utf8');
    const orig = cur;
    for (const [a, b] of pairs) {
      if (cur.includes(a)) cur = cur.split(a).join(b);
      else if (!cur.includes(b)) throw new Error('ui leaf anchor missing: ' + p + ' ' + a.slice(0, 40));
    }
    if (cur !== orig) changes.set(p, Buffer.from(cur, 'utf8'));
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
    for (const c of cs) {
      try { ok = patchOne(c) && ok; }
      catch (e) { console.log('[error] ' + c.label + ' : ' + e.message); ok = false; }
    }
    ensureMapFile();
    if (!noSettings) applySettings();
    if (!ok) process.exitCode = 3;
  } else {
    for (const c of cs) restoreOne(c);
  }
}

main();