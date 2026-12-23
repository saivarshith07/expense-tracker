/** The mark at the start tells spreadsheets to read symbols such as ₹ correctly. */
const BYTE_ORDER_MARK = '\uFEFF'

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([BYTE_ORDER_MARK, text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
