# Changelog

所有显著变更记录于此。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.3.0] - 2026-11-30

### Fixed
- **浮层焦点与键盘可达性**：引入共享对话框层级栈（`pushDialogLayer`），嵌套 `Modal`/`Drawer`/`ModalHost`/`CommandPalette` 时仅最顶层拦截 Tab 与方向键/Enter，修复底层对话框劫持顶层按键与焦点的问题；`CommandPalette` 补齐焦点陷阱并在关闭时正确恢复焦点（含焦点位于选项按钮时）；`Modal`/`Drawer`/`ModalHost` 关闭时不再抢回 `onClose` 已转移的焦点，`ModalHost` 队列切换不再窃取上层浮层焦点、会话结束重置焦点记忆；`Dropdown`/`ContextMenu` 键盘处理增加 IME 与 `defaultPrevented` 守卫；`ContextMenu` 随外部滚动关闭（内部滚动豁免）。
- **浮层定位**：菜单/Popover 在极小视口下对 120px 最小高度做锚点夹紧，不再溢出屏幕；`Dropdown`/`Popover` 通过 rAF 锚点追踪响应纯布局位移（如 SaveBar 出现导致 BackToTop 上移）。
- **Toast**：重复推送同类 toast 复用既有对象（键控行稳定），悬停暂停期间保持暂停、不再在光标下自动消失；前序 toast 过期不再使已聚焦的关闭按钮错指到其他 toast。
- **主题**：`THEME_COLOR_OPTIONS` cyan/mint 色板与 CSS 令牌对齐（#06b6d4/#2dd4bf）；View Transition 快速连切时旧过渡不再清除新过渡的坐标变量，`ready` 拒绝已捕获；`theme-init.js` 与生成脚本对存储 dark 模式移除硬编码 `light` 类。
- **表单控件（一）**：`Select` 的 Home/End/方向键跨越 40 条渲染窗口导航完整列表（按需扩容，含前缀禁用项场景）；搜索框显隐在打开时冻结，避免选项数变化导致焦点丢失。
- **表单控件（二）**：`MultiSelect` 支持 Tab 关闭浮层，清空全部/移除芯片后焦点回到触发器，不再遗留孤儿菜单或把焦点丢到 body。
- **表单控件（三）**：`Slider` 区分 input/change 双路径去重——同一手势的尾部 change 不再重复通知，受控值被父级拒绝/重置后再次拖动同一值可重新触发 `onChange`。
- **表单控件（四）**：`RadioGroup`/`Segmented` 接入 `FormField` 上下文（id/aria-describedby/aria-invalid），标签点击与读屏关联生效。
- **表单控件（五）**：`TagInput` 达到 `maxTags` 不再禁用输入框，保留 Backspace 删除路径（新增仍由 addTags 上限拦截）。
- **文件上传**：拖拽路径执行 `accept` 过滤（含 `*/*` 通配与 MIME 前缀），dragleave 对子元素豁免防高亮闪烁。
- **外壳**：视口跨越断点进入桌面布局时自动关闭移动端抽屉，释放滚动锁。
- **分页**：越界页码统一按夹紧值展示摘要/高亮/箭头禁用态。
- **Card**：ref 收敛为回调形式（原元素写回在 Solid 代理 props 下无效或抛错）。
- **Divider**：垂直分隔线仅在未传 `class` 时默认 `self-stretch`，显式高度类（如 `h-5`）不再被拉伸覆盖，修复 flex 行内贯穿整行的显示问题。

### Added
- **外壳滚动持久化**：`AppShell` 新增 `scrollStorageKey`，content 模式持久化 `<main>` scrollTop、window 模式持久化 scrollY 至 sessionStorage，重挂载时恢复；卸载时兜底落盘且不因布局未就绪而清空已存偏移。
- **Select/MultiSelect typeahead**：按 APG listbox 模式支持可打印字符前缀匹配——500ms 内累积多字符、重复单字符循环跳转、关闭态 Select 首字符直接打开并高亮；搜索框聚焦时不拦截输入，菜单关闭时重置缓冲。
- **设计 Token 层**：`theme.css` 新增字号（`text-3xs`/`text-2xs`）、圆角（`rounded-box/chip/control/card`）、浮层几何与语义 z-index 阶梯（`z-raised`…`z-tooltip`）、动效时长（`--duration-fast/slow/theme`、`--ease-theme`）令牌；新增 `src/lib/tokens.ts` TS 侧镜像（`zIndex`/`duration`/几何常量）供内联样式与定位数学使用，并以同步守卫测试防止 TS↔CSS 漂移；组件层硬编码 px/z-index/时长字面量全部替换为令牌。
- **Showcase 自动部署**：新增 GitHub Actions 工件方案 Pages 工作流（configure/upload/deploy-pages），推送 `main` 即自动构建并发布组件展示站；展示站版本号经 Vite `define` 从 `package.json` 注入。

### Changed
- **Tabs pill 变体升级为玻璃滑块风格**：与 `Segmented` 一致的 `glass-segment` 滑动指示器，ResizeObserver/字体加载/窗口缩放实时追踪位置；保留 underline 变体与 `Home`/`End`/方向键导航。

## [0.2.0] - 2026-11-30

