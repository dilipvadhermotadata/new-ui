/**
 * Test type: Component
 * Covers: components/view-mode-toggle.vue — default/custom modes, click emit,
 * and the localStorage-remembered mode.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ViewModeToggle from '../view-mode-toggle.vue'

const stubs = {
  MRadioGroup: {
    name: 'MRadioGroup',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-radio-group"><slot /></div>',
  },
  MRadio: {
    name: 'MRadio',
    props: ['value'],
    template: '<label class="stub-radio" :data-value="value"><slot /></label>',
  },
  MTooltip: {
    name: 'MTooltip',
    template:
      '<div class="stub-tooltip"><span class="trigger"><slot name="trigger" /></span><span class="tooltip-text"><slot /></span></div>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
}

beforeEach(() => {
  localStorage.clear()
})

describe('ViewModeToggle', () => {
  it('renders the default card/list options', () => {
    const w = mount(ViewModeToggle, { global: { stubs } })
    const radios = w.findAll('.stub-radio')
    expect(radios).toHaveLength(2)
    expect(radios[0].attributes('data-value')).toBe('card')
    expect(radios[1].attributes('data-value')).toBe('list')
  })

  it('renders custom options instead of the defaults', () => {
    const options = [
      { value: 'grid', icon: 'grid', label: 'Grid' },
      { value: 'tree', icon: 'network', label: 'Tree' },
      { value: 'map', icon: 'map', label: 'Map' },
    ]
    const w = mount(ViewModeToggle, { props: { options }, global: { stubs } })
    expect(w.findAll('.stub-radio')).toHaveLength(3)
    expect(w.findAll('i').map((i) => i.attributes('data-name'))).toEqual(['grid', 'network', 'map'])
  })

  it('passes modelValue through to MRadioGroup', () => {
    const w = mount(ViewModeToggle, { props: { modelValue: 'list' }, global: { stubs } })
    expect(w.findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe('list')
  })

  it('emits update:modelValue when the radio group selection changes', async () => {
    const w = mount(ViewModeToggle, { global: { stubs } })
    await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'card')
    expect(w.emitted('update:modelValue')[0]).toEqual(['card'])
  })

  it('persists the selection to localStorage when storageKey is set', async () => {
    const w = mount(ViewModeToggle, { props: { storageKey: 'my-list' }, global: { stubs } })
    await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'card')
    expect(localStorage.getItem('my-list')).toBe('card')
  })

  it('does not touch localStorage when no storageKey is given', async () => {
    const w = mount(ViewModeToggle, { global: { stubs } })
    await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'card')
    expect(localStorage.length).toBe(0)
  })

  it('emits the saved mode on mount when it differs from modelValue', () => {
    localStorage.setItem('my-list', 'card')
    const w = mount(ViewModeToggle, {
      props: { storageKey: 'my-list', modelValue: 'list' },
      global: { stubs },
    })
    expect(w.emitted('update:modelValue')[0]).toEqual(['card'])
  })

  it('does not emit on mount when the saved mode matches modelValue', () => {
    localStorage.setItem('my-list', 'list')
    const w = mount(ViewModeToggle, {
      props: { storageKey: 'my-list', modelValue: 'list' },
      global: { stubs },
    })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('renders icon-only segments wrapped in tooltips by default', () => {
    const w = mount(ViewModeToggle, { global: { stubs } })
    expect(w.findAll('.stub-tooltip')).toHaveLength(2)
    expect(w.findAll('.stub-radio span')).toHaveLength(0)
  })

  it('applies the bordered list-toggle class only to the icon-only variant', () => {
    const iconOnly = mount(ViewModeToggle, { global: { stubs } })
    expect(iconOnly.findComponent({ name: 'MRadioGroup' }).classes()).toContain('view-mode-toggle')
    const labelled = mount(ViewModeToggle, { props: { showLabels: true }, global: { stubs } })
    expect(labelled.findComponent({ name: 'MRadioGroup' }).classes()).not.toContain(
      'view-mode-toggle'
    )
  })

  it('renders label-only segments when the options carry no icon', () => {
    const options = [
      { value: 'quantity', label: 'Quantity Details' },
      { value: 'allocation', label: 'Allocation' },
    ]
    const w = mount(ViewModeToggle, { props: { options, showLabels: true }, global: { stubs } })
    expect(w.findAll('i')).toHaveLength(0)
    expect(w.findAll('.stub-radio').map((r) => r.text())).toEqual([
      'Quantity Details',
      'Allocation',
    ])
  })

  it('renders icon + label segments without tooltips when showLabels is set', () => {
    const options = [
      { value: 'map', icon: 'network', label: 'Dependency Map' },
      { value: 'details', icon: 'layout-grid', label: 'CI Details' },
    ]
    const w = mount(ViewModeToggle, { props: { options, showLabels: true }, global: { stubs } })
    expect(w.findAll('.stub-tooltip')).toHaveLength(0)
    const radios = w.findAll('.stub-radio')
    expect(radios).toHaveLength(2)
    expect(radios.map((r) => r.text())).toEqual(['Dependency Map', 'CI Details'])
    expect(w.findAll('i').map((i) => i.attributes('data-name'))).toEqual(['network', 'layout-grid'])
  })

  it('does not emit on mount when there is no storageKey', () => {
    const w = mount(ViewModeToggle, { global: { stubs } })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})
