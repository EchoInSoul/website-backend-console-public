const formatter = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatSessionTimestamp(unixSeconds: number) {
  return formatter.format(new Date(unixSeconds * 1000))
}
