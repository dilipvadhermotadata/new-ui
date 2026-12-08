import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

const fetchPreferences = vi.fn()
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchPreferences }),
}))

vi.mock('@/filters/datetime', () => ({ default: (x) => `dt:${x}` }))

vi.mock('../discovery-preference-rule-form.vue', () => ({
  default: { name: 'DiscoveryPreferenceRuleForm', template: '<div />' },
}))

const getDiscoveryPreferenceRulesApi = vi.fn(() => Promise.resolve([]))
const deleteDiscoveryPreferenceRuleApi = vi.fn(() => Promise.resolve())
const updateDiscoveryPreferenceRuleApi = vi.fn(() => Promise.resolve({ id: 1 }))
const createDiscoveryPreferenceRuleApi = vi.fn(() => Promise.resolve({ id: 1 }))

vi.mock('../../../api/discovery-preference-rules-api.js', () => ({
  getDiscoveryPreferenceRulesApi: (...a) => getDiscoveryPreferenceRulesApi(...a),
  deleteDiscoveryPreferenceRuleApi: (...a) => deleteDiscoveryPreferenceRuleApi(...a),
  updateDiscoveryPreferenceRuleApi: (...a) => updateDiscoveryPreferenceRuleApi(...a),
  createDiscoveryPreferenceRuleApi: (...a) => createDiscoveryPreferenceRuleApi(...a),
}))

const getTenantPrefrencesApi = vi.fn(() => Promise.resolve({ assetCiCreationPreference: 'ci' }))
const updateTenantPrefrencesApi = vi.fn(() =>
  Promise.resolve({ assetCiCreationPreference: 'asset' })
)
vi.mock('@/modules/organization/tenant-prefrences-api.js', () => ({
  getTenantPrefrencesApi: (...a) => getTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => updateTenantPrefrencesApi(...a),
}))

import DiscoveryPreferenceRuleContainer from '../discovery-preference-rule-container.vue'

