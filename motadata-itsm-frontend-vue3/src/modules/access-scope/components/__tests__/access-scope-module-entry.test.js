import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { initSpies, qualResults } = vi.hoisted(() => ({
  // One spy per module init composable, so a test can see which store setup ran.
  initSpies: {
    ticket: vi.fn(),
    asset: vi.fn(),
    cmdb: vi.fn(),
    task: vi.fn(),
    purchase: vi.fn(),
  },
  // What each condition builder's collectQualifications() answers. The update builder is
  // the one given `max-days`.
  qualResults: { view: undefined, update: undefined },
}))

// The entry pulls in every module's init composable and the qualification builder; none of
// that is under test here, and the real ones reach for stores and HTTP.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    setup(_, { attrs, expose }) {
      const isUpdate = () => 'max-days' in attrs || 'maxDays' in attrs
      expose({ collectQualifications: () => (isUpdate() ? qualResults.update : qualResults.view) })
    },
  },
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: {} }))
vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => initSpies.ticket,
}))
vi.mock('@/modules/asset/composables/useInitAssetModule', () => ({
  useInitAssetModule: () => initSpies.asset,
}))
vi.mock('@/modules/cmdb/composables/useInitCmdbModule', () => ({
  useInitCmdbModule: () => initSpies.cmdb,
}))
vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => initSpies.task,
}))
vi.mock('@/modules/purchase/composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: () => initSpies.purchase,
}))
vi.mock('../../access-scope-api.js', () => ({
  getSupportedDataApi: vi.fn().mockResolvedValue([]),
}))

import AccessScopeModuleEntry from '../access-scope-module-entry.vue'
import { getSupportedDataApi } from '../../access-scope-api.js'

const CONDITION = 'condition_based_access'

// MRadioGroup is a global stub without declared props, so the options array is unreadable from
// the DOM; this stub exposes it and lets a test pick an option.
const MRadioGroupStub = {
  name: 'MRadioGroup',
  props: ['modelValue', 'options', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div class="stub-MRadioGroup" />',
}

const makeEntry = (overrides = {}) => ({
  guid: 'g1',
  moduleName: 'purchase',
  taskModules: [],
  viewAccessType: 'all',
  updateAccessType: null,
  viewAccessQualification: { groups: [], operators: [] },
  updateAccessQualification: { groups: [], operators: [] },
  ...overrides,
})

// The global MTooltip stub renders only its default slot, so the remove button inside
// #trigger would never mount.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

// The global stub declares no props, so the picker's options are unreadable without it.
const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}
const MButtonStub = {
  name: 'MButton',
  emits: ['click'],
  template: '<button class="stub-MButton" @click="$emit(\'click\')"><slot /></button>',
}

const mountEntry = (entry = {}, extraProps = {}) =>
  mount(AccessScopeModuleEntry, {
    props: {
      modelValue: makeEntry(entry),
      moduleOptions: [
        { key: 'purchase', value: 'purchase', text: 'Purchase', icon: 'shopping-cart' },
        { key: 'cmdb', value: 'cmdb', text: 'CMDB', icon: 'ci' },
      ],
      ...extraProps,
    },
    global: {
      stubs: {
        MRadioGroup: MRadioGroupStub,
        MTooltip: MTooltipStub,
        MButton: MButtonStub,
        MIcon: { props: ['name'], template: '<i class="stub-MIcon" :data-name="name" />' },
        FlotoDropdownPicker: FlotoDropdownPickerStub,
      },
    },
  })

// The view group renders first, the update group only once update access has been added.
const radioGroups = (wrapper) => wrapper.findAllComponents({ name: 'MRadioGroup' })
const updateGroup = (wrapper) => radioGroups(wrapper).at(-1)
const lastEmitted = (wrapper) => wrapper.emitted('update:modelValue').at(-1)[0]

