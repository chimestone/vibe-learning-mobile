# 0.1 测试记录 · 2026-12-18

Windows、PowerShell、JDK 21.0.11、Node 24.13.1。合成数据，真实推理调用 0 次。未访问桌面学习记录。

## 交付与 Android
- 包名 app.vibelearning.mobile，API 26–35（最低 26，目标 35，无最高限制），379570 字节。SHA-256 为 484FEE98589D06652138A0E8DD7DF0D1D2BFBBF97FC449AE47BDD63E6DE0FAC3。apksigner 校验 v2/v3 通过。仅声明 INTERNET，禁明文和默认备份。查看归档确认无测试证书、模拟网络配置、令牌或签名私钥。
- Google Android 15 AOSP x86_64 模拟器，WHPX，720×1440，密度 320，WebView 124.0.6367.219。初始软件模拟停在 offline，改用已有硬件加速。首包状态栏重叠，改为外层 FrameLayout 处理边距。Windows 归档曾出现反斜杠，改用 jar 写入资源并在构建时检查。最终包覆盖安装成功，am start -W 冷启动单次 497 ms，非内容就绪时间。公式页主进程 dumpsys meminfo 单次 PSS 48016 KB，未合计 WebView 子进程。
- V03/04/08/10/12/14/17 部分验证。[首页](previews/android-home.png) → 开始 → [翻步](previews/android-step.png)。[空白笔记输入](previews/android-keyboard.png) → force-stop → [重开](previews/android-restart.png)，标题与正文保留。系统文件选择器保存 OfflineTest.html，adb 拉回 624 字节，核对正文。覆盖安装后再打开旧笔记并输入[公式](previews/android-math.png)。未做实体手机飞行模式、满盘、卸载还原或跨数据库版本升级。
- V09 原生模拟。用 openssl req -new -newkey rsa:2048 -nodes -x509 -days 1 -subj /CN=localhost -addext subjectAltName=DNS:localhost -keyout work/mock.key -out work/mock.pem 生成临时证书。运行 ./scripts/build.ps1 -Mock，单独包名 app.vibelearning.mock，仅对 localhost 加测试信任。在专用模拟器安装 work/mock.apk，adb reverse tcp:18443 tcp:18443，node tests/mock.cjs。设置 https://localhost:18443/v1/chat/completions、模型 test、任意虚构测试令牌。提问 Moon 并确认发送。服务校验 POST、Bearer 头、只有 model 和 messages 字段、一条用户文字、未包含冰块示例，返回固定内容。Android 成功显示四步，翻至第二步。断开反向端口，修正观察线覆盖文字后重新安装测试包，[重开仍在上弦月](previews/android-mock.png)。网络往返在修正前执行。测试服务已退出，模拟器已关闭。
- 未接真实供应商，无法推断模型首次成功率、事实正确率、费用、延迟或跨供应商兼容性。令牌不写入页面及数据库，不自动重发。应用未做独立安全审计。

## 浏览器与判据
Chrome 159.0.8154.59 + Playwright Core 1.56.1。node tests/ui.cjs 使用替代 Phone 桥与本地存储，页面请求监听计得外部请求 0，不能推断 Android 全进程流量。最终回归通过。
- V01/02/07/11。[死锁](previews/cycle.png) 甲等乙释放 B、乙等甲释放 A，第二步必须有两条边。首次仅有回边，已补前序关系。[月相](previews/moon.png) 北极上空俯视，光从右入，右、上、左、下依次为新月、上弦、满月、下弦。右侧为北半球常见朝向的简化示意，未模拟轨道倾角、食和实际角尺度。长中文分别检查 320×640 的 160% 字号、390×844 默认、760×360 的 120%，[窄屏暗色](previews/narrow.png) 检查根页面不横溢。公式 E=mc² 验证 KaTeX 节点与 Android 上标。图片标签作为文字显示，无外部加载。
- V03/04/09/10/13/14/16。翻步追问不发送私人记录，取消后重载保留草稿。再生成预览与替换、移动和删除块、选区引用、编辑后失效提示、保存失败阻止返回、跨目录搜索、关联跳转和解除、导出后浏览器重开并检查步数。未验证所有输入法、辅助阅读器和超长内容。
- node tests/layout.cjs 比较同一长标签，固定 SVG 的文字实测边界须在 viewBox 内，自适应节点须不横溢且边界不重叠。三种尺寸固定单行都超界，折行方案均通过。[数据](layout.json) 为 5 次预热后 100 次写入并读取布局的第 95 百分位，毫秒，精度不足以比较微小差别。未测手机帧时间和多方案内存占用。

## 仍待验证
V05/06 新手真实操作、学习效果和延迟复测未执行。V15 给真实模型分别问冰浮与结冰密度，前者须讲排水与力平衡，后者须讲普通冰的开放晶格、等质量体积增加及密度降低，不能混算。未取得付费授权。Q02–06 采用试版选择，Q15 无在线找图。未提供完整备份恢复、桌面导入、全库图谱、流式增量、通用自由绘图或独立图片识别。数据库按单篇 JSON 保存，单篇上限 900000 UTF-8 字节，启动读取全库，超大库性能待测。请求限 24000 个 Java 字符，响应限 256 KiB，图解限 32 步。
