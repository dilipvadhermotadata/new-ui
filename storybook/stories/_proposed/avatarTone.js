// Avatar colour from the name (FNV-1a hash): the same person is the same colour on every screen.
// slate is kept for "+N", things (icon) and no name.
export const PERSON_TONES = ['blue', 'green', 'amber', 'rose', 'purple']
export function toneOf(name = '') {
  const n = name.trim().toLowerCase()
  if (!n) return 'slate'
  let h = 2166136261
  for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return PERSON_TONES[h % PERSON_TONES.length]
}
/** In a stack, two neighbours never share a colour: a clash moves to the next tone. */
export function stackTones(people) {
  const out = []
  people.forEach((p, i) => {
    let t = p.tone || toneOf(p.name)
    if (i && t === out[i - 1]) t = PERSON_TONES[(PERSON_TONES.indexOf(t) + 1) % PERSON_TONES.length]
    out.push(t)
  })
  return out
}
