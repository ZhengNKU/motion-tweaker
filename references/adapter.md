# 工程接口

构建环境为 Python 3.9+ 标准库。页面内置渲染器和所有素材，适合能装入浏览器内存的短片。需要支持 WebCodecs 的桌面 Chrome 导出 MP4。构建目录中的最小示例如下。

## motion.json

```json
{
  "id":"opening", "title":"开场动画", "width":1280, "height":720,
  "fps":30, "frames":90, "initialFrame":38,
  "scenes":[
    {"id":"intro","name":"标题入场","start":0,"poster":38,
     "groups":[{"tab":"标题","label":"入场动效","controls":[
       {"key":"rise","label":"上移距离","type":"range","min":0,"max":320,"step":1,"default":120,"unit":"px"},
       {"key":"color","label":"文字颜色","type":"color","default":"#d2ff71"},
       {"key":"title","label":"标题","type":"text","default":"初见","maxLength":20},
       {"key":"anchor","label":"落点","type":"point","default":[640,360]}
     ]}]}
  ]
}
```

- 宽高用偶数。帧从零开始，start 为包含的起始帧，下一镜起始帧为本镜结束边界。poster 与 initialFrame 都用全片帧号。每镜可加任意绘制数据。全局控制写在顶层 global.groups。镜头 ID 避开 global，键名以英文字母开头。
- 顶层 assets 用键名映射相对路径，如 `{"photo":"assets/01.jpg","track":"assets/mix.wav"}`。audio 填 track，使用已与全片对齐的混音，导出按画面时长裁切或补静音。marks 为节拍帧号数组。credit 写来源和授权。镜头 thumb 为缩略图键，strip 为横向拼合的胶片图键，Canvas 缺省自动生成缩略图。
- 其他控件有 toggle 布尔值、select 字符串并附 options 如 `[["soft","柔和"],["hard","锐利"]]`、path 固定长度坐标数组如 `[[100,200],[600,450]]`。所有控件都要有 default。默认坐标单位为原始画面像素。

## adapter.js

```js
async function createMotion({project, files, load, node}) {
  // const image = await load('photo')
  return {
    draw({ctx, local, params}) {
      const p = Math.min(1, local / 50)
      ctx.fillStyle = '#141821'
      ctx.fillRect(0, 0, project.width, project.height)
      ctx.fillStyle = params.color
      ctx.font = 'bold 96px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const [x, y] = params.anchor
      ctx.fillText(params.title, x, y + params.rise * (1 - p) ** 3)
    }
  }
}
```

工厂在初始化期间异步加载素材，files 是 data URL 字典。可通过 FontFace 注册内联字体。draw 必须同步、可任意跳帧、无外部时钟依赖。每次从参数重算，给随机效果固定种子。传入字段为 frame、time（全局秒）、index、scene、local（镜头内帧）、length（镜头帧数）、params、global、values、ctx、node。Canvas 必须用 draw 当次传入的 ctx 绘制，对比画面复用同一工厂的不同目标。WebGL 可在独立画布渲染后 drawImage。若需要坐标变换，在返回对象增加 projectPoint(state,key,[x,y]) 和 unprojectPoint(state,key,[x,y])，分别返回屏幕像素与素材像素坐标对。

## 其他工程

- HTML、GSAP、HyperFrames 可在顶层设 mode 为 dom，每镜提供 thumb。工厂对每个 node 创建独立的作用域或 ShadowRoot，使用内联样式与已审查的本地依赖。禁用自动播放，等待字体就绪。draw 通过 textContent、样式变量、动画 currentTime 或暂停后的 timeline.seek(time, false) 更新。参数改变时重建捕获了旧值的 tween。对比模式有两份实例，避免共享时间轴和全局选择器。
- DOM 页面支持预览与导出 JSON。把 values 注入原工程副本的参数入口，复用原项目渲染命令。原生程序或 Remotion 可移植其确定性绘制函数，或在原环境生成分层素材。优先保持运动曲线和图层精度。
- 单文件 CSP 限制外部访问。适配器以页面脚本执行，先检查代码。脚本文本中的 HTML 脚本结束标签需要转义。内置 Mediabunny 1.66.8 的许可证见 assets/vendor/mediabunny.LICENSE，源码见 https://github.com/Vanilagy/mediabunny 。
- 自动核验可使用 window.motionTweaker.seek(frame)、frame()、state()。预设包含 format、schema、project、values。浏览器本地存储仅作自动草稿，跨设备用下载的 JSON。
