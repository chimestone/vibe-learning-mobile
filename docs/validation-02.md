# 0.2 验证记录 · 2026-12-18

Windows PowerShell，JDK 21.0.11、Node 24.13.1、Chrome 159.0.8154.59。Android 15 AOSP x86_64 模拟器，720 × 1440，320 dpi。合成内容，无桌面笔记、无真实模型调用。

交付文件 deliverables/vibe-learning-mobile.apk，392049 字节，包名 app.vibelearning.mobile，versionCode 2，测试签名 v2、v3 通过。SHA-256 为 6A034DF782E58FC07C69FCDF1F2313152F2AE8CA1747B8049FD3E8CB7C63A377。最终包覆盖安装成功，am start -W 单次冷启动 550 ms，此数不代表页面完成时间。归档检查未发现模拟证书、测试脚本或模拟网络配置。

## 图解与界面 V01–04、V07–11、V13–17

- node tests/core.cjs 验证 JSON、纯文字竖线格式、长短字段、未知图形、非法参数、缺失步骤、错误月相、超过 32 步、冲突关联级联、重复恢复、编辑副本后再次恢复、截断、格式版本、摘要与重算摘要的畸形数据。16 组速度 × 101 个进度点共 1616 个位置样本通过，断言距离、顺序和边界。不能据此推断模型的语义正确率。
- node tests/ui.cjs 复验 0.1 工作流。node tests/restore-ui.cjs 在 Chrome 离线模式下验证[相遇实验](previews/meeting.png)、进度追问、[死锁预测](previews/locks.png)、更换资源、关系图、错误定位与补画、[对照图](previews/compare-step.png)、切回原图、草稿重新加载、校验错误、取消、写入失败与完整恢复。两组浏览器测试均通过，监听到外部请求 0。浏览器用模拟桥，应用进程总网络流量未测量。
- 320×640、390×844、760×360 三个窗口检查页面横向边界，新页面另用 26px 根字号和深色主题。node tests/layout.cjs 的[原始结果](layout-02.json)显示固定单行长标签三组都越界，折行节点均满足边界与顺序断言。未测真机掉帧、读屏和复杂输入法。
- 独立测试包用 ./scripts/build.ps1 -Probe，在模拟器启动 app.vibelearning.probe/app.vibelearning.mobile.ProbeMain。VibeProbe 日志显示响应解析与配置检查通过。验证纯文本、分段文本、图片、混合返回、截断、空内容、令牌回显、空令牌和无效地址。未实际中途切换真实供应商。0.1 的 HTTPS 模拟记录另见 [原测试](validation.md)，本轮没有把模拟当作真实推理或重复计入 0.2 网络实测。

## 数据 V04、V10、V12、V16

- 0.1 两篇旧笔记在升级后可读取。Android 系统选择器[保存并读回](previews/android-backup.png)。另一个已有独立数据的模拟应用成功合并、强制关闭、再次导入，新增 0 篇。
- 浏览器生成四篇合成笔记，含草稿、公式以外的互动图、原答案、上版图、目录、标签、引用与关联。在已有两篇的 Android 库[预览并确认](previews/android-restore.png)，强制关闭并重启，重新导出六篇。运行 node tests/check-roundtrip.cjs work/phone.json work/device-batch.json work/roundtrip.json，校验三份摘要，按 ID 排序逐字段一致。输入文件在本机忽略的 work 中，重现需保存本机初始备份、当次导入的 fixture-02.json 和恢复后备份。
- 首次复验发现关联已指向新副本时会将一篇误判为新增。修复了关联重写后的查重，并在测试中固定这一情形。用修正后的交付包覆盖安装，重新打开同一文件，[跳过全部四篇](previews/android-repeat.png)。
- 测试包在第二条 INSERT 触发真实主键冲突，确认整个库与写入前一致，再提交两个合法对象，Android [回滚和提交测试通过](previews/android-rollback.png)。没有执行清库、满盘、跨数据库表结构升级或恢复过程中断电。0.2 沿用原表，备份格式 v1。
- 真实模型质量、新手理解、设备兼容和发布条件见[参与事项](pending.md)。
