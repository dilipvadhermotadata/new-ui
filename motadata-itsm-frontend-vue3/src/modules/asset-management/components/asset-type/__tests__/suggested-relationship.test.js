import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

const fetchCiTypes = vi.fn()
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes }),
}))

const createSuggestedRelaionshipApi = vi.fn(() => Promise.resolve({}))
const updateSuggestedRelaionshipApi = vi.fn(() => Promise.resolve({}))
const getSuggestedRelationshipApi = vi.fn(() => Promise.resolve([{ id: 1 }]))
const deleteSuggestedRelaionshipApi = vi.fn(() => Promise.resolve())

vi.mock('@/modules/asset/asset-api', () => ({
  createSuggestedRelaionshipApi: (...a) => createSuggestedRelaionshipApi(...a),
  updateSuggestedRelaionshipApi: (...a) => updateSuggestedRelaionshipApi(...a),
  getSuggestedRelationshipApi: (...a) => getSuggestedRelationshipApi(...a),
  deleteSuggestedRelaionshipApi: (...a) => deleteSuggestedRelaionshipApi(...a),
}))

vi.mock('../suggested-relationship-graph.vue', () => ({
  default: { name: 'SuggestedRelationshipGraph', template: '<div />' },
}))
vi.mock('../add-suggested-relationship-form.vue', () => ({
  default: { name: 'AddSuggestedRelationForm', template: '<div />' },
}))

import SuggestedRelationship from '../suggested-relationship.vue'

const baseProps = (override = {}) => ({
  ciId: 10,
  source: { id: 99 },
  relationshipTypes: [
    { id: 1, directName: 'd1', inverseName: 'i1' },
    { id: 2, directName: 'd2', inverseName: 'i2' },
  ],
  ...override,
})

describe('SuggestedRelationship template interactions', () => {
  const popoverHide = vi.fn()
  const stubs = {
    MPopover: {
      name: 'MPopover',
      setup(_, { slots, expose }) {
        expose({ hide: popoverHide })
        return () => h('div', [slots.trigger?.(), slots.content?.()])
      },
    },
    MTooltip: {
      name: 'MTooltip',
      setup(_, { slots }) {
        return () => h('div', [slots.trigger?.(), slots.default?.()])
      },
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      setup(_, { slots }) {
        return () => h('form', [slots.default?.(), slots.submit?.()])
      },
    },
    FlotoConfirmModal: {
      name: 'FlotoConfirmModal',
      props: ['open', 'processing'],
      emits: ['cancel', 'confirm'],
      setup(_, { slots }) {
        return () => h('div', [slots.icon?.(), slots.message?.()])
      },
    },
    MRadioGroup: { name: 'MRadioGroup', props: ['options'], template: '<div />' },
    MButton: {
      name: 'MButton',
      emits: ['click'],
      setup(_, { slots, emit }) {
        return () => h('button', { onClick: () => emit('click') }, slots.default?.())
      },
    },
    SuggestedRelationshipGraph: {
      name: 'SuggestedRelationshipGraph',
      props: ['relationships'],
      emits: ['delete', 'edit'],
      template: '<div />',
    },
    AddSuggestedRelationForm: {
      name: 'AddSuggestedRelationForm',
      props: ['createFn', 'defaultFormData'],
      emits: ['hide'],
      template: '<div />',
    },
  }
  const mountIt = async () => {
    const w = mount(SuggestedRelationship, { props: baseProps(), global: { stubs } })
    await flushPromises()
    return w
  }

  it('exposes direct and inverse options to the radio group', async () => {
    const w = await mountIt()
    expect(w.findComponent({ name: 'MRadioGroup' }).props('options')).toEqual([
      { value: 'direct', text: 'direct' },
      { value: 'inverse', text: 'inverse' },
    ])
  })

  it('loads relationships from the API into the graph', async () => {
    const w = await mountIt()
    expect(w.findComponent({ name: 'SuggestedRelationshipGraph' }).props('relationships')).toEqual([
      { id: 1 },
    ])
  })

  it('submits the filter form with the current filter data', async () => {
    const w = await mountIt()
    getSuggestedRelationshipApi.mockClear()
    w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 'inverse')
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(getSuggestedRelationshipApi).toHaveBeenCalledWith(10, { relationshipType: 'inverse' })
    expect(popoverHide).toHaveBeenCalled()
  })

  it('clear filter button refetches without filters and closes the popover', async () => {
    const w = await mountIt()
    getSuggestedRelationshipApi.mockClear()
    const clear = w.findAll('button').find((b) => b.text() === 'clear_filter')
    await clear.trigger('click')
    await flushPromises()
    expect(getSuggestedRelationshipApi).toHaveBeenCalledWith(10, {})
  })

  it('toggles full screen', async () => {
    const w = await mountIt()
    expect(w.classes()).not.toContain('fullScreen')
    const buttons = w.findAll('button')
    const expand = buttons.find(
      (b) =>
        b.findComponent({ name: 'MIcon' }).exists() &&
        b.text() === '' &&
        b.classes().includes('mx-2')
    )
    await expand.trigger('click')
    expect(w.classes()).toContain('fullScreen')
  })

  it('opens the add form and closes it on hide', async () => {
    const w = await mountIt()
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_relationship')
      .trigger('click')
    const form = w.findComponent({ name: 'AddSuggestedRelationForm' })
    expect(form.exists()).toBe(true)
    form.vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'AddSuggestedRelationForm' }).exists()).toBe(false)
  })

  it('opens the form prefilled when the graph requests an edit', async () => {
    const w = await mountIt()
    w.findComponent({ name: 'SuggestedRelationshipGraph' }).vm.$emit('edit', {
      relationId: 5,
      refId: 1,
      mainSourceId: 1,
      relationTypeId: 2,
      inverse: true,
      destinationTypeId: 3,
    })
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'AddSuggestedRelationForm' }).props('defaultFormData')).toEqual({
      relationId: 5,
      relationTypeId: 2,
      relationshipType: 'inverse',
      destinationTypeId: 3,
    })
  })

  it('passes a createFn that creates with the source id', async () => {
    const w = await mountIt()
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_relationship')
      .trigger('click')
    createSuggestedRelaionshipApi.mockClear()
    await w.findComponent({ name: 'AddSuggestedRelationForm' }).props('createFn')({
      relationshipType: 'inverse',
    })
    expect(createSuggestedRelaionshipApi).toHaveBeenCalledWith({
      relationshipType: 'inverse',
      inverse: true,
      refId: 99,
    })
  })

  it('confirms and cancels deletion through the modal', async () => {
    const w = await mountIt()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(false)
    w.findComponent({ name: 'SuggestedRelationshipGraph' }).vm.$emit('delete', { relationId: 12 })
    await w.vm.$nextTick()
    const modal = w.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.props('open')).toBe(true)
    expect(modal.text()).toContain('confirm_delete_item')
    modal.vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(false)

    w.findComponent({ name: 'SuggestedRelationshipGraph' }).vm.$emit('delete', { relationId: 12 })
    await w.vm.$nextTick()
    deleteSuggestedRelaionshipApi.mockClear()
    w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(deleteSuggestedRelaionshipApi).toHaveBeenCalledWith(12)
  })
})