// View and update access are chosen independently; the server applies the view condition
// before the update one, so nothing here has to hold update back.
describe('AccessScopeModuleEntry — view and update access are independent', () => {
  beforeEach(() => vi.clearAllMocks())

  it('offers both access types for update while view is All', async () => {
    const wrapper = mountEntry({ viewAccessType: 'all', updateAccessType: 'all' })

    const options = updateGroup(wrapper).props('options')
    expect(options.map((o) => o.value)).toEqual(['all', CONDITION])
    expect(options.every((o) => o.disabled === undefined)).toBe(true)
  })

  it('keeps All selectable for update while view is condition based', () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, updateAccessType: CONDITION })

    const options = updateGroup(wrapper).props('options')
    expect(options.map((o) => o.value)).toEqual(['all', CONDITION])
    expect(options.every((o) => o.disabled === undefined)).toBe(true)
  })

  it('leaves the view options untouched when view is condition based', () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, updateAccessType: CONDITION })

    const viewOptions = radioGroups(wrapper)[0].props('options')
    expect(viewOptions.every((o) => o.disabled === undefined)).toBe(true)
  })

  it('adds update access as All when view is All', async () => {
    const wrapper = mountEntry({ viewAccessType: 'all', updateAccessType: null })

    await wrapper.find('#add-update-access-btn').trigger('click')

    expect(lastEmitted(wrapper).updateAccessType).toBe('all')
  })

  it('adds update access as All even when view is condition based', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, updateAccessType: null })

    await wrapper.find('#add-update-access-btn').trigger('click')

    expect(lastEmitted(wrapper)).toMatchObject({
      viewAccessType: CONDITION,
      updateAccessType: 'all',
    })
  })

  it('keeps an All update access when view switches to condition based', async () => {
    const wrapper = mountEntry({ viewAccessType: 'all', updateAccessType: 'all' })

    radioGroups(wrapper)[0].vm.$emit('update:modelValue', CONDITION)
    await wrapper.vm.$nextTick()

    const emitted = lastEmitted(wrapper)
    expect(emitted.viewAccessType).toBe(CONDITION)
    expect(emitted.updateAccessType).toBe('all')
  })

  it('lets update switch to All while view stays condition based', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, updateAccessType: CONDITION })

    updateGroup(wrapper).vm.$emit('update:modelValue', 'all')
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper)).toMatchObject({
      viewAccessType: CONDITION,
      updateAccessType: 'all',
    })
  })

  it('keeps update access as it was when view stays All', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, updateAccessType: CONDITION })

    radioGroups(wrapper)[0].vm.$emit('update:modelValue', 'all')
    await wrapper.vm.$nextTick()

    const emitted = lastEmitted(wrapper)
    expect(emitted.viewAccessType).toBe('all')
    expect(emitted.updateAccessType).toBe(CONDITION)
  })

  it('drops update access entirely when it is removed', async () => {
    const wrapper = mountEntry({ viewAccessType: 'all', updateAccessType: 'all' })

    await wrapper.find('.remove-update-access').trigger('click')

    expect(lastEmitted(wrapper).updateAccessType).toBeNull()
  })
})

