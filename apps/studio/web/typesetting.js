// Typeset only presentation nodes. Data, prompts, paths and editor values stay plain text.
const typography = (() => {
  const pattern = /(?<![A-Za-z0-9_])PM[ \u00a0\u202f]?(?:2[.．]5|₂[.．․]₅|10|₁₀)(?![0-9A-Za-z_])/gu
  const htmlTag = (name) => document.createElement(name)
  const svgTag = () => document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
  function decorate(node) {
    const text = node.data
    if (!text.includes('PM')) return
    const matches = [...text.matchAll(pattern)]
    if (
      !matches.length ||
      node.parentElement.closest(
        'pre,code,kbd,samp,script,style,textarea,option,sub,title,.pm-symbol,[contenteditable]',
      )
    )
      return
    const svg = node.parentElement.namespaceURI === 'http://www.w3.org/2000/svg'
    if (svg && !node.parentElement.matches('text')) return
    // A single wrapper also preserves spacing when the parent is a flex button.
    const group = svg ? svgTag() : htmlTag('span')
    let start = 0
    for (const m of matches) {
      const size = /[5₅]/.test(m[0]) ? '2.5' : '10'
      group.append(text.slice(start, m.index))
      const symbol = svg ? svgTag() : htmlTag('span')
      symbol.setAttribute('class', 'pm-symbol')
      const index = svg ? svgTag() : htmlTag('sub')
      if (svg) {
        index.setAttribute('font-size', '76%')
        index.setAttribute('baseline-shift', '-22%')
      }
      index.textContent = size
      symbol.append('PM', index)
      group.append(symbol)
      start = m.index + m[0].length
    }
    group.append(text.slice(start))
    node.replaceWith(group)
  }
  function apply(...roots) {
    for (const root of roots) {
      if (!root) continue
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      const found = []
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.data.includes('PM')) found.push(n)
      found.forEach(decorate)
    }
  }
  function study() {
    const box = document.getElementById('text'),
      preview = document.getElementById('typesetTopic')
    if (!box || !preview) return
    // Native editing keeps the caret, input methods and copy/paste intact.
    function sync() {
      preview.textContent = box.value
      apply(preview)
      box.parentElement.classList.toggle('withFormula', !!preview.querySelector('sub'))
      preview.scrollTop = box.scrollTop
    }
    box.addEventListener('blur', sync)
    box.addEventListener('scroll', () => {
      preview.scrollTop = box.scrollTop
    })
    box.addEventListener('input', () => {
      if (document.activeElement !== box) sync()
    })
    sync()
  }
  return { apply, study }
})()
