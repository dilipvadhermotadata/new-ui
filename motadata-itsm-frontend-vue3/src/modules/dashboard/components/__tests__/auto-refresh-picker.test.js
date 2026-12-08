import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import AutoRefreshPicker from '../auto-refresh-picker.vue'

const stubs = {
  MDropdown: {
    props: ['open'],
    template: '<div><slot name="trigger" /><slot name="menu" v-if="open" /></div>',
  },
  MIcon: { template: '<i />' },
  MMenu: { template: '<ul><slot /></ul>' },
  MMenuItem: { template: '<li><slot /></li>' },
}

const mountPicker = (modelValue = 0) =>
  mount(AutoRefreshPicker, { props: { modelValue }, global: { stubs } })

describe('AutoRefreshPicker', () => {
  it('shows the selected interval as a short label on the caret half', () => {
    expect(mountPicker(0).get('.split-btn__caret').text()).toBe('none')
    expect(mountPicker(15).get('.split-btn__caret').text()).toBe('15m')
  })

  it('opens the interval menu from the caret half only', async () => {
    const w = mountPicker()
    expect(w.findAll('li')).toHaveLength(0)

    await w.get('.split-btn__caret').trigger('click')
    expect(w.findAll('li').length).toBeGreaterThan(0)
    expect(w.emitted('refresh')).toBeUndefined()
  })

  it('refreshes from the main half and leaves the menu closed', async () => {
    const w = mountPicker()
    await w.get('.split-btn__main').trigger('click')
    await w.vm.$nextTick()

    expect(w.emitted('refresh')).toHaveLength(1)
    expect(w.findAll('li')).toHaveLength(0)
  })

  it('reports the picked interval and closes', async () => {
    const w = mountPicker()
    await w.get('.split-btn__caret').trigger('click')
    await w.findAll('li')[1].trigger('click')

    expect(w.emitted('change')[0][0]).toBe(w.emitted('update:modelValue')[0][0])
    expect(w.findAll('li')).toHaveLength(0)
  })
})
