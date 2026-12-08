import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

import ColorSelect from '@/components/_base-color-select.vue'

const DropdownStub = {
  name: 'MDropdown',
  props: ['open'],
  emits: ['update:open'],
  template: '<div><slot name="trigger" /><div v-if="open"><slot name="menu" /></div></div>',
}
const MenuItemStub = {
  name: 'MMenuItem',
  emits: ['click'],
  template: '<div class="menu-item" @click="$emit(\'click\')"><slot /></div>',
}
const ButtonStub = {
  name: 'MButton',
  emits: ['click'],
  template: '<button @click="$emit(\'click\')"><slot /></button>',
}
const PickerStub = {
  props: ['tinyColor'],
  emits: ['update:tinyColor'],
  template: '<div class="picker" />',
}

const mountSelect = (props = {}) =>
  mount(ColorSelect, {
    props,
    global: {
      stubs: {
        MDropdown: DropdownStub,
        MMenuItem: MenuItemStub,
        MButton: ButtonStub,
        ChromePicker: PickerStub,
      },
    },
  })

const openIt = async (w) => {
  w.findComponent(DropdownStub).vm.$emit('update:open', true)
  await w.vm.$nextTick()
}

describe('FlotoColorSelect', () => {
  beforeEach(() => {
    document.body.style.setProperty('--primary', '#ff0000')
    document.body.style.setProperty('--secondary-green', '#00ff00')
  })

  it('shows the translated default label when nothing is selected', () => {
    const w = mountSelect()
    expect(w.text()).toContain('default')
  })

  it('shows the raw value when it is not a preset', () => {
    const w = mountSelect({ modelValue: '#123456' })
    expect(w.text()).toContain('#123456')
  })

  it('builds presets on open and emits the picked preset value', async () => {
    const w = mountSelect({ modelValue: '' })
    await openIt(w)
    const items = w.findAll('.menu-item')
    expect(items).toHaveLength(7)
    await items[3].trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual(['#ff0000'])
    expect(w.emitted('change')[0]).toEqual(['#ff0000'])
    expect(w.findComponent(DropdownStub).props('open')).toBe(false)
  })

  it('does not emit when the picked value equals the current one', async () => {
    const w = mountSelect({ modelValue: '#ff0000' })
    await openIt(w)
    await w.findAll('.menu-item')[3].trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('marks the matching preset as selected (case-insensitive)', async () => {
    const w = mountSelect({ modelValue: '#00FF00' })
    await openIt(w)
    expect(w.findAll('.menu-item').filter((i) => i.find('.text-primary').exists())).toHaveLength(1)
  })

  it('applies the custom draft colour as hex', async () => {
    const w = mountSelect({ modelValue: '#ff0000' })
    await openIt(w)
    const { tinycolor } = await import('vue-color')
    w.findComponent(PickerStub).vm.$emit('update:tinyColor', tinycolor('#112233'))
    await w.vm.$nextTick()
    const apply = w.findAll('button').find((b) => b.text() === 'apply')
    await apply.trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual(['#112233'])
  })

  it('applies a translucent draft as rgba', async () => {
    const w = mountSelect({ modelValue: '#ff0000' })
    await openIt(w)
    const { tinycolor } = await import('vue-color')
    w.findComponent(PickerStub).vm.$emit('update:tinyColor', tinycolor('rgba(1, 2, 3, 0.5)'))
    await w.vm.$nextTick()
    await w
      .findAll('button')
      .find((b) => b.text() === 'apply')
      .trigger('click')
    expect(w.emitted('change')[0][0]).toBe('rgba(1, 2, 3, 0.5)')
  })

  it('cancel closes without emitting', async () => {
    const w = mountSelect({ modelValue: '#ff0000' })
    await openIt(w)
    await w
      .findAll('button')
      .find((b) => b.text() === 'cancel')
      .trigger('click')
    expect(w.findComponent(DropdownStub).props('open')).toBe(false)
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('default popup container is the trigger parent, falling back to body', () => {
    const w = mountSelect()
    const fn = w.findComponent(DropdownStub).attributes()
    expect(fn).toBeDefined()
    const getter = w.vm.$options.props.getPopupContainer.default
    const parent = document.createElement('div')
    const child = document.createElement('span')
    parent.appendChild(child)
    expect(getter(child)).toBe(parent)
    expect(getter(null)).toBe(document.body)
  })
})
