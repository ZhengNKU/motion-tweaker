# Motion Tweaker

**Motion Tweaker 为每个代码渲染的视频工程生成一套专属 HTML 调试台。** 智能体读取源代码和时间轴，把每个镜头的实际效果接到对应控件上。切换镜头时，右侧参数随之变化。比如《点亮高淳》的大桥镜头能调水面波纹，老街镜头能拖动灯笼光晕。

**调节内部动效需要可编辑的渲染代码和相关素材。** 即使视频由 AI 生成，只有 MP4 成片也无法直接修改原来的图层和动画曲线。实拍或文生视频如果经过代码合成，可以调整代码控制的字幕、转场和特效。

调试台是一个可离线打开的 HTML 文件，支持逐帧预览、原版对比和 JSON 预设。

## 从抖音参考视频到专属调试台

已有代码工程可以直接调用 `motion-tweaker`。从抖音链接开始时，先选一个分析 Skill，再让智能体结合你的素材生成可编辑工程。下面三个项目按用途选用。

| 公开 Skill | 输入 | 输出与限制 |
| --- | --- | --- |
| [viral-video-distiller-pro](https://github.com/YvanDeng/viral-video-distiller-pro) | 抖音分享链接或本地视频 | 分析节奏、字幕和镜头，输出改编方案、分镜和渲染清单。需要另接渲染器。 |
| [viral-video-breakdown](https://github.com/KINNONG/viral-video-breakdown) | 抖音分享文本、链接或本地视频 | 提取关键帧、转写和拆解报告，适合先判断哪些效果可以用代码实现。 |
| [reverse-any-video](https://github.com/heygen-com/hyperframes/blob/main/skills/reverse-any-video/SKILL.md) | 有权使用的本地参考视频 | 重建可编辑的 HyperFrames 工程。该功能需要 HyperFrames Pro。 |

**从链接开始**，可以把下面这段话发给智能体。链接无法解析时，提供有权使用的本地视频。

> 分析这条抖音链接的镜头节奏和动效。用我提供的素材做一版原创动画，先说明哪些效果可以用代码实现。生成初版后保留渲染代码、素材和时间轴，再用 Motion Tweaker 为每个镜头生成专属 HTML 调试台。

分析报告、分镜和渲染清单还需要转成实际可运行的代码工程。Motion Tweaker 读取这个工程，为每个镜头绑定可调参数。上述项目的能力依据各自的公开文档整理，尚未做端到端联调。

## 示例 · 点亮高淳

![点亮高淳调试台，左侧是七个镜头，中央预览固城湖大桥，右侧调节灯光和波纹，底部显示音频波形](docs/gaochun.png)

选中「固城湖大桥」后，可以调桥身亮度、水面波纹和亮灯节奏。切到「高淳老街」，就能在画面上拖动四盏灯笼的光晕。这个项目从原 C++ 工程提取了分层素材和亮灯时序，用 WebGL 实现交互预览。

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
