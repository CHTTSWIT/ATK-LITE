# ATK-LITE

<p>
  <a href="README.md">
    <img src="assets/flag-cn.svg" width="22" alt="China flag">
    <b>简体中文</b>
  </a>
  &nbsp;|&nbsp;
  <a href="README.en.md">
    <img src="assets/flag-us.svg" width="22" alt="United States flag">
    English
  </a>
</p>

<h2>注意: 除简体中文, 繁体中文和 English 外的其他语言包均未经过测试, 不建议安装使用.</h2>

ATK-LITE 是基于 ATK HUB 3.2.37 的修改版本. 它提供游戏/应用配置自动切换, 解锁单档位键盘的本地配置关联, 精简无用模块和联网功能, 并支持多语言与界面自定义.

- 版本: ATK-LITE V1.5.5
- 项目地址: https://github.com/CHTTSWIT/ATK-LITE
- 基础版本: ATK HUB 3.2.37

## 性能与体积对比

| 指标 | 原版 ATK HUB 3.2.37 | ATK-LITE V1.5.5 | 变化 |
| --- | ---: | ---: | ---: |
| 安装包大小 | 143.0 MB | 118.4 MB | -17.2% |
| 安装目录大小 | 449.1 MB | 358.0 MB | -20.3% |
| 核心 asar 资源 | 109.2 MB | 78.0 MB | -28.6% |
| 界面脚本体积 | 14.0 MB | 11.7 MB | -16.0% |
| 冷启动至界面就绪 | 1.32 s | 1.32 s | 基本持平 |
| 空闲私有内存 | 701 MB | 662 MB | -5.6% |

> 实测环境: Windows, VGN V98pro V2. 冷启动与内存为 3 次测试中位数; 内存为空闲 5 秒后 4 个进程私有内存合计; 实际表现因设备与环境而异.

**一句话总结: ATK-LITE 在保留核心配置能力的前提下, 将安装目录缩减 20.3%, 核心资源缩减 28.6%, 空闲内存降低 5.6%, 启动速度与原版持平.**

## 软件预览

| 主页 | 关联游戏/应用 |
| :---: | :---: |
| ![主页](assets/previews/home-zh-CN.png) | ![关联游戏/应用](assets/previews/gameconfig-zh-CN.png) |

### 多语言界面

<table>
  <tr>
    <td align="center"><b>简体中文</b><br><img src="assets/previews/settings-zh-CN.png" width="420" alt="简体中文设置界面"></td>
    <td align="center"><b>繁體中文</b><br><img src="assets/previews/settings-zh-TW.png" width="420" alt="繁體中文設定介面"></td>
  </tr>
  <tr>
    <td align="center"><b>English</b><br><img src="assets/previews/settings-en-us.png" width="420" alt="English settings"></td>
    <td align="center"><b>日本語</b><br><img src="assets/previews/settings-ja-jp.png" width="420" alt="日本語の設定画面"></td>
  </tr>
  <tr>
    <td align="center"><b>한국어</b><br><img src="assets/previews/settings-ko-KR.png" width="420" alt="한국어 설정 화면"></td>
    <td align="center"><b>Deutsch</b><br><img src="assets/previews/settings-de-DE.png" width="420" alt="Deutsche Einstellungen"></td>
  </tr>
  <tr>
    <td align="center"><b>Français</b><br><img src="assets/previews/settings-fr.png" width="420" alt="Paramètres en français"></td>
    <td align="center"><b>Português (Brasil)</b><br><img src="assets/previews/settings-pt-BR.png" width="420" alt="Configurações em português"></td>
  </tr>
  <tr>
    <td align="center"><b>Русский</b><br><img src="assets/previews/settings-RU.png" width="420" alt="Настройки на русском"></td>
    <td align="center"><b>Türkçe</b><br><img src="assets/previews/settings-tr-TR.png" width="420" alt="Türkçe ayarlar"></td>
  </tr>
</table>

> 简体中文, 繁體中文和 English 为内置语言包; 其余为安装向导可选语言包.

## 下载

请从 GitHub Releases 下载以下文件:

- `ATK-LITE-Setup.exe`: 完整安装包. 支持自定义安装目录, 可选开机自启动, 桌面快捷方式, 可选语言包, 自带卸载程序.
- `ATK-LITE-Scripts.zip`: 一键安装/复原脚本包. 内含补丁脚本, 辅助脚本和原版 `app.asar` 备份.

## 主要改动

### 自动切换与关联游戏/应用

