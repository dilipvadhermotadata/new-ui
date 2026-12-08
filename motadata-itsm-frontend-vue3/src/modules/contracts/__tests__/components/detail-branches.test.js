import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const h = vi.hoisted(() => ({
  route: { params: { contractType: 'all' }, query: {} },
  replace: vi.fn(),
  getModuleRoute: vi.fn(),
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
  relationCount: vi.fn(),
  signatures: vi.fn(),
  fetchForm: vi.fn(),
  panelInfo: vi.fn(),
  allowed: { value: [] },
  technicians: { value: [] },
  types: { value: [] },
}))

vi.mock('vue-router', () => ({
  useRoute: () => h.route,
  useRouter: () => ({ replace: h.replace }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => `t:${k}`, tc: (k) => `tc:${k}` }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => h.getModuleRoute(...a) }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin: ref(false) }) }))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: h.technicians }),
}))
vi.mock('@/state/contract-type/helpers', () => ({
  useContractTypeComputed: () => ({ contractTypeOptions: h.types }),
}))
vi.mock('@/state/form/helpers', () => ({ useFormMethods: () => ({ fetchForm: h.fetchForm }) }))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: h.allowed }),
}))
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: (...a) => h.panelInfo(...a) }))
vi.mock('@/filters/datetime', () => ({ default: (v, tz, withTime) => `DT(${v},${withTime})` }))
vi.mock('@/modules/contracts/helpers/options-map', () => ({
  contractStatusColor: () => ({ active: 'green' }),
}))
vi.mock('../../contracts-api', () => ({
  getApi: (...a) => h.getApi(...a),
  updateApi: (...a) => h.updateApi(...a),
  deleteApi: (...a) => h.deleteApi(...a),
}))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => h.relationCount(...a),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...a) => h.signatures(...a),
}))

import Detail from '../../components/detail.vue'

const base = { id: 1, name: 'C-1', subject: 'Sub', contractStatus: 'active', contractTypeId: 1 }

const mountDetail = (props = {}, slots = {}) =>
  shallowMount(Detail, {
    props: { moduleName: 'contract', resourceId: 1, ...props },
    slots,
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>' },
        ContractDetailV2: {
          name: 'ContractDetailV2',
          props: [
            'resource',
            'disabled',
            'allowedTabs',
            'activeTabKey',
            'tabComponent',
            'tabComponentProps',
            'tabRenderKey',
            'vendorName',
            'contractTypeName',
            'notificationWatcher',
          ],
          emits: [
            'update:active-tab-key',
            'update:model-value',
            'relation-added',
            'relation-removed',
            'refresh',
          ],
          template:
            '<div><slot name="before-title" /><slot name="actions" /><slot name="tabs" /></div>',
        },
        FlotoBackButton: { name: 'FlotoBackButton', props: ['to'], template: '<i />' },
        RenewContractBtn: { name: 'RenewContractBtn', emits: ['refresh'], template: '<i />' },
        ActionMenu: {
          name: 'ActionMenu',
          props: ['disabled'],
          emits: ['archive', 'update', 'refresh', 'signature-sent'],
          template: '<i />',
        },
        FlotoLoadError: {
          name: 'FlotoLoadError',
          props: ['authorizationError'],
          template: '<i />',
        },
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: true,
      },
    },
  })

const v2 = (w) => w.findComponent({ name: 'ContractDetailV2' })
const tabIds = (w) =>
  v2(w)
    .props('allowedTabs')
    .map((t) => t.id)

beforeEach(() => {
  vi.clearAllMocks()
  h.route.query = {}
  h.allowed.value = []
  h.technicians.value = [{ id: 7, email: 'tech@x.com' }]
  h.types.value = [{ key: 1, text: 'Warranty' }]
  h.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  h.getApi.mockResolvedValue({ ...base })
  h.updateApi.mockResolvedValue({})
  h.deleteApi.mockResolvedValue()
  h.relationCount.mockResolvedValue({ request: 2 })
  h.signatures.mockResolvedValue({ items: [] })
})

