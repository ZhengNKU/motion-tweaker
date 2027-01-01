# Motion Tweaker

视频生成完成后，用 Codex 把源工程转成单文件 HTML 调试台。按镜头调节动画参数，拖动定位点，逐帧预览并对比默认效果。预设可以保存为 JSON，方便继续调整。

## 安装与使用

将含有 [SKILL.md](SKILL.md) 的目录复制到 `~/.codex/skills/motion-tweaker/`，在视频工程所在目录开启 Codex 会话。

> 用 $motion-tweaker 给刚生成的视频做一个专属调试台，按镜头提供可调参数。

Codex 会读取渲染入口，生成参数定义和适配器，再用 Python 3.9+ 打包。用桌面 Chrome 打开 HTML 即可离线调试。Canvas 工程支持通过 WebCodecs 导出 MP4。DOM 工程可导出参数，交给原工程渲染。

只有成片时，Skill 会查找对应源码。若缺少源工程，内部图层和时间曲线无法直接调整。

## 工程适配

[适配接口与示例](references/adapter.md) 介绍如何编写 motion.json 和 adapter.js。内置的 Mediabunny 1.66.8 使用 [MPL 2.0](assets/vendor/mediabunny.LICENSE)。