### Added
- **表单上下文联动与输入选型增强**：新增 `FormFieldContext`，支持 `FormField` 自动向子级 `Input`/`Textarea`/`NumberInput`/`Select`/`MultiSelect`/`TagInput`/`Slider`/`Switch`/`Checkbox` 关联 `id`、`aria-describedby` 与 `aria-invalid`；`Input`/`Textarea` 补全 `ref`、`onChange`、`autoComplete`、`spellCheck`、`maxLength`、`inputMode`、`enterKeyHint`、`pattern`、`autoFocus`、`resize`；`Select`/`MultiSelect` 新增单选项 `disabled` 与 `Home`/`End` 快捷键，`Select` 支持显式 `searchable` 与 `clearable`；`Segmented` 支持单项 `disabled` 与 `Home`/`End`；`Switch` 支持 `label`/`class`/`id`；`TagInput` 支持 `splitOnPaste`。
- **外壳、数据展示与导航能力扩展**：`AppShell` 新增 `backgroundLayer`、`renderNavLink`、`stickyTopBar`、`breakpoint`、受控 `collapsed` / `onCollapsedChange`、`collapseStorageKey` 与 `scrollMode?: 'window' | 'content'`；`Pagination` 新增 `compact` 紧凑模式；`Table` 新增 `stickyHeader`、`maxHeight`、`selectedKey`、`isRowSelected` 与自定义 `emptyState`；`Accordion` 支持受控 `openIds` / `onOpenChange` 与区域无障碍关联；`Descriptions` 支持 `span: 3`；`Modal`/`Drawer` 新增 `closeOnBackdrop` / `closeOnEscape`；`Dropdown`/`Popover` 新增 `disabled` 与 `Escape` 焦点恢复，`MenuPanel` 补充 `aria-activedescendant` 与活动项滚动；`Tabs` 支持 `Home`/`End`；`BackToTop` 在 `SaveBar` 显示期间自动上移避让；`CopyButton` 支持自定义 `title`。
- **可选字体 Peer 依赖声明**：`package.json` 通过 `peerDependenciesMeta` 将 `@fontsource-variable/*` 标记为可选 `peerDependencies`。

### Changed
- **指标卡提示升级**：`StatCard` 的 `hint` 提示从原生 `title` 属性升级为交互式 `InfoTip`，并阻止点击冒泡以避免误触可点击卡片。

### Fixed
- **主题氛围与首屏初始化**：移除 `.app-ambient` 多余的 `hue-rotate` 滤镜并提升 `.light` 模式氛围透明度至 `0.18`；修复 `theme-init.js` 与 `generateThemeInitScript` 在 `surfaceAlpha === 0` 时被跳过的问题，完善 `.custom-background` 下后代 `[data-scrolled='true'] .glass-sticky` 吸顶样式。
- **浮层、分段器、表单与表格稳定性**：重构 `Tooltip` 基于实测尺寸动态上下/左右翻转、视口夹紧、`Escape` 关闭、`aria-describedby` 与触控切换；分离 `Segmented` 外层滚动容器与内层滑块定位轨道，追踪文本/尺寸/WebFont 加载并透传 `MouseEvent`；引入共享 `overlayStack`（引用计数 `overflow` 锁、LIFO `Escape` 栈与防渗透屏障）统一管理 `Modal`/`Drawer`/`Popover`/`Dropdown`/`ContextMenu`/`Tooltip`/`ModalHost`/`CommandPalette`；修复 `Select` 搜索回车/关闭重置/虚拟加载与 `MultiSelect` 0↔N 切换失焦、嵌套交互元素及搜索 `Home`/`End` 冲突；修复 `TabTransition` 快照重复 ID/单选 `name`、`FileUpload` 同文件重选、`NumberInput` 回退清零与多处 IME `isComposing` 误触发、`Table` `keyField` 行复用与交互子元素点击冒泡、`CopyButton` 卸载清理及 `Input`/`Textarea` 空事件回调问题。

## [0.1.0] - 2026-11-28

### Added
- **Liquid Glass 设计底座与多主题支持**：统一导出基于 CSS 变量的毛玻璃材质、深/浅色 View Transitions 扩散动效、四套光谱主题色、`zh-CN`/`en-US` 文案上下文与严格 CSP 首屏防闪烁引导脚本（`theme-init.js`）。
- **基础与表单交互组件体系**：提供 `Button`/`IconButton`/`CopyButton`/`Kbd`、`Input`/`Textarea`/`NumberInput`/`FormField`/`FileUpload`/`TagInput`，以及带分组检索与键盘滚动的 `Select`/`MultiSelect`、滑动指示 `Segmented`、`Switch`、`Checkbox`、`RadioGroup` 与 `Slider`。
- **浮层、导航与数据展示组件**：补齐 `Modal`/`Drawer`/`Popover`/`Dropdown`/`ContextMenu`/`Tooltip`/`InfoTip`、FIFO 排队 `ModalHost` (`modal`)、悬停暂停 `Toaster` (`toast`)、`AppShell`、`CommandPalette`、`Tabs`/`TabTransition`/`Pagination`/`Breadcrumb`/`SaveBar`、`Table`/`Descriptions`/`CodeBlock`/`Accordion` 与 58 枚矢量图标。
