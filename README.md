# 极光之夜 · Merry Christmas

[在湖畔看烟花](https://zjxsadsad.github.io/silver-noel/)

[![雪山、极光与湖面上的银色圣诞树](cover.jpg)](https://zjxsadsad.github.io/silver-noel/)

湖面泛起涟漪，一束光沿螺旋升空。星尘散落在水上，再从倒影里长成一棵银树。树顶亮起后，五轮烟花伴着铃声在松林上空盛开。

## 观看

- 整段动画长 15 秒。点「聆听」开启原创配乐《Boreal》，点环形箭头从头播放。
- 拖动旋转树身。星星点亮后，轻点夜空，在指尖放一朵烟花。
- 按空格暂停或继续，左右方向键旋转，按 R 重播。
- 开启系统「减少动态效果」后，先显示静态贺卡，需要时可手动播放。
- 横屏保留左侧逐行出现的代码，竖屏将代码收在序幕，给极光与烟花留出空间。

## 运行

直接在浏览器里打开 `index.html`，或在这个目录运行 `python3 -m http.server 8080` 后访问 `http://localhost:8080`。字体、音频和绘制脚本均在本地，无需安装依赖。

- `atmosphere.js` 计算极光和水面折射，`shore.js` 绘制远山、雪林和木屋。
- `pine.js` 用 WebGL 2 驱动 164,958 颗粒子，提供 Canvas 2D 备用绘制。`crystal.js` 绘制玻璃挂饰。
- `celebrate.js` 绘制带有升空尾迹、重力和余烟的烟花。`noel.js` 控制镜头、降雪、文字、声音和交互。
- 使用 `?render=1` 隐藏控件并停下自动播放，等待 `window.noelReady` 后可调用 `window.renderNoel(秒数)` 指定画面。

手写英文使用 [Great Vibes](OFL-GreatVibes.txt) 字体子集，随附 SIL Open Font License 1.1。