- 解除自动切换只能在首页触发的限制.
- 解锁原生关联游戏/应用页面中的单档位键盘, 已验证 VGN V98pro V2.
- 关联页配置下拉增加本地配置选项, 通过 `setCustomConfig` 写入完整配置.
- 调整主进程 exe 匹配逻辑, 支持有线与 2.4G 端点匹配.
- 关联应用默认项由 `默认` 改为 `桌面`.
- 支持为关联应用/游戏添加备注名, 切换通知优先显示备注名.
- 关联应用图标缺失时显示占位图标.
- 新增设置页设备隐藏管理. 开启开关后隐藏设备, 同时在主页和关联游戏/应用页面生效.

### 设置与界面

- 新增任务栏显示设备电量功能并增加 Beta 标志, 开启后支持隐藏托盘中的 ATK-LITE 图标, 默认开启.
- 发现新版本改为检测本项目 GitHub Release, 更新弹窗展示更新日志并提供最新安装包下载.
- 低电量提醒合并至系统设置的设备电量区域, 移除通知页面和侧边栏通知入口.
- 删除键盘 Lock 键状态通知功能.
- 删除快捷键设定入口并停用全局快捷键注册.
- 关闭窗口后设置改为可自由折叠的二级菜单.
- 新增 UI 缩放自定义功能, 支持 55, 65, 75, 85, 95, 100 六档.
- 调整窗口最小尺寸限制, 支持手动拖拽缩小窗口并保存窗口尺寸与位置.
- 关于页与设置页关于入口统一显示为 ATK-LITE, 版本号更新为 ATK-LITE V1.5.5, 项目仓库链接支持点击跳转.

### 多语言

- 软件本体内置简体中文, 繁体中文和 English 三个语言包.
- 日本語, 한국어, Deutsch, Français, Português (Brasil), Русский, Türkçe 作为安装向导中的可选语言包, 默认不勾选.
- 新增功能的界面文案, 项目仓库链接, 配置备注, 设备隐藏管理, UI 缩放等均已适配全部语言包.

### 裁剪与优化

- 删除插件市场, Lua 脚本, 个性化, 划词翻译入口及内部插件和资源.
- 删除个性化内核, 包括主题商店, 壁纸目录, 字体库, 图标库和壁纸引擎.
- 删除设置页固件工具及相关弹窗入口.
- 删除爱心键帽问卷, BUG 反馈, 异常日志和体验演示模式.
- 删除首页广告, ATK 实验室, 帮助卡片, 外链, 探索中心推送, 音乐律动, 埋点和 ATK HUB 自带更新检测.
- 调整开机自启: 安装或设置开启时自动注册并启动后台服务, 隐藏启动不再唤起已有窗口.
- 移除未使用的主进程依赖并清理缓存及残留数据.
- 配置名称长度限制从至少 3 个字符调整为至少 1 个字符.

## 使用方法

### EXE 安装包

1. 运行 `ATK-LITE-Setup.exe`.
2. 选择安装向导显示语言: `简体中文`, `繁體中文` 或 `English`.
3. 确认当前所选语言的语言包未测试提醒.
4. 选择安装目录. 默认目录为 `C:\Program Files\ATK-LITE`.
5. 选择安装组件:
   - `ATK-LITE 主程序`: 必需
   - `简体中文 / 繁體中文 / English`: 内置语言包
   - 7 个可选语言包: 默认不勾选, 按需选择
   - `开机自启动`: 登录 Windows 后自动启动并最小化到托盘, 默认勾选
   - `创建桌面快捷方式`: 默认勾选
6. 完成安装并启动 ATK-LITE.

### 一键脚本

解压 `ATK-LITE-Scripts.zip` 后运行:

- `一键安装.cmd`: 自动关闭正在运行的程序, 应用全部补丁, 写入推荐设置, 启用开机自启并清理缓存残留.
- `一键复原.cmd`: 自动关闭程序, 恢复原版 `app.asar` 和被移除的依赖模块. 不会重置 `config.json` 设置, 也不会删除用户宏和配置.

默认自动检测 `C:\Program Files\ATK-LITE` 或 `C:\Program Files\ATK HUB`. 如需修改目录, 可在运行前设置环境变量 `ATK_HUB_DIR`.

## 兼容性与说明

- 适用版本: ATK HUB 3.2.37. 其他版本可能提示 `pattern-not-found` 并拒绝写入.
- 已验证设备: VGN V98pro V2.
- 解锁逻辑基于设备能力. 仅适用于 ATK HUB 可识别且控制器实现 `setCustomConfig` 的设备. 不会为 ATK HUB 本身不支持的设备新增协议支持.
- 安装程序不包含用户的宏, 配置文件或本地数据.
- 修改前建议备份 `%APPDATA%\ATK-HUB`.
