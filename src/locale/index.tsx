import { createContext, createSignal, useContext, type Component, type JSX } from 'solid-js'

export type UILocale = 'zh-CN' | 'en-US'

export interface UIMessages {
  close: string
  backToTop: string
  unsavedChanges: string
  discard: string
  saveChanges: string
  searchOptions: string
  showingOptions: (visible: number, total: number) => string
  noMatchingOptions: string
  loadFailed: string
  retry: string
  loading: string
  chooseFile: string
  dragOrClickFile: string
  supportedFormats: string
  change: string
  clear: string
  confirm: string
  confirmDelete: string
  cancel: string
  ok: string
  titleDanger: string
  titleWarning: string
  titleInfo: string
  closeOverlay: string
  copy: string
  copied: string
  prevPage: string
  nextPage: string
  noData: string
  addTagPlaceholder: string
  showPassword: string
  hidePassword: string
  decrease: string
  increase: string
  commandPlaceholder: string
  noCommands: string
  clearAll: string
  selectedCount: (n: number) => string
  openMenu: string
  collapseSidebar: string
  expandSidebar: string
  searchIcons: string
}

export const zhCNMessages: UIMessages = {
  close: '关闭',
  backToTop: '回到顶部',
  unsavedChanges: '有未保存的更改',
  discard: '放弃',
  saveChanges: '保存更改',
  searchOptions: '搜索选项...',
  showingOptions: (visible, total) => `已显示 ${visible} / ${total} 项，继续滚动或输入搜索`,
  noMatchingOptions: '没有匹配的选项',
  loadFailed: '加载失败',
  retry: '重试',
  loading: '加载中...',
  chooseFile: '选择文件',
  dragOrClickFile: '拖拽文件到此处，或点击选择文件',
  supportedFormats: '支持格式',
  change: '更换',
  clear: '清除',
  confirm: '确认',
  confirmDelete: '确认删除',
  cancel: '取消',
  ok: '确定',
  titleDanger: '危险操作确认',
  titleWarning: '警告提示',
  titleInfo: '确认操作',
  closeOverlay: '关闭弹窗',
  copy: '复制',
  copied: '已复制',
  prevPage: '上一页',
  nextPage: '下一页',
  noData: '暂无数据',
  addTagPlaceholder: '输入后按回车添加...',
  showPassword: '显示密码',
  hidePassword: '隐藏密码',
  decrease: '减少',
  increase: '增加',
  commandPlaceholder: '输入命令或搜索页面...',
  noCommands: '未找到匹配的命令',
  clearAll: '清空全部',
  selectedCount: n => `已选 ${n} 项`,
  openMenu: '打开菜单',
  collapseSidebar: '收起侧边栏',
  expandSidebar: '展开侧边栏',
  searchIcons: '搜索图标名称...',
}

export const enUSMessages: UIMessages = {
  close: 'Close',
  backToTop: 'Back to top',
  unsavedChanges: 'You have unsaved changes',
  discard: 'Discard',
  saveChanges: 'Save changes',
  searchOptions: 'Search options...',
  showingOptions: (visible, total) => `Showing ${visible} of ${total} — keep scrolling or filter`,
  noMatchingOptions: 'No matching options',
  loadFailed: 'Failed to load',
  retry: 'Retry',
  loading: 'Loading...',
  chooseFile: 'Choose file',
  dragOrClickFile: 'Drag a file here, or click to select',
  supportedFormats: 'Supported formats',
  change: 'Change',
  clear: 'Clear',
  confirm: 'Confirm',
  confirmDelete: 'Delete',
  cancel: 'Cancel',
  ok: 'OK',
  titleDanger: 'Confirm Destructive Action',
  titleWarning: 'Warning',
  titleInfo: 'Confirm Action',
  closeOverlay: 'Close dialog',
  copy: 'Copy',
  copied: 'Copied',
  prevPage: 'Previous',
  nextPage: 'Next',
  noData: 'No data',
  addTagPlaceholder: 'Type and press Enter to add...',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  decrease: 'Decrease',
  increase: 'Increase',
  commandPlaceholder: 'Type a command or search...',
  noCommands: 'No matching commands',
  clearAll: 'Clear all',
  selectedCount: n => `${n} selected`,
  openMenu: 'Open menu',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  searchIcons: 'Search icons...',
}

const LOCALE_BUNDLES: Record<UILocale, UIMessages> = {
  'zh-CN': zhCNMessages,
  'en-US': enUSMessages,
}

const [globalLocale, setGlobalLocale] = createSignal<UILocale>('zh-CN')

export function setUILocale(locale: UILocale): void {
  setGlobalLocale(locale)
}

export function getUILocale(): UILocale {
  return globalLocale()
}

export function getUIMessages(locale: UILocale = globalLocale(), overrides?: Partial<UIMessages>): UIMessages {
  const base = LOCALE_BUNDLES[locale] ?? zhCNMessages
  return overrides ? { ...base, ...overrides } : base
}

interface UIContextValue {
  locale: () => UILocale
  messages: () => UIMessages
}

const UIContext = createContext<UIContextValue>()

export interface UIProviderProps {
  locale?: UILocale
  messages?: Partial<UIMessages>
  children?: JSX.Element
}

export const UIProvider: Component<UIProviderProps> = props => {
  const locale = () => props.locale ?? globalLocale()
  const messages = () => getUIMessages(locale(), props.messages)
  return (
    <UIContext.Provider value={{ locale, messages }}>
      {props.children}
    </UIContext.Provider>
  )
}

export function useUILocale(): UIContextValue {
  const ctx = useContext(UIContext)
  if (ctx) return ctx
  return {
    locale: globalLocale,
    messages: () => getUIMessages(globalLocale()),
  }
}