// TFS 50326: builder edits live on the entry, or a remount rebuilds the conditions first loaded.
// TFS 50373: leaving Condition Based drops the condition, so All never carries one.
describe('AccessScopeModuleEntry — conditions and switching access type', () => {
  beforeEach(() => vi.clearAllMocks())

  const saved = {
    groups: [{ guid: 'q1', operands: [{ guid: 'o1', qualification: 'subject' }] }],
    operators: [],
  }
  const cleared = { groups: [], operators: [], qualType: 'batchQual' }
  const builder = (wrapper) => wrapper.findComponent({ name: 'QualificationList' })
  const builderGroups = (wrapper) => builder(wrapper).vm.$attrs['model-value']
  // Stands in for the parent's v-model, which hands the emitted entry straight back.
  const syncFromEmit = (wrapper) => wrapper.setProps({ modelValue: lastEmitted(wrapper) })

  it('writes view condition edits back to the entry', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, viewAccessQualification: saved })

    builder(wrapper).vm.$emit('update:model-value', cleared)
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper).viewAccessQualification).toEqual(cleared)
  })

  it('keeps deleted view conditions deleted after switching to All and back', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION, viewAccessQualification: saved })

    builder(wrapper).vm.$emit('update:model-value', cleared)
    await syncFromEmit(wrapper)
    radioGroups(wrapper)[0].vm.$emit('update:modelValue', 'all')
    await syncFromEmit(wrapper)
    expect(builder(wrapper).exists()).toBe(false)
    radioGroups(wrapper)[0].vm.$emit('update:modelValue', CONDITION)
    await syncFromEmit(wrapper)

    expect(builderGroups(wrapper)).toEqual([])
  })

  it('drops an unsaved view condition when switching to All', async () => {
    const wrapper = mountEntry({ viewAccessType: CONDITION })

    builder(wrapper).vm.$emit('update:model-value', saved)
    await syncFromEmit(wrapper)
    radioGroups(wrapper)[0].vm.$emit('update:modelValue', 'all')
    await syncFromEmit(wrapper)

    expect(lastEmitted(wrapper).viewAccessQualification).toEqual({ groups: [], operators: [] })

    radioGroups(wrapper)[0].vm.$emit('update:modelValue', CONDITION)
    await syncFromEmit(wrapper)

    expect(builderGroups(wrapper)).toEqual([])
  })

  it('drops the update condition when update switches to All', async () => {
    const wrapper = mountEntry({ updateAccessType: CONDITION, updateAccessQualification: saved })

    updateGroup(wrapper).vm.$emit('update:modelValue', 'all')
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper)).toMatchObject({
      updateAccessType: 'all',
      updateAccessQualification: { groups: [], operators: [] },
    })
  })

  it('drops the update condition when update access is removed', async () => {
    const wrapper = mountEntry({ updateAccessType: CONDITION, updateAccessQualification: saved })

    await wrapper.find('.remove-update-access').trigger('click')

    expect(lastEmitted(wrapper)).toMatchObject({
      updateAccessType: null,
      updateAccessQualification: { groups: [], operators: [] },
    })
  })

  it('writes update condition edits back to the entry', async () => {
    const wrapper = mountEntry({
      updateAccessType: CONDITION,
      updateAccessQualification: saved,
    })

    builder(wrapper).vm.$emit('update:model-value', cleared)
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper).updateAccessQualification).toEqual(cleared)
  })
})

