# slay the paste

一款面向 Windows x64 的截图、标注与录屏工具，基于 [eSearch 15.8.0](https://github.com/xushengfeng/eSearch/tree/15.8.0) 定制。截图时可以用 Shift 选中窗口、控件或卡片，松开后继续标注。识字和翻译结果显示在选区旁边。

## 下载与安装

[下载 Windows x64 安装程序](https://github.com/ysqidong/slay-the-paste/releases/download/v1.1.0/Slay-the-Paste-1.1.0-win-x64-Setup.exe) · [版本说明和校验值](https://github.com/ysqidong/slay-the-paste/releases/tag/v1.1.0)

安装后在系统托盘找到 Slay the Paste，按 Alt + S 开始截图。请先退出占用同名快捷键的其他截图软件或旧版本。安装程序未做代码签名，可对照发布页的 SHA-256 核对文件。

### 设置

右键托盘图标，选择「设置」。常规页可修改截图快捷键并设置开机启动。保存与历史页可更改图片目录、暂停记录或清空历史。识字与翻译页管理 DeepSeek 密钥。录屏页可以隐藏工具栏的录屏按钮，并查看 NVIDIA 回录时长。

本版只保留 NVIDIA 录制。如需区域和窗口录制，仍可下载 [v1.0.0 完整版](https://github.com/ysqidong/slay-the-paste/releases/tag/v1.0.0)。

### 填写自己的 DeepSeek API 密钥

1. 右键单击托盘图标，选择「DeepSeek API 密钥」。首次使用识字或翻译时，如果还没有设置密钥，也会打开此窗口。
2. 粘贴自己的密钥，点击「保存」。密钥随即生效。若已有截图选区，关闭设置窗口后点「重试」即可。
3. 更换密钥时直接保存新值。要移除密钥，点击「清除密钥」并确认。设置窗口不会显示已保存的密钥。

## 日常操作

| 操作 | 效果 |
| --- | --- |
| Alt + S | 打开截图，确认后复制 |
| Alt + C | 打开截图，确认后复制并保存 PNG 到系统图片目录 |
| 单击 / 拖动 | 选中当前屏幕工作区并避开任务栏，或手动框选 |
| 按住 Shift + 左键 | 选中指针下的候选区域，滚轮向上扩大到父级，向下回到子级 |
| 方向键 | 选区确定后微调位置 |
| Enter / 右键 / Esc | 确认截图 / 取消 / 取消 |
| 逗号、句号 | 在截图界面回看已复制的截图 |

工具栏包含图形、文字、打码、识字、翻译、长截图和录屏。长截图先选滚动区域，再点击框内的滚动起点。全屏和即时重放调用 NVIDIA App，回录时长由 NVIDIA 设置决定。详见[录屏说明](local/recording/README.md)。

## 数据与隐私

- 公开版默认使用 `%APPDATA%\slay the paste`，首次启动会创建自己的配置。已安装的 eSearch 配置和历史不会自动迁移。
- Alt + S 不另存普通 PNG。两种模式复制成功的成图都会进入本机加密历史，合计最多 100 张。历史可以单张删除或清空。清空历史不会删除单独保存的图片。
- 识字和翻译是可选的联网功能。点击时会将选区图片发给 DeepSeek。请先检查选区内是否有敏感信息。模型需要支持图像输入，服务可用性与费用取决于账号和接口。
- 手动保存的密钥经 Electron safeStorage 加密，写入当前用户配置目录中的 `deepseek-key.bin`。同一 Windows 账户下运行的程序可能访问这些数据。未手动设置时会读取 `DEEPSEEK_API_KEY`，清除已保存的密钥不会删除系统环境变量。卸载会保留个人配置和历史，如需移除请在卸载前清除。
- NVIDIA 负责录屏、音频和视频文件保存。请在浮窗中确认捕获范围和声音来源。
- [Shift 的处理范围](local/bars/README.md)仅限截图选区阶段。

## 从源码构建

仓库提供源码和针对固定版本的补丁。构建脚本从上游 Windows 包取得 Electron 和已打包的依赖，校验后逐步应用补丁，再编译本项目的原生模块。上游源码可按 [固定提交](source/README.md) 下载。

准备 Windows x64、PowerShell 7.2 或更高版本、Node.js 22 或 24 和 .NET Framework 4.x 的 64 位 C# 编译器。还需要以下文件。

| 参数 | 内容 |
| --- | --- |
| Zip | [eSearch-15.8.0-win32-x64.zip](https://github.com/xushengfeng/eSearch/releases/download/15.8.0/eSearch-15.8.0-win32-x64.zip)，脚本会验证 SHA-256 |
| LLVM | 包含 `clang.exe`、`ld.lld.exe`、`llvm-dlltool.exe` 和 `llvm-readobj.exe` 的目录 |
| NodeInclude | Node.js 头文件目录，包含 `node_api.h` |
| WinLib | LLVM-MinGW x64 的导入库目录，含 `libkernel32.a`、`libuser32.a`、`libgdi32.a` |

在仓库根目录执行下列命令，按实际位置替换工具路径。

```powershell
$tools = @{
    Zip         = "$HOME\Downloads\eSearch-15.8.0-win32-x64.zip"
    LLVM        = "D:\tools\llvm\bin"
    NodeInclude = "D:\tools\node\include\node"
    WinLib      = "D:\tools\llvm-mingw\x86_64-w64-mingw32\lib"
}
.\build.ps1 @tools
& ".\build\win-x64\slay the paste.exe"
```

重新构建时通过 `-OutDir` 指定新的空路径。启动时请保留整个 `win-x64` 文件夹。若需要和本机其他截图软件同时使用，请先检查快捷键冲突。

生成与本次发布相同布局的安装包可使用 `scripts/package.ps1`。它接收 `-Build` 构建目录、`-MakeNSIS` 指向 [NSIS 3.0.4.1](https://github.com/electron-userland/electron-builder-binaries/releases/tag/nsis-3.0.4.1) 的 makensis.exe、`-RcEdit` 指向 [rcedit-x64 2.0.0](https://github.com/electron/rcedit/releases/tag/v2.0.0)。

## 测试与源码

以下测试无需联网或使用真实 API 密钥。

```powershell
node local/bars/guard.test.cjs
node local/bars/shapes.test.cjs
node local/key.test.cjs
node local/deepseek/api-test.cjs
node local/recording/contract.test.cjs
```

- [source](source) 包含本版使用的图标、上游许可证与完整源码下载地址。上游基线为 [f9d8392](https://github.com/xushengfeng/eSearch/commit/f9d83921cec86229dd8de9c0b0e2cd28cd758867)。
- [local](local) 包含截图、选区、标注、历史、DeepSeek、托盘、长截图和录屏的实现、补丁与测试。离屏测试会改写测试副本，切勿指向正在使用的程序。
- [scripts/assemble.cjs](scripts/assemble.cjs) 定义补丁顺序和公开版首次启动的默认配置。

## 许可证

本项目基于 xushengfeng 和其他贡献者开发的 eSearch，沿用 [GNU GPL v3](LICENSE)。2026 年 12 月的定制改动涵盖应用标识、截图交互、历史记录、识字翻译、长截图和录屏。保留上游的[许可证](source/LICENSE)与[项目说明](source/README.md)。相关来源与许可见 [NOTICE.md](NOTICE.md)。NVIDIA App 由使用者另行安装。
