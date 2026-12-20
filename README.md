# vibe-learning-mobile

Android 本地学习笔记 · 0.7 测试版。安装 [APK](deliverables/vibe-learning-mobile.apk) 后直接打开「开始」，不用电脑、账号或网络就能翻看冰块浮力示例，写笔记并导出。安装要求 Android 8.0 以上及更新的 Android System WebView，实际验证为 Android 15 模拟器。采用本地测试签名，未发布到应用商店。

## 0.7 新增
首页点「外观」，选择松风山水、轨道蓝图、铅笔漫画、星夜灯塔、潮汐版画或经典薄荷。未设置时采用松风山水。明暗跟随系统，选择保存在本机，不随笔记备份迁移。可先打开[六种外观对照](docs/previews/looks07.html)查看首页、深色和图解。

## 0.6 新增
- 首页「离线实验」→「更多图解」→「月相」。直接选择八个阶段，同时查看月球位置、地球上看到的形状和亮区比例。生成的月相图也可切换观察阶段，保留原图说明。追问会带上当前观察结果。
- 含新增月相或月相观察位置的备份请使用 0.6 或更高版本恢复。升级前请先备份，勿卸载。

## 0.5 新增
- 多步图解可展开「步骤目录」直接跳转，重开笔记继续上次进度。相遇实验保存当前位置，导出同时显示当前距离和相遇地点。带相遇进度的备份请用 0.5 或更高版本恢复。
- 模型能按约定逐行返回文字时，支持八类本地图解。仍需遵循格式，普通散文会保留原回答并提供补画入口。

## 0.4 新增
- 「离线实验」→「更多图解」→「条形图」或「时间线」→「改变条件」。可添加、移除、上移各项，点「应用条件」更新图解，再保存为笔记。切换图解会放弃尚未保存的实验。
- 恢复前可翻页核对所有待新增标题、文件夹和副本标记。确认操作一次合并全部页。

## 0.3 新增
- 首页「离线实验」→「更多图解」。点选分数、函数、条形图或时间线，拖动滑块或直接点图。分数和函数还可以展开「改变条件」，应用后保存为笔记。[模拟器示例](docs/previews/android-v3-chart.png)
- 首页「备份与恢复」默认加密保存 .vlb。请单独保管密码，忘记无法找回。支持导入 0.2 的 JSON。本机数据库、明文 JSON 和 HTML 仍为明文。更新请用同签名覆盖安装，先备份，避免卸载。

## 0.2 功能
- 首页「备份与恢复」可保存整个本机笔记库。恢复前核对差异，只新增，已有版本保留。备份包括草稿和历史内容，加密前上限 12 MiB。详见[备份说明](docs/backup.md)。
- 首页「离线实验」可调节两车的间距与速度，拖动进度查看位置。右上角「试试两把锁」可预测、换加锁顺序并做变式练习。两种实验都能保存为笔记。
- 模型可返回关系、对照、月相或相向匀速相遇图。分步关系也支持普通文本。图解失败可补画，确认替换后可以切回上一版。知识图谱中可打开全库关联。
- 从 0.1 更新请使用原签名覆盖安装，避免卸载。未备份的笔记仅存于手机。真实供应商和新手验收情况见[参与事项](docs/pending.md)。

## 使用
- 首页点「新建提问」或「写空白笔记」。笔记和草稿自动写入本机 SQLite。编辑时可插入、移动、修改、删除内容块。确认删除后无回收站。
- 「模型设置」使用信任且允许移动访问的 Chat Completions 兼容网关，填写完整 HTTPS 地址（例如 https://gateway.example/v1/chat/completions）、模型和短期访问令牌。令牌只在当前页面所属的 Activity 内存中保留，关闭后须重填。地址不能包含账号、密钥或查询参数。请勿使用长期服务密钥。
- 每次生成前检查目标、模型和发送文字。选中文字点「引用追问」，未选中时引用整段。图解可按步骤追问，重画须确认替换。模型给出普通文字时保留文字并提示缺图。一次发送可能计费，取消不能保证撤销费用。
- 「整理与导出」里用 / 分层，例如 自然/物理。标签用空格分开，首页搜索 #标签。知识图谱按手动关联显示一层，点邻居可接着看。
- 「导出副本」保存单篇静态 HTML，展开全部步骤并保留公式源文。未发送的草稿和待确认的新图不导出。不能用该副本恢复数据库。卸载或清除应用数据会丢失本机笔记。

## Windows 构建
需要 PowerShell 7、JDK 21、Node.js 24、npm、Chrome。使用 Google Android SDK 前须接受相应许可。首次准备会在 work 下放置 Build Tools 35、Android 35 平台、KaTeX 和 Playwright Core。应用启动不依赖这些工具。

```powershell
./scripts/prepare.ps1
./scripts/build.ps1
node tests/core.cjs
node tests/ui.cjs
node tests/restore-ui.cjs
node tests/charts.cjs
node tests/editor.cjs
node tests/steps.cjs
node tests/lunar.cjs
node tests/looks.cjs
node tests/layout.cjs
```

脚本用 javac、D8、AAPT2、jar、zipalign 和 apksigner 构建。保留本机 work/test.jks 和忽略的 .env，丢失签名将无法覆盖更新。APK 输出到 deliverables，编译产物和测试密钥不进 Git。不要对同一目录并行执行不同构建。

## 依据与边界
[0.7 实测与限制](docs/validation-07.md) · [0.6 实测与限制](docs/validation-06.md) · [0.5 实测与限制](docs/validation-05.md) · [0.4 实测与限制](docs/validation-04.md) · [0.3 实测与限制](docs/validation-03.md) · [0.2 实测与限制](docs/validation-02.md) · [0.1 记录](docs/validation.md) · [界面比较](docs/ui-findings.md) · [本地绘图](docs/rendering-findings.md) · [需求](docs/requirements.md) · [设计](docs/design.md) · [验收项目](docs/implementation.md) · [笔记](docs/notes.md) · [模型能力](docs/capabilities.md) · [素材](docs/visual-assets.md)

保留[界面调研任务](docs/ui-research.md)、[绘图调研任务](docs/rendering-research.md)、[反方评审](docs/critical-review.md)和[正方答辩](docs/affirmative-review.md)。本轮采用的试版选项仍可调整。
