import { describe, it, expect } from 'vitest'
import { Building2, FileSignature, Funnel, MapPin, ReceiptText, Trash2, Unlink } from '@lucide/vue'
import lucideCustom, { icons as customSpecs } from '../lucide-custom'
import aiIcons, { icons as aiSpecs } from '../ai-icons'
import workflow, { icons as workflowSpecs } from '../workflow'
import lucide from '../lucide'

// index.js chains these four in this order; the names they share used to be
// resolved by FontAwesome registration order, so the chain has to reproduce it.
const registry = Object.assign({}, lucideCustom, aiIcons, workflow, lucide)

describe('lucide registration order', () => {
  it.each([
    ['play', lucide],
    ['clock', lucide],
    ['flag', lucide],
    ['merge', lucide],
    ['zoom-in', lucide],
    ['arrow-up', lucide],
    ['bell-slash', lucide],
  ])('lucide.js still wins %s', (name, source) => {
    expect(registry[name]).toBe(source[name])
  })

  it.each([
    ['stop', workflow],
    ['zoom-out', workflow],
  ])('workflow.js wins %s over lucide-custom', (name, source) => {
    expect(registry[name]).toBe(source[name])
  })

  it.each([
    ['lucide-trash-2', Trash2],
    ['lucide-filter', Funnel],
  ])('%s is the stock Lucide glyph, not a hand-copied outline', (name, component) => {
    expect(customSpecs[name]).toBeUndefined()
    expect(registry[name]).toBe(component)
  })

  it('keeps window-restore custom, since Lucide has no such glyph', () => {
    expect(registry['lucide-window-restore']).toBe(lucideCustom['lucide-window-restore'])
  })

  it.each([
    ['building', Building2],
    ['file-contract', FileSignature],
    ['file-invoice', ReceiptText],
    ['map-marker-alt', MapPin],
    ['unlink', Unlink],
  ])('aliases the legacy FA name %s to Lucide', (name, component) => {
    expect(registry[name]).toBe(component)
  })

  it('registers every spec without an unbuildable path', () => {
    const specs = { ...customSpecs, ...aiSpecs, ...workflowSpecs }
    for (const name of Object.keys(specs)) expect(registry[name]).toBeTypeOf('function')
  })
})
