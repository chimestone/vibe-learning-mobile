# 0.3 验收记录 · 2026-12-18

Windows、JDK 21.0.11、Node 24.13.1、Chrome 159.0.8154.59、Playwright Core 1.56.1。独立 Android 15 AOSP x86_64 模拟器，720×1440，WebView 124。全部为合成数据。

## 交付

[测试签名 APK](../deliverables/vibe-learning-mobile.apk)，versionCode 3，最低 API 26，目标 35，404396 字节。apksigner v2/v3 验证通过。SHA-256 为 `9F869BEBBB5DB634AA2B9FD44A8F9D47FF86C1151F865CD36A288D38FBFD0912`。从 0.2 覆盖安装，最终包冷启动 am start -W 为 602 ms，未测内容可操作时间。测试探针为独立包。

## 图解

[设计比较](previews/v3-design.png)后选择分格和默认加密方案。实测[分数](previews/v3-fraction.png)、[函数](previews/v3-curve.png)、[条形图](previews/v3-bars.png)、[时间线](previews/v3-timeline.png)和[设备点选函数](previews/android-v3-chart.png)。修复 5/8 被标为约数和早期原生密码弹窗按钮空引用问题。

按 README 运行 core、ui、restore-ui、charts、layout 均通过。保留原有 1616 项运动检查，新增 324 组分数和 4545 组函数数值检查、8 种无效输入。浏览器检查点选、滑块、复位、保存重开、引用、静态导出和恢复，覆盖 320×640、760×360、390×844 以及 26px 深色场景。三个界面测试未观察到外部请求。[排版记录](layout-03.json)

## 加密与恢复

```powershell
javac -encoding UTF-8 -d work/vault src/java/Vault.java tests/VaultTest.java
java -cp work/vault app.vibelearning.mobile.VaultTest
./scripts/build.ps1 -Probe
```

主机测试通过中文与 emoji 密码、重复加密随机性、错密、文件头与版本、盐、初始向量、密文和标签篡改、截断、追加、12 MiB 边界和超限 1 字节。模拟器独立探针输出 VibeProbe PASS Android encrypted archive suite，大文件边界仅在主机验证。

1. [Android 加密导出](previews/android-encrypted.png)六篇，文件 5370 字节。错误密码被拒绝，原窗口更正后[预览](previews/android-unlocked.png)新增 0，跳过 6。
2. 在隔离 work 目录保留同一轮样本。项目根目录执行 node tests/interop.cjs generate，用 Node 独立解密手机文件，对照旧版六篇，再生成四篇新图的加密包。[手机预览](previews/android-v3-restore.png)后确认，强停重启并重新加密导出。node tests/interop.cjs verify 比较十篇全部字段一致。重跑 charts 会更新样本编号，复测要重新配套生成和导出。
3. 最终包读取[旧版 JSON](previews/android-v3-legacy.png)，六篇均跳过。另选[五篇新记录](previews/android-v3-interrupt.png)，确认前强停，再次启动并加密导出。node tests/interop.cjs interrupt 验证十篇逐字段不变，密文不同。另复跑旧版 check-roundtrip，2+4=6，再导入新增 0。
4. 本次中断发生在预览阶段。写入时主键冲突回滚见 [0.2 记录](validation-02.md)。尚未模拟写入时断电、真实低存储或云文件服务故障。

[加密格式与限制](backup.md) · [待参与验证](pending.md)。未调用真实模型，未做真机、真人学习效果或安全审计。
