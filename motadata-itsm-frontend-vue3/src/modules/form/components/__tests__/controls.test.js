import { vi, describe, it, expect, beforeEach } from 'vitest'

// Hoisted mocks
const { mockData, mockMethods } = vi.hoisted(() => ({
  mockData: {
    loading: false,
    currentModule: 'request',
    availableControls: {
      elements: [
        { guid: 'g1', type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' },
        {
          guid: 'g2',
          type: 'textarea',
          name: 'text_area',
          icon: 'text-area',
          group: 'text_fields',
        },
        {
          guid: 'g3',
          type: 'dropdown',
          name: 'dropdown',
          icon: 'chevron-down',
          group: 'selection_fields',
        },
        { guid: 'g4', type: 'section', name: 'section', icon: 'section', group: 'special_fields' },
        {
          guid: 'g5',
          type: 'upload',
          name: 'attachment',
          icon: 'paperclip',
          group: 'special_fields',
        },
      ],
      system: [],
    },
    alreadyUsedSystemControls: [],
  },
  mockMethods: {
    convertControlToForm: vi.fn((ctrl) => ({ ...ctrl, converted: true })),
  },
}))

vi.mock('../../state', () => ({
  data: mockData,
  methods: mockMethods,
}))

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: {
    name: 'VueDraggable',
    props: ['modelValue', 'group', 'sort', 'animation', 'clone', 'disabled'],
    template: `<div class="stub-draggable"><slot /></div>`,
  },
}))

vi.mock('../control.vue', () => ({
  default: { name: 'Control', template: '<div class="stub-control" />' },
}))

vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import FormControls from '../controls.vue'

describe('FormControls (controls.vue)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    // Restore state
    mockData.availableControls.elements = [
      { guid: 'g1', type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' },
      { guid: 'g2', type: 'textarea', name: 'text_area', icon: 'text-area', group: 'text_fields' },
      {
        guid: 'g3',
        type: 'dropdown',
        name: 'dropdown',
        icon: 'chevron-down',
        group: 'selection_fields',
      },
      { guid: 'g4', type: 'section', name: 'section', icon: 'section', group: 'special_fields' },
      {
        guid: 'g5',
        type: 'upload',
        name: 'attachment',
        icon: 'paperclip',
        group: 'special_fields',
      },
    ]
    mockData.availableControls.system = []
    mockData.alreadyUsedSystemControls = []
    mockData.currentModule = 'request'
  })

  it('mounts without errors', () => {
    const wrapper = shallowMount(FormControls)
    expect(wrapper.exists()).toBe(true)
  })

  it('groupedElements computed groups elements by group key', () => {
    const wrapper = shallowMount(FormControls, {
      props: { excluded: [] },
    })
    const grouped = wrapper.vm.$.setupState.groupedElements
    expect(grouped).toHaveProperty('text_fields')
    expect(grouped).toHaveProperty('selection_fields')
    expect(grouped).toHaveProperty('special_fields')
  })

  it('groupedElements has expected items in text_fields group', () => {
    const wrapper = shallowMount(FormControls, {
      props: { excluded: [] },
    })
    const grouped = wrapper.vm.$.setupState.groupedElements
    // At least text and textarea in text_fields
    const textFieldTypes = grouped.text_fields.map((e) => e.type)
    expect(textFieldTypes).toContain('text')
    expect(textFieldTypes).toContain('textarea')
  })

  it('groupedElements excludes types in excluded prop', () => {
    const wrapper = shallowMount(FormControls, {
      props: { excluded: ['section', 'upload'] },
    })
    const grouped = wrapper.vm.$.setupState.groupedElements
    const allTypes = Object.values(grouped)
      .flat()
      .map((e) => e.type)
    expect(allTypes).not.toContain('section')
    expect(allTypes).not.toContain('upload')
  })

  it('groupedElements excludes single type', () => {
    const wrapper = shallowMount(FormControls, {
      props: { excluded: ['dropdown'] },
    })
    const grouped = wrapper.vm.$.setupState.groupedElements
    const allTypes = Object.values(grouped)
      .flat()
      .map((e) => e.type)
    expect(allTypes).not.toContain('dropdown')
  })

  it('system computed filters out alreadyUsedSystemControls', () => {
    // Mutate in place so reactive state picks it up
    mockData.availableControls.system.push(
      { type: 'priority', name: 'priority', icon: 'priority' },
      { type: 'status', name: 'status', icon: 'status' }
    )
    mockData.alreadyUsedSystemControls.push('priority')
    const wrapper = shallowMount(FormControls)
    const system = wrapper.vm.$.setupState.system
    expect(system.map((s) => s.type)).not.toContain('priority')
    expect(system.map((s) => s.type)).toContain('status')
  })

  it('renders Draggable components for each group', () => {
    const wrapper = shallowMount(FormControls, {
      props: { excluded: [] },
    })
    // At least one group wrapper should be present
    const groupDivs = wrapper.findAll('[class*="mb-3"]')
    expect(groupDivs.length).toBeGreaterThan(0)
  })

  it('accepts controlsTitle prop', () => {
    const wrapper = shallowMount(FormControls, {
      props: { controlsTitle: 'My Fields' },
    })
    expect(wrapper.text()).toContain('My Fields')
  })

  it('uses "custom_fields" translation key when no controlsTitle', () => {
    const wrapper = shallowMount(FormControls)
    // t('custom_fields') returns 'custom_fields' in test
    expect(wrapper.text()).toContain('custom_fields')
  })

  // Regression: under vuedraggable this was bound via a dead `:options` prop, so the
  // palette stayed draggable in read-only form builders.
  it('forwards disabled attr to every VueDraggable', () => {
    const wrapper = shallowMount(FormControls, { attrs: { disabled: true } })
    const draggables = wrapper.findAllComponents({ name: 'VueDraggable' })
    expect(draggables.length).toBeGreaterThan(0)
    draggables.forEach((d) => expect(d.props('disabled')).toBe(true))
  })

  it('leaves VueDraggable enabled when no disabled attr is passed', () => {
    const wrapper = shallowMount(FormControls)
    wrapper
      .findAllComponents({ name: 'VueDraggable' })
      .forEach((d) => expect(d.props('disabled')).toBeFalsy())
  })

  // clone must read defaultFieldAttributes at drag time — useDraggable captures the
  // function once at setup, so an inline arrow would freeze the first render's props.
  it('clone converts the control with the current defaultFieldAttributes', async () => {
    const wrapper = shallowMount(FormControls, {
      props: { defaultFieldAttributes: { a: 1 } },
    })
    const clone = wrapper.findComponent({ name: 'VueDraggable' }).props('clone')
    await wrapper.setProps({ defaultFieldAttributes: { a: 2 } })
    clone({ type: 'text' })
    expect(mockMethods.convertControlToForm).toHaveBeenLastCalledWith({ type: 'text' }, { a: 2 })
  })

  it('excluded prop defaults to empty array', () => {
    const wrapper = shallowMount(FormControls)
    const grouped = wrapper.vm.$.setupState.groupedElements
    // All 5 elements should be present (no exclusions)
    const allTypes = Object.values(grouped)
      .flat()
      .map((e) => e.type)
    expect(allTypes).toContain('text')
    expect(allTypes).toContain('section')
  })
})
