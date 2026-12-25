## UI 设计

+ 设计工具：Figma MCP
+ 设计稿：https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/%E4%B8%AA%E4%BA%BA%E7%BD%91%E7%AB%99?node-id=0-1&t=lqkl6kYoMEemDHkZ-1


## 页面

+ 个人主页
+ 项目详情页

## 首页设计稿

### v2

+ [Desktop · 1440 × 7619](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=9-105) · [Mobile · 768 × 5686](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=9-159)
+ [v2 组件与素材](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=9-2) · [互动头像](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=9-64)
+ [MotionSites 原页](https://motionsites.ai/design/living-portrait-hero) · [设计提示词](../assets/ui-design-prompt/首页设计参考-1.md)

首屏使用 #0C0C0C 背景，Kanit Black 英文标题从 #646973 渐变到 #BBCCD7，中文使用 Noto Sans SC。桌面与移动头像分别宽 655px 和 600px。移动版减少头像对人名的遮挡，缩短技能编号和正文的间距。

首屏下方依次为双排画廊、四角装饰的自我介绍、白底五项技能、深色三张项目卡和联系区。原模板的服务列表替换为求职者的技能，项目卡采用左侧两张小图、右侧一张大图的布局。画廊和封面沿用模板示例图，项目名称和指标来自简历。

在 Figma 演示模式中可以悬停或点击头像、横向浏览画廊、点击导航和联系按钮。项目卡在画布上展开，便于逐张审阅。网页实现时按提示词补充连续视线跟随、拖拽回弹、两排画廊反向随滚动位移、逐字淡入和项目卡吸顶叠放。

### 初稿

+ [Desktop · 1440 × 3224](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=5-22)
+ [Mobile · 768 × 2993](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=5-40)
+ [首页组件](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=5-5) · [首页设计参考 1](https://www.figma.com/design/mP6T6FK6ZDhNgLbufuujqm/个人网站?node-id=2-2)

首屏将 3D 头像叠在银灰渐变标题前，左下方展示完整中文姓名和求职方向。中文使用 Noto Sans SC，英文主标题使用 Montserrat Black，数字与英文辅助信息使用 Manrope。

桌面版左右边距 64px，项目说明与标题并排，技能和经历分栏。移动版设计宽度下左右边距 36px，项目说明移至标题下方，技能和经历改为单列。更窄屏幕下，标题和头像随视口等比缩小，简介与联系按钮空间不足时分行。


## 语言

+ 简体中文


## 设备

+ 每个页面设计 Desktop（1440px）和 Mobile（768px）两套 UI，切换断点为 768px
+ Desktop 和 Mobile 都支持响应式