describe('AccessScopeModuleEntry — header', () => {
  beforeEach(() => vi.clearAllMocks())

  // No accordion: the form's rail handles navigation, so the body always shows.
  it('always shows the body, with the module icon and name in the header', () => {
    const wrapper = mountEntry()
    const header = wrapper.find('.entry-header')

    expect(wrapper.find('.entry-body').isVisible()).toBe(true)
    expect(header.find('h6').text()).toBe('Purchase')
    expect(header.find('.stub-MIcon[data-name="shopping-cart"]').exists()).toBe(true)
  })

  describe('access pill', () => {
    const pill = (wrapper) => wrapper.find('.entry-header .stub-MTag')

    it('reads "All <module>" in green while view and update are both All', () => {
      const tag = pill(mountEntry({ viewAccessType: 'all', updateAccessType: 'all' }))

      expect(tag.text()).toBe('all_value:{"value":"Purchase"}')
      expect(tag.attributes('variant')).toBe('success')
    })

    it('counts no update access as All', () => {
      expect(pill(mountEntry({ viewAccessType: 'all', updateAccessType: null })).text()).toBe(
        'all_value:{"value":"Purchase"}'
      )
    })

    it('turns amber once either access is condition based', () => {
      const viewOnly = pill(mountEntry({ viewAccessType: CONDITION, updateAccessType: null }))
      const updateOnly = pill(mountEntry({ viewAccessType: 'all', updateAccessType: CONDITION }))

      expect(viewOnly.text()).toBe('condition_based_access')
      expect(viewOnly.attributes('variant')).toBe('warning')
      expect(updateOnly.text()).toBe('condition_based_access')
    })
  })

  it('does not collapse when the header is clicked', async () => {
    const wrapper = mountEntry()

    await wrapper.find('.entry-header').trigger('click')

    expect(wrapper.find('.entry-body').isVisible()).toBe(true)
  })

  it('asks the parent to remove the whole entry', async () => {
    const wrapper = mountEntry()

    await wrapper.find('.entry-header .stub-MButton').trigger('click')

    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})

describe('AccessScopeModuleEntry — task parents', () => {
  // A Task entry already has its module, so the task-module picker is the only one.
  const taskPickerValues = (wrapper) =>
    wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .props('options')
      .map((o) => o.value)

  it('hides parents another Task entry already names', () => {
    const wrapper = mountEntry(
      { moduleName: 'task', taskModules: [] },
      { takenTaskModules: ['problem', 'change'] }
    )

    expect(taskPickerValues(wrapper)).not.toContain('problem')
    expect(taskPickerValues(wrapper)).not.toContain('change')
    expect(taskPickerValues(wrapper)).toContain('request')
  })

  it("keeps the entry's own pick even when another entry names it too", () => {
    const wrapper = mountEntry(
      { moduleName: 'task', taskModules: ['problem'] },
      { takenTaskModules: ['problem'] }
    )

    expect(taskPickerValues(wrapper)).toContain('problem')
  })
})

// The form's rail picks the module, so an entry never asks for one.
describe('AccessScopeModuleEntry — its module', () => {
  beforeEach(() => vi.clearAllMocks())

  const pickers = (wrapper) => wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })

  it('names its module in the header, with no module picker', () => {
    const wrapper = mountEntry()

    expect(wrapper.find('.entry-header h6').text()).toBe('Purchase')
    expect(pickers(wrapper)).toHaveLength(0)
  })

  it('offers a Task entry the Task Module picker only', () => {
    const wrapper = mountEntry({ moduleName: 'task' })

    expect(pickers(wrapper)).toHaveLength(1)
    expect(
      wrapper.find('.entry-header').findComponent({ name: 'FlotoDropdownPicker' }).exists()
    ).toBe(false)
  })

  // A popup mounted inside the short scroll container gets squeezed to its top and closes.
  it('mounts the Task Module popup on the page body', () => {
    const picker = pickers(mountEntry({ moduleName: 'task' }))[0]

    expect(picker.vm.$attrs['get-popup-container']()).toBe(document.body)
  })
})

describe('AccessScopeModuleEntry — v-model emits', () => {
  beforeEach(() => vi.clearAllMocks())

  it('emits update:modelValue with the Task parents picked', async () => {
    const wrapper = mountEntry({ moduleName: 'task', taskModules: [] })

    wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', ['problem'])
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper)).toMatchObject({ moduleName: 'task', taskModules: ['problem'] })
  })

  it('emits update:modelValue with the update access chosen', async () => {
    const wrapper = mountEntry({ viewAccessType: 'all', updateAccessType: 'all' })

    updateGroup(wrapper).vm.$emit('update:modelValue', CONDITION)
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper)).toMatchObject({
      viewAccessType: 'all',
      updateAccessType: CONDITION,
    })
  })

  it('emits a new object, never mutating the entry it was given', async () => {
    const entry = makeEntry()
    const wrapper = mount(AccessScopeModuleEntry, {
      props: { modelValue: entry, moduleOptions: [] },
      global: { stubs: { MRadioGroup: MRadioGroupStub } },
    })

    radioGroups(wrapper)[0].vm.$emit('update:modelValue', CONDITION)
    await wrapper.vm.$nextTick()

    expect(lastEmitted(wrapper)).not.toBe(entry)
    expect(entry.viewAccessType).toBe('all')
  })
})

