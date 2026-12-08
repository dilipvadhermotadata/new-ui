/**
 * Test type: Integration (view) — provider-list.vue
 * FlotoCrudContainer is stubbed at the global level (no slot rendering), so we
 * focus on the script-setup logic: getProviders qualification, save flow,
 * delete delegation, openHelp emit.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

const apiMocks = vi.hoisted(() => ({
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  saveProviderApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateProviderApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteProviderApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => apiMocks)

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ qual: q })),
  buildNameFilterQuery: vi.fn((s) => ({ name: s })),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('../../components/provider-list-table-row.vue', () => ({
  default: { name: 'ProviderListTableRow', template: '<tr />' },
}))

vi.mock('../../components/digital-signature-provider-drawer.vue', () => ({
  default: {
    name: 'DigitalSignatureProviderDrawer',
    props: ['open', 'editItem', 'loading'],
    emits: ['close', 'save'],
    template: '<div class="stub-DigitalSignatureProviderDrawer" />',
  },
}))

vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div class="stub-ListTable" />' },
}))

import emitter from '@utils/emitter'
import ProviderList from '../provider-list.vue'

function build() {
  setActivePinia(createPinia())
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  return mount(ProviderList, {
    props: { moduleName: 'digital-signature' },
    global: { plugins: [router] },
  })
}

describe('provider-list (integration)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts without errors', () => {
    const wrapper = build()
    expect(wrapper.exists()).toBe(true)
  })

  it('getProviders calls searchProvidersApi with qualifications and search term', async () => {
    const wrapper = build()
    wrapper.vm.searchTerm = 'acme'
    await wrapper.vm.getProviders(20, 0, 'name')
    expect(apiMocks.searchProvidersApi).toHaveBeenCalledWith(
      { qual: [{ name: 'acme' }] },
      20,
      0,
      'name'
    )
  })

  it('getProviders sends an empty qualification when search is blank', async () => {
    const wrapper = build()
    await wrapper.vm.getProviders(10, 0, 'name')
    expect(apiMocks.searchProvidersApi).toHaveBeenCalledWith({ qual: [] }, 10, 0, 'name')
  })

  it('createProvider delegates to saveProviderApi', async () => {
    const wrapper = build()
    await wrapper.vm.createProvider({ name: 'A' })
    expect(apiMocks.saveProviderApi).toHaveBeenCalledWith({ name: 'A' })
  })

  it('updateProvider delegates to updateProviderApi', async () => {
    const wrapper = build()
    await wrapper.vm.updateProvider({ id: 1, name: 'B' })
    expect(apiMocks.updateProviderApi).toHaveBeenCalledWith({ id: 1, name: 'B' })
  })

  it('deleteProvider passes only the id to deleteProviderApi', async () => {
    const wrapper = build()
    await wrapper.vm.deleteProvider({ id: 99, name: 'X' })
    expect(apiMocks.deleteProviderApi).toHaveBeenCalledWith(99)
  })

  it('handleProviderSave wraps submit in a saving flag (true → false)', async () => {
    const wrapper = build()
    let inFlight
    const submit = vi.fn(() => {
      inFlight = wrapper.vm.providerSaving
      return Promise.resolve()
    })
    await wrapper.vm.handleProviderSave({ name: 'A' }, submit)
    expect(submit).toHaveBeenCalledWith({ name: 'A' })
    expect(inFlight).toBe(true)
    expect(wrapper.vm.providerSaving).toBe(false)
  })

  it('handleProviderSave clears the saving flag even if submit rejects', async () => {
    const wrapper = build()
    const submit = vi.fn().mockRejectedValue(new Error('boom'))
    await expect(wrapper.vm.handleProviderSave({}, submit)).rejects.toThrow('boom')
    expect(wrapper.vm.providerSaving).toBe(false)
  })

  it('openHelp emits open-help and fires the global emitter', () => {
    const wrapper = build()
    wrapper.vm.openHelp()
    expect(wrapper.emitted('open-help')).toBeTruthy()
    expect(emitter.emit).toHaveBeenCalledWith('digital-signature:help:open')
  })

  it('column definitions cover the documented keys (name/description/provider/enabled/action)', () => {
    const wrapper = build()
    const keys = wrapper.vm.columns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'provider', 'enabled', 'action'])
  })
})

/**
 * The three FlotoCrudContainer slots — toolbar, list-items and the drawer form.
 * The global stub renders none of them, so everything below was unreachable.
 */
