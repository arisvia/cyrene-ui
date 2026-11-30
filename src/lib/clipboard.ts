/**
 * Copy text to the clipboard using navigator.clipboard with execCommand fallback
 * for non-HTTPS LAN/WebView contexts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall back to execCommand below.
    }
  }

  if (typeof document === 'undefined') return false

  try {
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    let success = false
    try {
      success = document.execCommand('copy')
    } finally {
      textarea.remove()
      // Keep keyboard focus where the user was instead of dropping it to <body>.
      if (prevFocus?.isConnected) prevFocus.focus()
    }
    return success
  } catch {
    return false
  }
}