// Condition pickers need their module's store loaded, and the field list comes from the server.
describe('AccessScopeModuleEntry — module data', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['request', 'ticket', ['request', false]],
    ['problem', 'ticket', ['problem', false]],
    ['asset_hardware', 'asset', ['asset_hardware', false]],
    ['cmdb', 'cmdb', [false]],
    ['task', 'task', ['task', false]],
    ['purchase', 'purchase', ['purchase', false]],
  ])('sets up the %s store through its %s init', (moduleName, spy, args) => {
    mountEntry({ moduleName })

    expect(initSpies[spy]).toHaveBeenCalledWith(...args)
  })

  it('sets up no store for a module without an init, such as project', () => {
    mountEntry({ moduleName: 'project' })

    Object.values(initSpies).forEach((spy) => expect(spy).not.toHaveBeenCalled())
  })

  it('loads nothing until a module is picked', () => {
    mountEntry({ moduleName: undefined })

    expect(getSupportedDataApi).not.toHaveBeenCalled()
    Object.values(initSpies).forEach((spy) => expect(spy).not.toHaveBeenCalled())
  })

  it("hands the module's condition fields to the builder", async () => {
    getSupportedDataApi.mockResolvedValueOnce([{ key: 'status' }])
    const wrapper = mountEntry({ viewAccessType: CONDITION })
    await flushPromises()

    expect(getSupportedDataApi).toHaveBeenCalledWith('purchase')
    expect(
      wrapper.findComponent({ name: 'QualificationList' }).vm.$attrs['qualification-options']
    ).toEqual([{ key: 'status' }])
  })

  // The answer for a module the entry has since left must not land on the new module.
  it('drops a field list that arrives after the module changed', async () => {
    let answerPurchase
    getSupportedDataApi
      .mockReturnValueOnce(new Promise((resolve) => (answerPurchase = resolve)))
      .mockResolvedValueOnce([{ key: 'cmdb-field' }])
    const wrapper = mountEntry({ viewAccessType: CONDITION })

    await wrapper.setProps({
      modelValue: makeEntry({ moduleName: 'cmdb', viewAccessType: CONDITION }),
    })
    await flushPromises()
    answerPurchase([{ key: 'purchase-field' }])
    await flushPromises()

    expect(
      wrapper.findComponent({ name: 'QualificationList' }).vm.$attrs['qualification-options']
    ).toEqual([{ key: 'cmdb-field' }])
  })
})

// collect() is what the form saves: the entry plus the conditions read out of the builders.
describe('AccessScopeModuleEntry — collect', () => {
  const groups = (field) => ({ groups: [{ field }], operators: ['and'] })

  beforeEach(() => {
    vi.clearAllMocks()
    qualResults.view = undefined
    qualResults.update = undefined
  })

  it('returns the entry with no conditions when both accesses are All', () => {
    const collected = mountEntry({ viewAccessType: 'all', updateAccessType: 'all' }).vm.collect()

    expect(collected).toMatchObject({
      moduleName: 'purchase',
      viewAccessQualification: null,
      updateAccessQualification: null,
    })
  })

  it('reads the view condition out of its builder', () => {
    qualResults.view = groups('status')

    const collected = mountEntry({ viewAccessType: CONDITION, updateAccessType: null }).vm.collect()

    expect(collected.viewAccessQualification).toEqual(groups('status'))
    expect(collected.updateAccessQualification).toBeNull()
  })

  it('reads the update condition out of its own builder', () => {
    qualResults.view = groups('status')
    qualResults.update = groups('priority')

    const collected = mountEntry({
      viewAccessType: CONDITION,
      updateAccessType: CONDITION,
    }).vm.collect()

    expect(collected.viewAccessQualification).toEqual(groups('status'))
    expect(collected.updateAccessQualification).toEqual(groups('priority'))
  })

  it('refuses a condition-based view access with no condition in it', () => {
    qualResults.view = { groups: [], operators: [] }

    expect(mountEntry({ viewAccessType: CONDITION }).vm.collect()).toBeNull()
  })

  it('refuses a condition-based update access with no condition in it', () => {
    qualResults.update = { groups: [], operators: [] }

    expect(
      mountEntry({ viewAccessType: 'all', updateAccessType: CONDITION }).vm.collect()
    ).toBeNull()
  })

  // A builder whose own validation fails answers undefined.
  it('refuses a condition the builder could not read', () => {
    expect(mountEntry({ viewAccessType: CONDITION }).vm.collect()).toBeNull()
  })
})
