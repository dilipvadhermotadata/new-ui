// Controls the suggested design deliberately does not honour (a rule fixes the value).
// On CODE SUGGESTED these rows of the Controls table are disabled and say why, instead of looking broken.
// Key: docs id prefix (components-<name>). Value: { argName: reason }.
export const FIXED = {
}

const docsId = () => new URLSearchParams(location.search).get('id') || ''

function apply() {
  const on = document.documentElement.getAttribute('data-design') === 'suggested'
  const fixed = Object.entries(FIXED).find(([k]) => docsId().startsWith(k))?.[1] || {}
  document.querySelectorAll('.docblock-argstable tbody tr').forEach((tr) => {
    const name = tr.querySelector('td:first-child')?.textContent.trim().replace(/\*$/, '')
    const reason = on ? fixed[name] : null
    tr.classList.toggle('ds-fixed-control', !!reason)
    let note = tr.querySelector('.ds-fixed-note')
    if (reason && !note) {
      note = document.createElement('div'); note.className = 'ds-fixed-note'; note.textContent = reason
      tr.querySelector('td:nth-child(2)')?.appendChild(note)
    } else if (!reason && note) note.remove()
  })
}

let raf = 0
export function watchFixedControls() {
  const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(apply) }
  new MutationObserver((ms) => { if (ms.some((m) => !(m.target.closest?.('.ds-fixed-note')))) run() })
    .observe(document.body, { childList: true, subtree: true })
  new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] })
  run()
}
