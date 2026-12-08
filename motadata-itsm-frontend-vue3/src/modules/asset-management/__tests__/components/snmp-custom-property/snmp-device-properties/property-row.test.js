import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import PropertyRow from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/property-row.vue'

describe('PropertyRow', () => {
  const item = { oidLablel: 'Label', oid: '1.2.3.4' }
  const update = vi.fn()
  const remove = vi.fn()

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PropertyRow, {
      props: { item, type: 'scalar_property', update, remove },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('editing starts true', () => {
    expect(wrapper.vm.editing).toBe(true)
  })

  it('formData initialized from item prop', () => {
    expect(wrapper.vm.formData.oidLablel).toBe('Label')
    expect(wrapper.vm.formData.oid).toBe('1.2.3.4')
  })

  it('handleSave calls update and sets editing false', () => {
    wrapper.vm.handleSave()
    expect(update).toHaveBeenCalledWith(wrapper.vm.formData)
    expect(wrapper.vm.editing).toBe(false)
  })

  it('handleEdit sets editing true', () => {
    wrapper.vm.editing = false
    wrapper.vm.handleEdit()
    expect(wrapper.vm.editing).toBe(true)
  })

  describe('rendered rows', () => {
    const submit = vi.fn()
    const stubs = {
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        setup(_, { slots }) {
          return () => h('form', [slots.default?.(), slots.submit?.({ submit })])
        },
      },
      MIcon: {
        name: 'MIcon',
        props: ['name'],
        emits: ['click'],
        setup(props, { emit }) {
          return () => h('i', { 'data-icon': props.name, onClick: () => emit('click') })
        },
      },
      MTooltip: {
        name: 'MTooltip',
        setup(_, { slots }) {
          return () => h('div', [slots.trigger?.(), slots.default?.()])
        },
      },
      FlotoDeleteBtn: {
        name: 'FlotoDeleteBtn',
        emits: ['confirm'],
        template: '<div />',
      },
    }
    const mountIt = (props = {}) =>
      mount(PropertyRow, {
        props: { item: { ...item }, type: 'scalar_property', update, remove, ...props },
        global: { stubs },
      })

    it('writes the inputs into the form data and saves through the form submit', async () => {
      const w = mountIt()
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'New label')
      items[1].vm.$emit('update:modelValue', '1.9')
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await w.vm.$nextTick()
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ oidLablel: 'New label', oid: '1.9' })
      )
      expect(w.vm.editing).toBe(false)
    })

    it('check icon submits the form', async () => {
      const w = mountIt()
      await w.find('[data-icon="check"]').trigger('click')
      expect(submit).toHaveBeenCalled()
    })

    it('cancel stops editing for an existing property', async () => {
      const w = mountIt()
      await w.find('[data-icon="times"]').trigger('click')
      expect(w.vm.editing).toBe(false)
      expect(remove).not.toHaveBeenCalled()
      expect(w.text()).toContain('Label')
      expect(w.text()).toContain('1.2.3.4')
    })

    it('cancel removes a property that was never completed', async () => {
      const w = mountIt({ item: { oidLablel: 'only label' } })
      await w.find('[data-icon="times"]').trigger('click')
      expect(remove).toHaveBeenCalled()
      expect(w.vm.editing).toBe(true)
    })

    it('shows placeholders for empty values and lets the pencil re-enter edit mode with item values', async () => {
      const w = mountIt({ item: {} })
      w.vm.editing = false
      await w.vm.$nextTick()
      expect(w.text()).toContain('---')
      await w.find('[data-icon="pencil"]').trigger('click')
      expect(w.vm.editing).toBe(true)
      expect(w.find('form').exists()).toBe(true)
    })

    it('delete confirmation removes the row', async () => {
      const w = mountIt()
      w.vm.editing = false
      await w.vm.$nextTick()
      w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(remove).toHaveBeenCalled()
    })
  })
})
