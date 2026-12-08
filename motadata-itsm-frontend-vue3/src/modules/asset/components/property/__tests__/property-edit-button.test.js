import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __tc: (k) => `slug-${k}` }),
}))

import PropertyEditButton from '../property-edit-button.vue'

const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    inheritAttrs: false,
    emits: ['click'],
    template: '<button v-bind="$attrs" @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: { props: ['name'], template: '<i :id="$attrs.id" :data-icon="name" />' },
}

const mountButton = (item = { id: 7, type: 'Text' }) =>
  mount(PropertyEditButton, { props: { item }, global: { stubs } })

describe('PropertyEditButton', () => {
  it('labels the button for assistive tech', () => {
    expect(mountButton().find('button').attributes('aria-label')).toBe('edit')
  })

  it('derives a per-property icon id from the type and id', () => {
    expect(mountButton({ id: 42, type: 'Text' }).find('i').attributes('id')).toBe(
      'edit-slug-Text-property-42'
    )
  })

  it('emits click when pressed', async () => {
    const w = mountButton()
    await w.find('button').trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })

  it('shows the edit tooltip text', () => {
    expect(mountButton().text()).toContain('edit')
  })
})
