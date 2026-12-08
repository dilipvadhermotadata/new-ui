import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import WidgetTypePicker from '../widget-type-picker.vue'

const stubs = {
  FlotoScrollView: { template: '<div><slot /></div>' },
  MCard: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
}

const mountPicker = (props = {}) => mount(WidgetTypePicker, { props, global: { stubs } })
const cards = (w) => w.findAll('.wt-card')

describe('WidgetTypePicker', () => {
  it('renders a card per catalogue type, the empty group only where a group can land', () => {
    expect(cards(mountPicker()).length).toBe(16)
    expect(cards(mountPicker({ allowGroup: true })).length).toBe(17)
  })

  it('emits the tab and visualization of a supported type', async () => {
    const w = mountPicker()
    await cards(w)[0].trigger('click')
    expect(w.emitted('select')[0][0]).toEqual({ tab: 'widget', visulizationType: 'line' })
  })

  it('ignores a type the widget form cannot build', async () => {
    const w = mountPicker()
    const disabled = w.findAll('.wt-card--disabled')
    expect(disabled.length).toBeGreaterThan(0)
    await disabled[0].trigger('click')
    expect(w.emitted('select')).toBeUndefined()
  })

  it('the drawer search narrows the catalogue', () => {
    expect(cards(mountPicker({ search: 'pie' })).length).toBe(1)
    expect(cards(mountPicker({ search: 'zzz' })).length).toBe(0)
  })

  it('selects on keyboard as well as click', async () => {
    const w = mountPicker()
    await cards(w)[0].trigger('keydown.enter')
    expect(w.emitted('select')).toHaveLength(1)
  })
})
