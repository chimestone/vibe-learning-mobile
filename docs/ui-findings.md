# 23 · 界面对照，2026-12-18
按当天公开指南核查，未实机操作竞品，未标版本的网页按滚动版本记录。

- Android [尺寸与字号](https://developer.android.com/design/ui/mobile/guides/layout-and-content/grids-and-units)、[触控](https://support.google.com/accessibility/android/answer/7101858)、[Android 15 窗口](https://developer.android.com/about/versions/15/behavior-changes-15)。触控至少 48dp，系统字号随动，内容随宽度折行，原生处理系统栏与键盘。横向限制阅读宽度。
- [iPhone 中文备忘录](https://support.apple.com/zh-cn/guide/iphone/iphedddbfdf9/ios) 支持跨目录标签。保留最近笔记和搜索，新手用显式标签输入，无须记语法。
- [Play 图书 Android](https://support.google.com/googleplay/answer/3165868?co=GENIE.Platform%3DAndroid) 按选区批注，旧版 2025.1.10 有差异。采用选中文字和段落入口并存，编辑后保留引文。
- [Obsidian](https://obsidian.md/help/Plugins/Graph%2Bview) 局部图有深度概念。采用一跳手动关系，可跳到邻居再看，不猜测因果。
- [互动学习案例](https://openai.com/index/new-ways-to-learn-math-and-science-in-chatgpt/) 可改变参数。先把一次变化和解释放在一起，按 21 对比同位翻页与纵排。新建优先显示提问、保留空白入口，失败保留原问题并手动重试。新手完成率、竞品异常恢复及中文大字号行为未核实。
预览见 [同题对照](previews/compare.png) 和 [可翻步原型](previews/compare.html)。Chrome 1260×580，四栏各 302px。A 能同时找到两种新建，第二步保留两条边，选作交互基线。B 便于上下对照，用于静态导出。固定 SVG 文本随容器缩小，正式版改用可折行标签与独立几何。