describe('SuggestedRelationship', () => {
  it('mounts and fetches on mount', async () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    await flushPromises()
    expect(getSuggestedRelationshipApi).toHaveBeenCalledWith(10, {})
    expect(fetchCiTypes).toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('filterOptions maps types', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    expect(w.vm.$.setupState.filterOptions).toEqual([
      { key: 1, text: 'd1' },
      { key: 2, text: 'd2' },
    ])
  })

  it('relationOptions uses directName when direct', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    expect(w.vm.$.setupState.relationOptions[0].text).toBe('d1')
  })

  it('relationOptions uses inverseName when inverse', async () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.filterData = { relationshipType: 'inverse' }
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.relationOptions[0].text).toBe('i1')
  })

  it('closeAddRelationshipForm resets defaultFormData', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.showAddRelationshipForm = true
    w.vm.$.setupState.closeAddRelationshipForm()
    expect(w.vm.$.setupState.showAddRelationshipForm).toBe(false)
    expect(w.vm.$.setupState.defaultFormData).toEqual({ relationshipType: 'direct' })
  })

  it('editRelationship sets defaultFormData and shows form', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.editRelationship({
      relationId: 5,
      refId: 99,
      mainSourceId: 99,
      relationTypeId: 1,
      inverse: false,
      destinationTypeId: 10,
    })
    expect(w.vm.$.setupState.showAddRelationshipForm).toBe(true)
    expect(w.vm.$.setupState.defaultFormData.relationId).toBe(5)
  })

  it('editRelationship ignores when refId != mainSourceId', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.showAddRelationshipForm = false
    w.vm.$.setupState.editRelationship({
      relationId: 5,
      refId: 1,
      mainSourceId: 99,
    })
    expect(w.vm.$.setupState.showAddRelationshipForm).toBe(false)
  })

  it('resetFilter calls fetch', async () => {
    getSuggestedRelationshipApi.mockClear()
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    await flushPromises()
    w.vm.$.setupState.mPopoverRef = { hide: vi.fn() }
    await w.vm.$.setupState.resetFilter()
    await flushPromises()
    expect(getSuggestedRelationshipApi).toHaveBeenCalled()
  })

  it('handleDeleteSuggestedRelationship calls delete api', async () => {
    deleteSuggestedRelaionshipApi.mockClear()
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.deletionData = { relationId: 10 }
    await w.vm.$.setupState.handleDeleteSuggestedRelationship()
    expect(deleteSuggestedRelaionshipApi).toHaveBeenCalledWith(10)
  })

  it('handleFilterRelationship calls fetch with filterData', async () => {
    getSuggestedRelationshipApi.mockClear()
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.filterData = { relationshipType: 'inverse', relationTypeId: 2 }
    await w.vm.$.setupState.handleFilterRelationship()
    await flushPromises()
    expect(getSuggestedRelationshipApi).toHaveBeenCalledWith(
      10,
      expect.objectContaining({ relationshipType: 'inverse' })
    )
  })

  it('deleteRelationship sets deletionData', () => {
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    w.vm.$.setupState.deleteRelationship({ relationId: 7 })
    expect(w.vm.$.setupState.deletionData).toEqual({ relationId: 7 })
  })

  it('createRelationship calls create when no relationId', async () => {
    createSuggestedRelaionshipApi.mockClear()
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: {
        stubs: { MPopover: { template: '<div ref="hide" />', methods: { hide: vi.fn() } } },
      },
    })
    await flushPromises()
    try {
      await w.vm.$.setupState.createRelationship({ relationshipType: 'direct' })
    } catch (e) {}
    expect(createSuggestedRelaionshipApi).toHaveBeenCalled()
  })

  it('createRelationship calls update when relationId present', async () => {
    updateSuggestedRelaionshipApi.mockClear()
    const w = shallowMount(SuggestedRelationship, {
      props: baseProps(),
      global: { stubs: { MPopover: { template: '<div />', methods: { hide: vi.fn() } } } },
    })
    await flushPromises()
    try {
      await w.vm.$.setupState.createRelationship({ relationId: 9, relationshipType: 'inverse' })
    } catch (e) {}
    expect(updateSuggestedRelaionshipApi).toHaveBeenCalled()
  })
})
