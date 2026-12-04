import { sanitizeSvgMarkup } from '../../../Components/iconSwap'

// Turns library markup into what an 'icon' element stores and renders:
// scripts stripped, fixed width/height removed (the element's own box sets
// the size), and any literal colour changed to currentColor so the Fill
// control can recolour it. Icons/*.svg ship as #000000, Iconify as
// currentColor already.
export function prepareIconSvg(svgString) {
  const safe = sanitizeSvgMarkup(svgString)
  const doc = new DOMParser().parseFromString(safe, 'image/svg+xml')
  const root = doc.documentElement
  if (!root || root.nodeName.toLowerCase() !== 'svg') return null
  root.removeAttribute('width')
  root.removeAttribute('height')
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const keep = new Set(['none', 'currentcolor', 'inherit', 'transparent'])
  const recolor = (el) => {
    ;['fill', 'stroke'].forEach((attr) => {
      const v = el.getAttribute(attr)
      if (v && !keep.has(v.trim().toLowerCase()) && !v.trim().startsWith('url(')) el.setAttribute(attr, 'currentColor')
    })
    if (el.style) {
      ;['fill', 'stroke'].forEach((prop) => {
        const v = el.style.getPropertyValue(prop)
        if (v && !keep.has(v.trim().toLowerCase()) && !v.trim().startsWith('url(')) el.style.setProperty(prop, 'currentColor')
      })
    }
    ;[...el.children].forEach(recolor)
  }
  recolor(root)
  return root.outerHTML
}
