# 21 · 本地展示，2026-12-18
复核父目录 answer-spec.md、template.html、schema.md。沿用一步一变、当前重点用颜色和文字双标、选区快照、say 可搜索。放弃固定 300 宽图内排长句和执行外来标记。仅用合成材料。

|路线|适用与代价|
|---|---|
|[Compose UI](https://developer.android.com/jetpack/androidx/releases/compose-ui) 1.7 系列，[TextMeasurer](https://developer.android.com/develop/ui/compose/graphics/draw/overview) + Canvas|AndroidX Apache 2.0，候选工程下限 API 26。原生测字与绘制可分离，仍须手工实现选区、语义、公式和矢量导出，依赖编译插件匹配。|
|系统 WebView + 本地几何 SVG + 普通文本|拟定 API 26+ 且更新 WebView ≥105。系统负责中文字体，DOM 提供换行选区，几何与说明分离，可直接导出 HTML。须防[桥接风险](https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges)，禁外部加载、跳转和模型 HTML，凭证只在原生端输入。|
|[Dagre](https://github.com/dagrejs/dagre/releases) 1.x，[MIT](https://github.com/dagrejs/dagre)|浏览器布局库，无 Android API 下限承诺，仅考虑维护中的组织包。通用有向图可分层，需另测字宽和回边，窄屏先比较逐边分解与固定图。|
|预置组件与混合|月相需要固定光向与观察点，流程可纵排，环路不能遗漏回边。公式用 [KaTeX 0.16.25](https://github.com/KaTeX/KaTeX/releases/tag/v0.16.25) MIT 和离线字体，限制扩展与信任，保留源式；导出可用源式。|

Q15 采用自绘几何和文字替代，Emoji 字形方向不可靠。实物辨识须提示缺少实拍。[Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) 逐文件核对署名、许可和改编，[接口规则](https://foundation.wikimedia.org/wiki/Policy%3AWikimedia_Foundation_API_Usage_Guidelines) 要求遵守限流。关键词会离机，具体配额、认证、费用未确认，未接入。遵循 [OpenAI 密钥提醒](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)，兼容格式仅供允许移动使用的自有网关，禁预置共享密钥。性能、隔离与可用性须单测。
原型后结论见 [实测记录](validation.md) 和 [布局数据](layout.json)。采用可换行的关系节点、局部自绘 SVG 与离线 KaTeX。固定单行长标签在三种宽度均越界。
0.2 使用本地几何车图和位置计算，参数仅支持同时、相向、匀速和正数。对照标签折行，步骤无效时保留文字。见 [验证结果](validation-02.md)。

## 0.3 本地绘图
函数在固定横轴上用二次贝塞尔曲线表示，按纵轴范围独立缩放，点选吸附到 0.1。条形以零为基准，时间线等距表示顺序，不表示时长。选型及验证见[实测](validation-03.md)。

## 0.6 月相图

依据 [NASA 月相说明](https://science.nasa.gov/moon/moon-phases/)核对受光半球和八阶段顺序。采用等角度的理想示意，俯视图右侧入射阳光，地球视角用圆弧和椭圆弧描述亮暗边界。亮区比例为 (1 − cos θ) / 2，θ 从新月起算。面向月北朝上的示意，不预测日期、实际仰角、天平动或月食。通过 Canvas 对 SVG 路径做面积和左右方向检查，详见 tests/lunar.cjs。
