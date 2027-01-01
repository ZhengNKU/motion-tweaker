# Motion Tweaker

视频生成完成后，让智能体把代码工程做成一个可离线打开的 HTML 调试台。每个镜头都有自己的控件。你可以拖动定位点、逐帧预览、对比原始效果，再把调整保存为 JSON 预设。

## 直接让智能体安装

把下面这段话发给 Codex、Claude Code、Cursor Agent 或其他支持 [Agent Skills](https://agentskills.io/) 的智能体。

> 请从 https://github.com/ZhengNKU/motion-tweaker 安装 Motion Tweaker 到你的个人技能目录。先检查仓库内容和已有版本，保留完整目录结构。安装后确认能读取 SKILL.md、运行 Python 3.9+，并告诉我安装位置和调用方式。已有同名技能时先检查本地修改。

只想在当前工程使用时，把「个人技能目录」改成「当前项目的技能目录」。安装后如果技能列表没有刷新，重新打开会话。

## 手动安装

在终端运行对应的一条命令。每条命令都将仓库克隆到该智能体的个人技能目录。

| 智能体 | 安装命令 | 调用方式 |
| --- | --- | --- |
| Codex | `git clone https://github.com/ZhengNKU/motion-tweaker.git ~/.codex/skills/motion-tweaker` | `$motion-tweaker` |
| Claude Code | `git clone https://github.com/ZhengNKU/motion-tweaker.git ~/.claude/skills/motion-tweaker` | `/motion-tweaker` |
| Cursor Agent | `git clone https://github.com/ZhengNKU/motion-tweaker.git ~/.cursor/skills/motion-tweaker` | 在 Agent 中输入 `/motion-tweaker` 或直接点名 |

其他智能体可按各自的技能目录规范安装。安装后应能在同一目录下找到 [SKILL.md](SKILL.md)、`scripts/`、`assets/` 和 `references/`。智能体需要能读取视频源工程、写入输出文件并执行 Python 3.9+。目前已在 Codex 中验证完整流程，其他客户端的实际效果取决于工具权限和运行环境。

## 使用

在视频工程目录打开智能体，发送这条指令。

> 用 Motion Tweaker 给刚生成的视频做一个专属调试台。按镜头提供可调参数，保留原素材和时间轴，验证预览后给我 HTML 文件。

智能体会读取渲染入口，编写参数定义和适配器，再打包为单文件 HTML。例如，城市点亮动画可以调亮灯时机和光晕，波形动画可以调振幅和频率。

- **Canvas / WebGL** 工程可在支持 WebCodecs 的桌面 Chrome 中直接导出 MP4。
- **HTML / GSAP 等 DOM** 工程支持预览和导出参数，成片由原工程渲染。
- **只有 MP4 成片** 时，智能体会先查找对应源码。缺少源码时，内部图层和动画曲线无法直接调整。

## 工程适配

[适配接口与示例](references/adapter.md) 介绍如何编写 motion.json 和 adapter.js。内置 Mediabunny 1.66.8 使用 [MPL 2.0](assets/vendor/mediabunny.LICENSE)。