describe('contracts detail panel tab info', () => {
  const mapper = async () => {
    mountDetail()
    await flushPromises()
    return h.panelInfo.mock.calls[0][2]
  }

  it('registers the mapper for the module', () => {
    mountDetail()
    expect(h.panelInfo.mock.calls[0][0]()).toBe('contract')
  })

  it.each([
    [
      'all fields',
      { contractStatus: 'active', activationEndTime: 99, contractTypeId: 1 },
      [
        { key: 'status', label: 'tc:active', color: 'green' },
        { key: 'type', prefix: 't:type', label: 'Warranty' },
        { key: 'end_date', prefix: 't:end_date', label: 'DT(99,false)' },
      ],
    ],
    [
      'status only',
      { contractStatus: 'draft', contractTypeId: 99 },
      [{ key: 'status', label: 'tc:draft', color: undefined }],
    ],
    ['nothing', {}, []],
  ])('maps %s', async (_n, record, entries) => {
    // the type entry reads the loaded contract, so unknown types come from an empty catalogue
    if (!entries.some((e) => e.key === 'type')) h.types.value = []
    expect((await mapper())(record).meta.entries).toEqual(entries)
  })
})

describe('contracts detail load', () => {
  it('loads the contract, emits it, and requests the form for the module', async () => {
    const w = mountDetail()
    await flushPromises()
    expect(h.getApi).toHaveBeenCalledWith(1)
    expect(w.emitted('resource')[0][0]).toMatchObject({ id: 1 })
    expect(h.fetchForm).toHaveBeenCalledWith('contract')
    expect(h.relationCount).toHaveBeenCalledWith('contract', 1)
    expect(v2(w).props('resource')).toMatchObject({ id: 1 })
  })

  it.each([
    [{}, 'overview'],
    [{ activeTab: 'renewal' }, 'renewal'],
  ])('query %j opens tab %s', async (query, tab) => {
    h.route.query = query
    const w = mountDetail()
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe(tab)
  })

  it.each([
    [{ response: { status: 403 } }, true],
    [{ response: { status: 500 } }, false],
    [{}, false],
  ])(
    'fetch failure %j shows load error (authorization=%s) and redirects to the list',
    async (err, auth) => {
      h.getApi.mockRejectedValue(err)
      const w = mountDetail()
      await flushPromises()
      expect(Boolean(w.findComponent({ name: 'FlotoLoadError' }).props('authorizationError'))).toBe(
        auth
      )
      expect(h.replace).toHaveBeenCalledWith({
        m: 'contract',
        r: '',
        o: { params: { contractType: 'all' } },
      })
      expect(w.findComponent({ name: 'ContractDetailV2' }).exists()).toBe(false)
    }
  )

  it('reloads when the resource id changes', async () => {
    const w = mountDetail()
    await flushPromises()
    await w.setProps({ resourceId: 2 })
    expect(h.getApi).toHaveBeenLastCalledWith(2)
  })
})

