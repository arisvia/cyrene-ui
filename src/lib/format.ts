export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = Math.max(0, Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k))))
  let value = parseFloat((bytes / Math.pow(k, i)).toFixed(2))
  // Rounding to 2 decimals can reach 1024 (e.g. 1023.999 KB); promote to the next unit.
  if (value >= k && i < sizes.length - 1) {
    i += 1
    value = parseFloat((bytes / Math.pow(k, i)).toFixed(2))
  }
  return `${value} ${sizes[i]}`
}