describe('provider-list slots', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  const submit = vi.fn().mockResolvedValue({})
  const cancel = vi.fn()
  let editingItem = null
  let listItems = []

  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['columns', 'fetchFn', 'createFn', 'updateFn', 'deleteFn'],
    template: `
      <div class="crud">
        <slot name="add-controls" :create="create" :refresh-list="refreshList" />
        <slot name="list-items" :items="items" :update="update" :activate-item="activateItem" />
        <slot name="form" :editing-item="editingItem" :submit="submit" :cancel="cancel" />
      </div>
    `,
    setup: () => ({
      create,
      refreshList,
      submit,
      cancel,
      editingItem,
      items: listItems,
      update: vi.fn(),
      activateItem: vi.fn(),
    }),
  }

  const slotStubs = () => ({
    FlotoCrudContainer: crudStub,
    FlotoFixedView: {
      name: 'FlotoFixedView',
      props: { noHeight: { type: Boolean, default: false } },
      template: '<div class="ffv"><slot /></div>',
    },
    FlotoScrollView: { template: '<div><slot /></div>' },
    ListTable: {
      name: 'ListTable',
      props: ['columns', 'resourceName', 'view', 'items', 'selectable', 'shrinkTable'],
      template: '<div class="lt"><slot name="row" :item="{ id: 1 }" /></div>',
    },
    MInput: {
      name: 'MInput',
      props: {
        modelValue: { type: String, default: '' },
        placeholder: { type: String, default: '' },
      },
      emits: ['update:modelValue', 'enterKey'],
      template: '<div class="inp" v-bind="$attrs"><slot name="prefix" /></div>',
    },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const mountSlots = (opts = {}) => {
    editingItem = opts.editingItem === undefined ? null : opts.editingItem
    listItems = opts.items === undefined ? [{ id: 1 }] : opts.items
    setActivePinia(createPinia())
    return mount(ProviderList, { global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    submit.mockResolvedValue({})
  })

  describe('toolbar', () => {
    it('updates the search term from the search box v-model', async () => {
      const wrapper = mountSlots()

      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'docusign')

      expect(wrapper.vm.$.setupState.searchTerm).toBe('docusign')
    })

    it('refreshes the list on enter in the search box', async () => {
      const wrapper = mountSlots()

      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')

      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('searches on the typed term, trimmed', async () => {
      const wrapper = mountSlots()
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', '  docusign  ')

      await wrapper.vm.$.setupState.getProviders(25, 0, 'name')

      const { buildNameFilterQuery } = await import('@/data/qualification')
      expect(buildNameFilterQuery).toHaveBeenCalledWith('docusign')
    })

    it('opens the help panel, both as an event and on the bus', async () => {
      const wrapper = mountSlots()

      await wrapper.find('button[aria-label="help"]').trigger('click')

      expect(wrapper.emitted('open-help')).toHaveLength(1)
      expect(emitter.emit).toHaveBeenCalledWith('digital-signature:help:open')
    })

    it('refreshes from the refresh button', async () => {
      const wrapper = mountSlots()

      await wrapper.find('button[aria-label="refresh"]').trigger('click')

      expect(refreshList).toHaveBeenCalled()
    })

    it('starts a new provider from the add button', async () => {
      const wrapper = mountSlots()
      const buttons = wrapper.findAll('button')

      await buttons[buttons.length - 1].trigger('click')

      expect(create).toHaveBeenCalledTimes(1)
    })
  })

  describe('list', () => {
    it('renders the table with the provider columns', () => {
      const wrapper = mountSlots()
      const table = wrapper.findComponent({ name: 'ListTable' })
      expect(table.exists()).toBe(true)
      expect(table.props('columns').map((c) => c.key)).toEqual([
        'name',
        'description',
        'provider',
        'enabled',
        'action',
      ])
      expect(table.props('resourceName')).toBe('digital_signature_provider')
    })

    it('renders a row component per row', () => {
      const wrapper = mountSlots()
      expect(wrapper.findComponent({ name: 'ProviderListTableRow' }).exists()).toBe(true)
    })

    it('lets the view size itself when there are rows, and fill when there are none', () => {
      expect(
        mountSlots({ items: [{ id: 1 }] })
          .findComponent({ name: 'FlotoFixedView' })
          .props('noHeight')
      ).toBe(true)
      expect(
        mountSlots({ items: [] }).findComponent({ name: 'FlotoFixedView' }).props('noHeight')
      ).toBe(false)
    })
  })

  describe('provider drawer', () => {
    it('stays closed while nothing is being edited', () => {
      const wrapper = mountSlots({ editingItem: null })
      expect(wrapper.findComponent({ name: 'DigitalSignatureProviderDrawer' }).props('open')).toBe(
        false
      )
    })

    it('opens with the provider being edited', () => {
      const item = { id: 3, name: 'DocuSign' }
      const drawer = mountSlots({ editingItem: item }).findComponent({
        name: 'DigitalSignatureProviderDrawer',
      })
      expect(drawer.props('open')).toBe(true)
      expect(drawer.props('editItem')).toEqual(item)
    })

    it('cancels the edit when the drawer closes', async () => {
      const wrapper = mountSlots({ editingItem: { id: 3 } })

      await wrapper.findComponent({ name: 'DigitalSignatureProviderDrawer' }).vm.$emit('close')

      expect(cancel).toHaveBeenCalledTimes(1)
    })

    it('submits the drawer payload and clears the saving flag', async () => {
      const wrapper = mountSlots({ editingItem: { id: 3 } })
      const payload = { id: 3, name: 'Renamed' }

      const pending = wrapper.vm.$.setupState.handleProviderSave(payload, submit)
      expect(wrapper.vm.$.setupState.providerSaving).toBe(true)
      await pending

      expect(submit).toHaveBeenCalledWith(payload)
      expect(wrapper.vm.$.setupState.providerSaving).toBe(false)
    })

    it('clears the saving flag even when the save fails', async () => {
      const failing = vi.fn().mockRejectedValue(new Error('nope'))
      const wrapper = mountSlots({ editingItem: { id: 3 } })

      await expect(wrapper.vm.$.setupState.handleProviderSave({ id: 3 }, failing)).rejects.toThrow(
        'nope'
      )

      expect(wrapper.vm.$.setupState.providerSaving).toBe(false)
    })

    it('reports the saving state to the drawer', async () => {
      const wrapper = mountSlots({ editingItem: { id: 3 } })
      wrapper.vm.$.setupState.providerSaving = true
      await wrapper.vm.$nextTick()

      expect(
        wrapper.findComponent({ name: 'DigitalSignatureProviderDrawer' }).props('loading')
      ).toBe(true)
    })
  })
})