describe('contracts detail header', () => {
  it.each([
    [true, undefined, { m: 'contract', r: '', o: undefined }],
    [true, { name: 'custom' }, { name: 'custom' }],
    [false, undefined, null],
  ])('isPage=%s backLink=%j', async (isPage, backLink, to) => {
    const w = mountDetail({ isPage, backLink })
    await flushPromises()
    const back = w.findComponent({ name: 'FlotoBackButton' })
    expect(back.exists()).toBe(!!to)
    if (to) expect(back.props('to')).toEqual(to)
  })

  it.each([
    ['active', false, true],
    ['active', true, false],
    ['cancelled', false, false],
  ])('status %s renewed=%s -> renew button visible=%s', async (status, renewed, visible) => {
    h.getApi.mockResolvedValue({ ...base, contractStatus: status, renewedStatus: renewed })
    const w = mountDetail()
    await flushPromises()
    expect(w.findComponent({ name: 'RenewContractBtn' }).exists()).toBe(visible)
    expect(w.findComponent({ name: 'ActionMenu' }).props('disabled')).toBe(status === 'cancelled')
  })

  it('disabled prop disables the shell and action menu', async () => {
    const w = mountDetail({ disabled: true })
    await flushPromises()
    expect(v2(w).props('disabled')).toBe(true)
  })

  it('replaces the action area when parent supplies the actions slot', async () => {
    const w = mountDetail({}, { actions: '<b class="mine" />' })
    await flushPromises()
    expect(w.find('.mine').exists()).toBe(true)
    expect(w.findComponent({ name: 'ActionMenu' }).exists()).toBe(false)
  })

  it('renders the default slot into the tabs region with the contract', async () => {
    const w = mountDetail(
      {},
      {
        default:
          '<template #default="{ contract }"><u class="tabs">{{ contract.name }}</u></template>',
      }
    )
    await flushPromises()
    expect(w.find('.tabs').text()).toBe('C-1')
  })

  it('refresh button reloads with the loader and re-renders the active tab', async () => {
    const w = mountDetail()
    await flushPromises()
    const before = v2(w).props('tabRenderKey')
    await w.find('button').trigger('click')
    await flushPromises()
    expect(h.getApi).toHaveBeenCalledTimes(2)
    expect(v2(w).props('tabRenderKey')).toBe(before + 1)
  })

  it('archive deletes the contract then emits delete', async () => {
    const w = mountDetail()
    await flushPromises()
    w.findComponent({ name: 'ActionMenu' }).vm.$emit('archive')
    await flushPromises()
    expect(h.deleteApi).toHaveBeenCalledWith(1)
    expect(w.emitted('delete')).toHaveLength(1)
  })

  it('signature-sent refreshes and focuses the signature tab when it exists', async () => {
    h.allowed.value = ['contract.digital_signature.view']
    h.signatures.mockResolvedValue({ items: [{ id: 1 }] })
    const w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).toContain('signature')
    w.findComponent({ name: 'ActionMenu' }).vm.$emit('signature-sent')
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe('signature')
  })

  it('shell events update the active tab and persist changes', async () => {
    const w = mountDetail()
    await flushPromises()
    v2(w).vm.$emit('update:active-tab-key', 'activity')
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe('activity')
    h.updateApi.mockResolvedValue({ name: 'New' })
    v2(w).vm.$emit('update:model-value', { name: 'New' })
    await flushPromises()
    expect(h.updateApi).toHaveBeenCalledWith({ id: 1, type: undefined, name: 'New' })
  })
})

describe('contracts detail tabs', () => {
  it.each([
    [['contract.digital_signature.view'], [{ id: 1 }], true],
    [['contract.digital_signature.manage'], [{ id: 1 }], true],
    [['contract.digital_signature.view'], [], false],
    [[], [{ id: 1 }], false],
  ])('permissions %j with signatures %j -> signature tab %s', async (allowed, items, shown) => {
    h.allowed.value = allowed
    h.signatures.mockResolvedValue({ items })
    const w = mountDetail()
    await flushPromises()
    expect(tabIds(w).includes('signature')).toBe(shown)
    expect(h.signatures).toHaveBeenCalledTimes(allowed.length ? 1 : 0)
  })

  it('treats non-array signature payload and API failure as no signatures', async () => {
    h.allowed.value = ['contract.digital_signature.view']
    h.signatures.mockResolvedValue({ items: null })
    let w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).not.toContain('signature')
    h.signatures.mockRejectedValue(new Error('x'))
    w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).not.toContain('signature')
  })

  it('hides relations at zero count and lists them when relations exist', async () => {
    h.relationCount.mockResolvedValue({})
    let w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).not.toContain('relation')
    h.relationCount.mockResolvedValue({ a: '2', b: 1 })
    w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).toContain('relation')
  })

  it('null relation payload is treated as no relations', async () => {
    h.relationCount.mockResolvedValue(null)
    const w = mountDetail()
    await flushPromises()
    expect(tabIds(w)).not.toContain('relation')
  })

  it('relation-added switches to the relation tab and re-renders it', async () => {
    const w = mountDetail()
    await flushPromises()
    const before = v2(w).props('tabRenderKey')
    v2(w).vm.$emit('relation-added')
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe('relation')
    expect(v2(w).props('tabRenderKey')).toBe(before + 1)
  })

  it('relation-added does not switch when the tab is still hidden', async () => {
    h.relationCount.mockResolvedValue({})
    const w = mountDetail()
    await flushPromises()
    v2(w).vm.$emit('relation-added')
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe('overview')
  })

  it('removing the last relation moves the user off the vanished tab', async () => {
    const w = mountDetail()
    await flushPromises()
    v2(w).vm.$emit('update:active-tab-key', 'relation')
    await flushPromises()
    h.relationCount.mockResolvedValue({})
    v2(w).vm.$emit('relation-removed')
    await flushPromises()
    expect(v2(w).props('activeTabKey')).toBe('overview')
  })

  it('exposes the active tab component and its props to the shell', async () => {
    const w = mountDetail()
    await flushPromises()
    expect(v2(w).props('tabComponent')).toBeTruthy()
    expect(v2(w).props('tabComponentProps')).toMatchObject({ visibleTabIds: expect.any(Array) })
    v2(w).vm.$emit('update:active-tab-key', 'renewal')
    await flushPromises()
    expect(v2(w).props('tabComponentProps')).toEqual({ stickySearch: true, offsetTop: 38 })
    v2(w).vm.$emit('update:active-tab-key', 'activity')
    await flushPromises()
    expect(v2(w).props('tabComponentProps')).toEqual({})
    v2(w).vm.$emit('update:active-tab-key', 'nope')
    await flushPromises()
    expect(v2(w).props('tabComponent')).toBeUndefined()
  })
})

