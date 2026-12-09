// "Force :hover" for Dev Edit, like Chrome DevTools' :hov toggle.
//
// A real :hover can't be switched on from script, so this mirrors it: while
// forcing, every stylesheet rule whose selector uses :hover is copied into
// one generated <style>, with ":hover" swapped for an attribute selector,
// and that attribute is set on the selected element and its ancestors (a
// real hover also applies to ancestors). The copies are rebuilt from the
// live rules each time, so editing a :hover rule updates what you see.
//
// The generated sheet is skipped by Dev Edit's own rule matching
// (isForceHoverSheet) so it never shows up as an editable rule.

const STYLE_ID = 'devedit-force-hover-style'
const ATTR = 'data-devedit-force-hover'

export function isForceHoverSheet(sheet) {
  return !!sheet && !!sheet.ownerNode && sheet.ownerNode.id === STYLE_ID
}

export function isHoverSelector(selectorText) {
  return typeof selectorText === 'string' && selectorText.includes(':hover')
}

function mirrorSelector(selectorText) {
  return selectorText
    .split(',')
    .map(s => s.trim())
    .filter(isHoverSelector)
    .map(s => s.replace(/:hover/g, `[${ATTR}]`))
    .join(', ')
}

function collect(ruleList, out) {
  for (const rule of Array.from(ruleList)) {
    if (rule.type === CSSRule.MEDIA_RULE) {
      const inner = []
      collect(rule.cssRules, inner)
      if (inner.length) out.push(`@media ${rule.media.mediaText} { ${inner.join('\n')} }`)
    } else if (rule.type === CSSRule.STYLE_RULE && isHoverSelector(rule.selectorText)) {
      const sel = mirrorSelector(rule.selectorText)
      if (sel) out.push(`${sel} { ${rule.style.cssText} }`)
    }
  }
}

function clearAttr() {
  document.querySelectorAll(`[${ATTR}]`).forEach(n => n.removeAttribute(ATTR))
}

// Pass the selected element to force :hover on it (and its ancestors), or
// null to switch it off and remove the generated sheet.
export function syncForceHover(el) {
  clearAttr()
  let style = document.getElementById(STYLE_ID)
  if (!el) {
    if (style) style.remove()
    return
  }
  const out = []
  for (const sheet of Array.from(document.styleSheets)) {
    if (isForceHoverSheet(sheet)) continue
    let rules
    try { rules = sheet.cssRules } catch { continue }
    if (rules) collect(rules, out)
  }
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
  }
  // Re-append every time so it stays last and wins ties in the cascade.
  document.head.appendChild(style)
  style.textContent = out.join('\n')
  for (let n = el; n && n !== document.documentElement; n = n.parentElement) n.setAttribute(ATTR, '')
}
