import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../brain-properties/forms/bot-properties-form.vue', () => ({
  default: {
    name: 'BotPropertiesForm',
    template: '<div class="stub-BotPropertiesForm"><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    template: '<div><slot /></div>',
    props: ['value', 'tag', 'filter'],
    emits: ['update'],
  },
}))
vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    template: '<div><slot /></div>',
    props: ['useMargin', 'useSeperator', 'useBg'],
  },
}))
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))

import BotMultiFlow from '../../brain-properties/bot-multi-flow.vue'

const brains = [
  { id: 1, name: 'Brain A' },
  { id: 2, name: 'Brain B' },
]

const mountComponent = (props = {}) =>
  shallowMount(BotMultiFlow, {
    props: {
      modelValue: {
        children: [{ id: 1 }, { id: 2 }],
        chatBrainInfos: [{ chatBrainId: 1 }, { chatBrainId: 2 }, { chatBrainId: 3 }],
      },
      ...props,
    },
    global: {
      provide: {
        canvasContext: {
          availableBrains: brains,
          currentActiveBrain: { id: 99 },
        },
      },
    },
  })

describe('BotMultiFlowBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('emits submit when handleSubmit is called', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('sortedChildren filters by childrenIds', () => {
    const wrapper = mountComponent()
    const sorted = wrapper.vm.$.setupState.sortedChildren
    expect(sorted).toHaveLength(2)
    expect(sorted.every((i) => [1, 2].includes(i.chatBrainId))).toBe(true)
  })

  it('getBrainName returns brain name by id', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.getBrainName(1)).toBe('Brain A')
    expect(wrapper.vm.$.setupState.getBrainName(99)).toBeUndefined()
  })

  it('handleOrderChange emits update:modelValue with new order', () => {
    const wrapper = mountComponent()
    const newOrder = [{ chatBrainId: 2 }, { chatBrainId: 1 }]
    wrapper.vm.$.setupState.handleOrderChange({ items: newOrder })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].chatBrainInfos).toEqual(newOrder)
  })
})