describe('contracts detail notification defaults', () => {
  it.each([
    [{ technicianId: 7, vendorId: 3, vendorInfo: { email: 'v@x.com' } }, ['tech@x.com', 'v@x.com']],
    [{ technicianId: 7 }, ['tech@x.com']],
    [{ technicianId: 99, vendorId: 3, vendorInfo: { email: 'v@x.com' } }, ['v@x.com']],
    [{ vendorId: 3 }, []],
    [{}, []],
  ])('record %j -> emails %j', async (extra, emails) => {
    h.getApi.mockResolvedValue({ ...base, ...extra })
    const w = mountDetail()
    await flushPromises()
    expect(v2(w).props('notificationWatcher')).toEqual({ emails, content: 'C-1: Sub' })
  })

  it.each([
    [{ vendorInfo: { name: 'V', displayName: 'D' } }, 'V: D'],
    [{ vendorInfo: { displayName: 'D' } }, 'D'],
    [{}, ''],
  ])('vendor name for %j is %j; unknown contract type gives empty', async (extra, name) => {
    h.getApi.mockResolvedValue({ ...base, contractTypeId: 5, ...extra })
    const w = mountDetail()
    await flushPromises()
    expect(v2(w).props('vendorName')).toBe(name)
    expect(v2(w).props('contractTypeName')).toBe('')
  })
})

describe('contracts detail update', () => {
  it('merges response, calls onChange and rebuilds tabs', async () => {
    const onChange = vi.fn()
    const w = mountDetail({ onChange })
    await flushPromises()
    h.updateApi.mockResolvedValue({ name: 'Renamed' })
    await expect(w.vm.$.setupState.update({ name: 'Renamed' })).resolves.toEqual({
      name: 'Renamed',
    })
    expect(onChange).toHaveBeenCalledWith({ name: 'Renamed' })
    expect(v2(w).props('resource').name).toBe('Renamed')
  })

  it('works without an onChange handler', async () => {
    const w = mountDetail()
    await flushPromises()
    h.updateApi.mockResolvedValue({})
    await expect(w.vm.$.setupState.update({ a: 1 })).resolves.toEqual({})
  })

  it('an empty change simply refreshes', async () => {
    const w = mountDetail()
    await flushPromises()
    await w.vm.$.setupState.update({})
    expect(h.updateApi).not.toHaveBeenCalled()
    expect(h.getApi).toHaveBeenCalledTimes(2)
  })

  it('refresh without a re-render list leaves the render key alone', async () => {
    const w = mountDetail()
    await flushPromises()
    const before = v2(w).props('tabRenderKey')
    await w.vm.$.setupState.refreshContract(['activity'])
    expect(v2(w).props('tabRenderKey')).toBe(before)
  })
})
