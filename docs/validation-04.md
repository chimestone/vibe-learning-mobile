# 0.4 验收 · 2026-12-18

Windows，Chrome 159.0.8154.59，Node 24.13.1，Android 15 AOSP 模拟器 720×1440。沿用本地测试签名，版本号 4，APK v2/v3 签名验证通过。SHA-256 为 CB516344CD9084AB2BBB4F8B19F5A9C17218F941AF2D8A39A20F2B2876279B1C。

- 设备从 0.3 覆盖安装成功，冷启动后打开[条形图编辑器](previews/android-editor04.png)，执行移除。尚未在真机测试输入法和辅助功能。
- 浏览器 tests/editor.cjs 在 320×640 离线操作。空数值和重名拦截通过，负小数、单位、上移、事件换行、特殊字符、保存重开和备份往返通过。验证 [17 篇分三页](previews/restore-page.png)，含一个冲突副本。取消后原库未变，确认后共 20 篇，再次导入新增 0。此项使用模拟存储。
- core、ui、restore-ui、charts 均通过。layout 对照的固定尺寸样例仍裁切，自适应样例在三个尺寸均放得下。主机重跑 VaultTest 通过，interop 的 interrupt 用 [0.3](validation-03.md) 留存的加密文件复验十篇内容。未在 0.4 重新执行手机端加密往返。
- 仅处理合成数据。待真实模型与真人验证的事项见[清单](pending.md)。
