# 上游源码与资源

本目录仅保留 Slay the Paste 实际使用的 Windows 图标和 [GPLv3 许可证](LICENSE)。完整的 eSearch 基线可按固定提交取得。

- [上游源代码 f9d8392](https://github.com/xushengfeng/eSearch/tree/f9d83921cec86229dd8de9c0b0e2cd28cd758867)
- [上游源码压缩包](https://github.com/xushengfeng/eSearch/archive/f9d83921cec86229dd8de9c0b0e2cd28cd758867.zip)
- [本仓库首次发布时保留的上游副本](https://github.com/ysqidong/slay-the-paste/tree/v1.0.0/source)

```powershell
git clone --depth 1 --branch 15.8.0 https://github.com/xushengfeng/eSearch.git upstream
git -C upstream rev-parse HEAD
```

本项目的源代码、定制补丁和构建脚本见 [local](../local)、[scripts](../scripts) 和 [build.ps1](../build.ps1)。构建时脚本验证上游 Windows ZIP 的 SHA-256，再将选区、标注、设置、录屏和托盘等改动应用到独立的输出目录。
