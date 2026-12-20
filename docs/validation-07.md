# 0.7 外观验收 · 2026-12-18

[六种外观对照页](previews/looks07.html)可切换封面、首页、深色和图解。它使用同目录的截图，离线查看时请保留整个目录。[总览图片](previews/styles07.png)可单独查看。

- Windows、Node 24.13.1、Chrome 159。node tests/looks.cjs 检查六套外观，390×844 明暗两种、320×640 标准及深色 1.6 倍、760×360 横向 1.2 倍。首页、外观页和示例阅读页共 90 个组合，未发现横向溢出、封面标题越界或可见按钮高度小于 48 CSS 像素。使用模拟存储，切换后重载偏好保留，笔记内容不变，远程请求为零。
- core、charts、lunar、steps、ui、editor、restore-ui 均通过。[排版对照](layout-07.json)固定画布仍有裁切，自适应样例通过。交互对照页的四组图片均在本地 Chrome 解码成功。
- Android 15 AOSP 模拟器 720×1440 从 0.6 覆盖安装，原有合成笔记仍可见。由默认松风山水进入[外观](previews/android-picker07.png)，选择星夜灯塔并强停，冷启动后[选择保留](previews/android-dusk07.png)。深色和大字矩阵在浏览器执行，厂商字体及真机系统栏仍待验证。未修改备份格式，未重跑 Android 加密迁移，上一轮证据见[0.6 记录](validation-06.md)。
- [测试签名安装包](../deliverables/vibe-learning-mobile.apk) versionCode 7，v2 和 v3 通过，SHA-256 为 36A96F4A8EB2CC3AF55C5C1CF3A91A3B230DA058F77548FD7620086E090042A3。