describe('DiscoveryPreferenceRuleContainer slots', () => {
  const fns = {
    create: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
    refresh: vi.fn(),
  }
  const makeCrud = (item) => ({
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
    emits: ['pageChange'],
    methods: { refresh: fns.refresh },
    render() {
      const scope = { ...fns, item, processing: true }
      return h(
        'div',
        Object.entries(this.$slots).map(([n, slot]) => h('div', { 'data-slot': n }, slot(scope)))
      )
    },
  })
  const mountWith = (
    item = {
      id: 3,
      name: 'Rule1',
      createdBy: 4,
      createdAt: 99,
      preference: 'asset',
      canDelete: false,
    }
  ) =>
    mount(DiscoveryPreferenceRuleContainer, {
      global: {
        stubs: {
          FlotoCrudContainer: makeCrud(item),
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          FlotoAnchorLinks: {
            template: '<a @click="$emit(\'click\')"><slot /></a>',
            emits: ['click'],
          },
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            template: '<i class="del" />',
            emits: ['confirm'],
          },
          FlotoConfirmModal: {
            name: 'FlotoConfirmModal',
            props: ['open'],
            emits: ['cancel', 'confirm'],
            template:
              '<div class="confirm" :data-open="open"><slot name="message" /><slot name="actions" /></div>',
          },
          MRadioGroup: {
            name: 'MRadioGroup',
            props: ['value'],
            emits: ['change', 'update:modelValue'],
            template: '<div class="radio" />',
          },
        },
      },
    })

  beforeEach(() => {
    Object.values(fns).forEach((f) => f.mockClear())
    updateTenantPrefrencesApi.mockClear()
    fetchPreferences.mockClear()
  })

  it('renders row cells for the item', async () => {
    const w = mountWith()
    await flushPromises()
    expect(w.find('[data-slot="name"]').text()).toContain('Rule1')
    expect(w.find('[data-slot="createdBy"]').text()).toContain('dt:99')
    expect(w.find('[data-slot="preference"]').text()).toContain('asset')
    expect(w.find('.del').classes()).toContain('invisible')
  })

  it('shows add/edit header and button labels based on item id', async () => {
    const edit = mountWith({ id: 1 })
    expect(edit.find('[data-slot="form-header"]').text()).toBe('value_discovery_preference_rule')
    expect(edit.find('#update-add-btn').text()).toBe('update')
    const add = mountWith({})
    expect(add.find('#update-add-btn').text()).toBe('add')
  })

  it('wires create, submit, cancel, edit and remove callbacks', async () => {
    const w = mountWith({ id: 1, canDelete: true })
    await w.find('[data-slot="add-controls"] button').trigger('click')
    expect(fns.create).toHaveBeenCalled()
    await w.find('#update-add-btn').trigger('click')
    expect(fns.submit).toHaveBeenCalled()
    await w.find('#cancel-btn').trigger('click')
    expect(fns.cancel).toHaveBeenCalled()
    await w.find('[data-slot="name"] a').trigger('click')
    await w.find('[data-slot="actions"] button').trigger('click')
    expect(fns.edit).toHaveBeenCalledTimes(2)
    const del = w.find('.del')
    expect(del.classes()).not.toContain('invisible')
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(fns.remove).toHaveBeenCalled()
  })

  const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
  const confirmOpen = (w) => w.find('.confirm').attributes('data-open')

  it('mounts and fetches the saved preference', async () => {
    const w = mountWith()
    await flushPromises()
    expect(getTenantPrefrencesApi).toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('passes the expected table columns to the list', () => {
    const w = mountWith()
    expect(
      crud(w)
        .props('columns')
        .map((c) => c.key)
    ).toEqual(['name', 'assetTypeId', 'ciTypeId', 'preference', 'actions'])
  })

  it('offers asset and CI creation preferences', () => {
    const w = mountWith()
    expect(w.findComponent({ name: 'MRadioGroup' }).vm.$attrs.options).toHaveLength(2)
  })

  it('the list fetches rules with an empty filter', async () => {
    const w = mountWith()
    await crud(w).props('fetchFn')(10, 0)
    expect(getDiscoveryPreferenceRulesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('the list deletes a rule by id', async () => {
    const w = mountWith()
    await crud(w).props('deleteFn')({ id: 5 })
    expect(deleteDiscoveryPreferenceRuleApi).toHaveBeenCalledWith(5)
  })

  it('updating a rule defaults qualifications if empty', async () => {
    updateDiscoveryPreferenceRuleApi.mockClear()
    const w = mountWith()
    await crud(w).props('updateFn')({ id: 1, qualifications: {} })
    expect(updateDiscoveryPreferenceRuleApi.mock.calls[0][0].qualifications).toEqual({
      groups: [],
      operators: [],
    })
  })

  it('adding a rule enables it and defaults qualifications', async () => {
    createDiscoveryPreferenceRuleApi.mockClear()
    const w = mountWith()
    await crud(w).props('createFn')({ name: 'x' })
    const call = createDiscoveryPreferenceRuleApi.mock.calls[0][0]
    expect(call.enabled).toBe(true)
    expect(call.qualifications).toEqual({ groups: [], operators: [] })
  })

  it('adding a rule keeps provided qualifications', async () => {
    createDiscoveryPreferenceRuleApi.mockClear()
    const w = mountWith()
    await crud(w).props('createFn')({
      name: 'x',
      qualifications: { groups: [{ a: 1 }], operators: [] },
    })
    expect(createDiscoveryPreferenceRuleApi.mock.calls[0][0].qualifications.groups).toHaveLength(1)
  })

  // bulkUpdateErrors is written here but never rendered, so only direct access can observe it.
  it('clears bulk update errors on page change', async () => {
    const w = mountWith()
    w.vm.$.setupState.bulkUpdateErrors = { a: 1 }
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
    expect(w.vm.$.setupState.bulkUpdateErrors).toBeNull()
  })

  it('opens the confirm modal when the preference radio changes', async () => {
    const w = mountWith()
    await flushPromises()
    expect(confirmOpen(w)).toBe('false')
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    await flushPromises()
    expect(confirmOpen(w)).toBe('true')
  })

  it('shows the CI message when preference is not asset', async () => {
    const w = mountWith()
    await flushPromises()
    expect(w.find('.confirm').text()).toContain('confirm_creation_ci_preference')
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'asset')
    await flushPromises()
    expect(w.find('.confirm').text()).toContain('confirm_creation_asset_preference')
  })

  it('confirm yes saves the preference, refreshes and closes; no cancels', async () => {
    const w = mountWith()
    await flushPromises()
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    await flushPromises()
    await w.find('#yes-btn').trigger('click')
    await flushPromises()
    expect(updateTenantPrefrencesApi).toHaveBeenCalledWith(
      { assetCiCreationPreference: 'ci' },
      'discovery_preference_rule_preference'
    )
    expect(fetchPreferences).toHaveBeenCalled()
    expect(fns.refresh).toHaveBeenCalled()
    expect(confirmOpen(w)).toBe('false')
    expect(w.find('#yes-btn').attributes('loading')).toBe('false')

    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    await flushPromises()
    getTenantPrefrencesApi.mockClear()
    await w.find('#no-btn').trigger('click')
    await flushPromises()
    expect(confirmOpen(w)).toBe('false')
    expect(getTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('modal cancel/confirm events close and update', async () => {
    const w = mountWith()
    await flushPromises()
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    await flushPromises()
    w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
    await flushPromises()
    expect(confirmOpen(w)).toBe('false')
    w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(updateTenantPrefrencesApi).toHaveBeenCalled()
  })
})
