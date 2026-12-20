# 0.6 验收 · 2026-12-18

Windows、Node 24.13.1、Chrome 159、独立 AOSP Android 15 x86_64 模拟器，720×1440。全程使用合成笔记。正式交付的[本地测试包](../deliverables/vibe-learning-mobile.apk)为 versionCode 6，签名 v2/v3 通过。SHA-256 为 F436E58EBCFAE6D98BEB18012076A810D3F6FE6B3B524758B7DD6A4B8EA788FD。

## Android 加密恢复

同一模拟器内分别安装普通包和 scripts/build.ps1 -RestoreTest 产生的独立测试包。后者仅修改清单内的包标识、显示名称及入口类名写法，使用同一份应用逻辑，拥有独立 SQLite 和内置教程。只在隔离设备上使用。两次测试均通过系统文件选择器和原生密码窗口操作，未读取用户笔记。

1. 0.5 导出 11 篇加密文件。另一应用输入错误密码，提示文件或密码不正确。取消后重新选择，正确密码解锁。[恢复预览](previews/android-import06.png)新增 11 篇，含一个因内置教程编号冲突而生成的副本。确认后强停，重启，再次加密导出 12 篇。node tests/interop.cjs device06 独立验证文件头、认证标签、内部摘要和记录。除冲突教程按策略更换 ID，原有 11 篇全部字段一致，相遇进度为 50%。

2. 两个包均升级到 0.6，普通包在离线实验中选择盈凸月，保存并重新加密导出 12 篇。独立包[预览只新增一篇](previews/android-lunar-restore06.png)，跳过相同的 11 篇，无额外冲突。确认写入，强停并重新打开，导出 13 篇。node tests/interop.cjs lunar06 对照上一轮目标库加一篇新图，所有字段一致，原图编号 1、观察位置 5。
3. 复核命令使用 work 内的配套合成文件，依次为 initial06.vlb、restored06.vlb、lunar06.vlb、final06.vlb。测试密码由旧合成样本 roundtrip.json 的摘要派生，不能用于实际笔记。主机 VaultTest 另测随机性、Unicode、错密、篡改、截断和 12 MiB 边界。未模拟两台实体手机或写入时断电。

## 月相与图解

[布局预览](previews/options06.png)与[交互实测](previews/lunar06.png)。node tests/lunar.cjs 比较八种 JSON 和逐行文字的解析结果，按半像素网格采样 SVG 亮区，面积占比与预期相差小于 1 个百分点，盈亏左右方向正确。切换八个阶段时按钮区纵坐标不变。覆盖保存重开、观察位置快照、后续切换、导出、备份和窄屏深色。core 另查旧编号和非法编号。

ui、steps、restore-ui、charts、editor 均通过。[排版对照](layout-06.json)的固定尺寸示例有裁切，自适应样例三个尺寸均放得下。

模型返回值由测试构造，真实模型合规率、真机间文件迁移和学习效果仍见[待参与清单](pending.md)。
