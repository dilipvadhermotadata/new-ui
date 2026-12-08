import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@components/hoverable-action.vue', () => ({
  default: {
    template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
    name: 'HoverableAction',
  },
}))
vi.mock('@components/inline-edit/inline-edit.vue', () => ({
  default: {
    template: '<div><slot name="item-renderer" :edit="() => {}" /></div>',
    name: 'InlineEdit',
    props: ['modelValue', 'field', 'rules', 'itemStyle'],
    emits: ['update:modelValue', 'currentEditing'],
  },
}))
vi.mock('@components/color-picker.vue', () => ({
  default: { template: '<div />', name: 'ColorPicker' },
}))

import SingleItem from '../single-item.vue'

const defaultItem = { id: 1, name: 'Test', canEdit: true, canDelete: true, default: false }

function mount(props = {}) {
  return shallowMount(SingleItem, { props: { item: defaultItem, ...props } })
}

describe('SingleItem component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits update when inline edit changes model value', async () => {
    const wrapper = mount()
    const inlineEdit = wrapper.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'New Name')
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toMatchObject({ name: 'New Name' })
  })

  it('does not render color picker when useColor is false', () => {
    const wrapper = mount({ useColor: false })
    expect(wrapper.findComponent({ name: 'ColorPicker' }).exists()).toBe(false)
  })

  it('passes correct field prop to InlineEdit based on type', () => {
    const wrapper = mount({ type: 'priority' })
    expect(wrapper.findComponent({ name: 'InlineEdit' }).props('field')).toBe('priority')
  })

  it('hides default action switch when hideDefaultAction is true', () => {
    const wrapper = mount({ hideDefaultAction: true })
    expect(wrapper.find('#default-switch').exists()).toBe(false)
  })

  it('type prop defaults to "item"', () => {
    const wrapper = mount()
    expect(wrapper.props('type')).toBe('item')
  })

  it('disabled prop defaults to false', () => {
    const wrapper = mount()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('useColor prop defaults to false', () => {
    const wrapper = mount()
    expect(wrapper.props('useColor')).toBe(false)
  })

  it('useDescription prop defaults to false', () => {
    const wrapper = mount()
    expect(wrapper.props('useDescription')).toBe(false)
  })

  it('isHoverableAction prop defaults to true', () => {
    const wrapper = mount()
    expect(wrapper.props('isHoverableAction')).toBe(true)
  })

  it('respects useColor prop true', () => {
    const wrapper = mount({ useColor: true })
    expect(wrapper.props('useColor')).toBe(true)
  })

  it('emits update with merged item data when name changes', async () => {
    const wrapper = mount({ item: { id: 5, name: 'Old', color: 'red' } })
    const inlineEdit = wrapper.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'New Name')
    const emit = wrapper.emitted('update')[0][0]
    expect(emit.id).toBe(5)
    expect(emit.name).toBe('New Name')
    expect(emit.color).toBe('red')
  })

  it('emits update with item containing canEdit', async () => {
    const wrapper = mount({ item: { id: 1, name: 'Test', canEdit: false } })
    const inlineEdit = wrapper.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'Updated')
    expect(wrapper.emitted('update')[0][0].canEdit).toBe(false)
  })

  it('accepts rules prop', () => {
    const rules = { required: true }
    const wrapper = mount({ rules })
    expect(wrapper.props('rules')).toEqual(rules)
  })

  it('accepts custom type', () => {
    const wrapper = mount({ type: 'severity' })
    expect(wrapper.props('type')).toBe('severity')
  })

  describe('events forwarding', () => {
    it('forwards current-editing event from InlineEdit', async () => {
      const wrapper = mount()
      const ie = wrapper.findComponent({ name: 'InlineEdit' })
      await ie.vm.$emit('current-editing', true)
      expect(wrapper.emitted('current-editing')).toBeTruthy()
      expect(wrapper.emitted('current-editing')[0]).toEqual([true])
    })

    it('renders ColorPicker when useColor=true', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: {
          name: 'ColorPicker',
          template: '<div class="cp" />',
          props: ['modelValue'],
          emits: ['update:modelValue'],
        },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: { template: '<button class="del" />' },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, color: '#0f0' }, useColor: true },
        global: { stubs },
      })
      expect(wrapper.find('.cp').exists()).toBe(true)
    })

    it('ColorPicker change emits update with merged color', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: {
          name: 'ColorPicker',
          template: '<div class="cp" />',
          props: ['modelValue'],
          emits: ['update:modelValue'],
        },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: { template: '<button class="del" />' },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, color: '#0f0' }, useColor: true },
        global: { stubs },
      })
      const cp = wrapper.findComponent({ name: 'ColorPicker' })
      await cp.vm.$emit('update:modelValue', '#f00')
      expect(wrapper.emitted('update')).toBeTruthy()
      expect(wrapper.emitted('update').pop()[0]).toMatchObject({ id: 1, color: '#f00' })
    })

    it('switch change emits update with merged default flag', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: {
          name: 'MSwitch',
          template: '<input type="checkbox" />',
          props: ['checked'],
          emits: ['change'],
        },
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          template: '<button class="del" />',
          emits: ['confirm', 'trigger', 'cancel'],
        },
      }
      const wrapper = m(SingleItem, { props: { item: defaultItem }, global: { stubs } })
      const sw = wrapper.findComponent({ name: 'MSwitch' })
      await sw.vm.$emit('change', true)
      const emits = wrapper.emitted('update')
      expect(emits).toBeTruthy()
      expect(emits.pop()[0]).toMatchObject({ default: true })
    })

    it('renders the delete action in the same icon-button box as edit (consistent UI)', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i :data-name="name" />', props: ['name'] },
        MSwitch: { template: '<input type="checkbox" />' },
        // Render the default slot so the overridden delete trigger is exercised.
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          template: '<div class="del"><slot /></div>',
          emits: ['confirm', 'trigger', 'cancel'],
        },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, canEdit: true, canDelete: true, default: false } },
        global: { stubs },
      })
      // Edit and delete now share the same icon-button box class.
      expect(wrapper.findAll('button.small-icon-button').length).toBe(2)
      // The delete box keeps the delete-red trash glyph.
      const trash = wrapper.find('.del i[data-name="trash-alt"]')
      expect(trash.exists()).toBe(true)
      expect(trash.classes()).toContain('text-secondary-red')
    })

    it('delete confirm emits remove with item', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          template: '<button class="del" />',
          emits: ['confirm', 'trigger', 'cancel'],
        },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, canDelete: true, default: false } },
        global: { stubs },
      })
      const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
      await del.vm.$emit('confirm')
      expect(wrapper.emitted('remove')).toBeTruthy()
      expect(wrapper.emitted('remove')[0][0]).toMatchObject({ id: 1 })
    })

    it('does NOT render delete btn when item.canDelete=false', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: { template: '<button class="del" />' },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, canDelete: false } },
        global: { stubs },
      })
      expect(wrapper.find('button.del').exists()).toBe(false)
    })

    it('does NOT render delete btn when item.default=true', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: {
          template: '<div><slot :stick-action="() => {}" :unstick-action="() => {}" /></div>',
        },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: { template: '<button class="del" />' },
      }
      const wrapper = m(SingleItem, {
        props: { item: { ...defaultItem, canDelete: true, default: true } },
        global: { stubs },
      })
      expect(wrapper.find('button.del').exists()).toBe(false)
    })

    it('does NOT render HoverableAction edit-action when disabled=true', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const stubs = {
        HoverableAction: { name: 'HoverableAction', template: '<div class="hov" />' },
        InlineEdit: { template: '<div><slot name="item-renderer" :edit="() => {}" /></div>' },
        ColorPicker: { template: '<div />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        FlotoDeleteBtn: { template: '<button class="del" />' },
      }
      const wrapper = m(SingleItem, {
        props: { item: defaultItem, disabled: true },
        global: { stubs },
      })
      expect(wrapper.findComponent({ name: 'HoverableAction' }).exists()).toBe(false)
    })
  })
})
