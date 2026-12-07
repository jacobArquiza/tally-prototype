import { toPng } from 'html-to-image'

export async function savePhoneFrame(filename: string) {
  const node = document.getElementById('tally-phone')
  if (!node) throw new Error('Phone frame is not on screen')
  const backgroundColor = getComputedStyle(node).backgroundColor
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor,
    style: { transform: 'none', zoom: '1' },
  })
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  link.click()
}
