import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h, nextTick } from 'vue'

const m = vi.hoisted(() => ({
  modules: [],
  licenseType: 'named',
  getTenant: vi.fn(),
  enableDisable: vi.fn(),
  updateSubdomain: vi.fn(),
  refresh: vi.fn(),
  create: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb', PATCH: 'patch' } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return m.modules
      },
    },
    license: {
      get value() {
        return { userLicenseType: m.licenseType }
      },
    },
  }),
}))
vi.mock('../../tenant-management-api', () => ({
  getTenantApi: m.getTenant,
  createTenantApi: vi.fn(),
  updateTenantApi: vi.fn(),
  enableDisableTenantApi: m.enableDisable,
  updateSubdomainApi: m.updateSubdomain,
}))
vi.mock('../../components/tenant-form.vue', () => ({
  default: { name: 'TenantForm', template: '<div />' },
}))
vi.mock('@components/data-picker/subdomain.vue', () => ({
  default: {
    name: 'Subdomain',
    props: ['modelValue', 'canDelete'],
    emits: ['change'],
    template: '<div />',
  },
}))

import TenantManagementList from '../tenant-management-list.vue'

let item = {}
const COLUMN_SLOTS = [
  'subdomain',
  'userFullName',
  'userEmail',
  'companyName',
  'contantNumber',
  'timezone',
  'isDefault',
  'preferredUrl',
  'namedTechnicianCount',
  'concurrentTechnician',
  'hardwareAssetCount',
  'ciCount',
  'otherAssetCount',
  'endPointScopeCount',
  'enabled',
  'actions',
]

const CrudContainer = {
  name: 'FlotoCrudContainer',
  props: ['columns'],
  setup(props, { slots, expose }) {
    expose({ refresh: m.refresh })
    return () =>
      h('div', [
        slots['add-controls']?.({ create: m.create, refreshList: m.refresh }),
        slots['form-header']?.({ item }),
        slots['form-actions']?.({ item, submit: vi.fn(), cancel: vi.fn(), processing: false }),
        ...COLUMN_SLOTS.map((k) =>
          h('div', { class: `slot-${k}` }, slots[k]?.({ item, edit: vi.fn(), remove: vi.fn() }))
        ),
      ])
  },
}

let wrapper
const mountView = (it = {}) => {
  item = it
  wrapper = shallowMount(TenantManagementList, {
    global: {
      stubs: {
        AdminPage: { template: '<div><slot /></div>' },
        FlotoCrudContainer: CrudContainer,
        FlotoConfirmModal: {
          name: 'FlotoConfirmModal',
          props: ['open', 'processing'],
          emits: ['cancel', 'confirm'],
          template: '<div><slot name="message" /></div>',
        },
        MSwitch: {
          name: 'MSwitch',
          props: ['checked', 'disabled'],
          emits: ['change'],
          template: '<i />',
        },
        MButton: { template: '<button><slot /></button>' },
        MInput: {
          name: 'MInput',
          props: ['modelValue'],
          emits: ['update:modelValue', 'enterKey'],
          template: '<div><slot name="prefix" /></div>',
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MIcon: { template: '<i />' },
      },
    },
  })
  return wrapper
}
const keys = (w) =>
  w
    .findComponent({ name: 'FlotoCrudContainer' })
    .props('columns')
    .map((c) => c.key)
const slotText = (w, k) => w.find(`.slot-${k}`).text()
const modals = (w) => w.findAllComponents({ name: 'FlotoConfirmModal' })

beforeEach(() => {
  vi.clearAllMocks()
  m.modules = []
  m.licenseType = 'named'
  m.enableDisable.mockResolvedValue()
  m.updateSubdomain.mockResolvedValue()
})
afterEach(() => wrapper?.unmount())

describe('columns by licence and modules', () => {
  it.each([
    ['named', ['namedTechnicianCount']],
    ['concurrent', ['concurrentTechnician']],
    ['named_and_concurrent', ['namedTechnicianCount', 'concurrentTechnician']],
    ['unlimited', []],
  ])('%s licence', (type, expected) => {
    m.licenseType = type
    const k = keys(mountView())
    ;['namedTechnicianCount', 'concurrentTechnician'].forEach((c) =>
      expect(k.includes(c)).toBe(expected.includes(c))
    )
  })

  it.each([
    ['asset', ['hardwareAssetCount', 'otherAssetCount']],
    ['cmdb', ['ciCount']],
    ['patch', ['endPointScopeCount']],
  ])('%s module adds its usage columns', (mod, cols) => {
    expect(keys(mountView())).not.toEqual(expect.arrayContaining(cols))
    m.modules = [mod]
    expect(keys(mountView())).toEqual(expect.arrayContaining(cols))
  })

  it('always keeps the subdomain first and actions last', () => {
    const k = keys(mountView())
    expect(k[0]).toBe('subdomain')
    expect(k.at(-1)).toBe('actions')
  })
})

describe('toolbar', () => {
  it('searching sends the typed term to the API on fetch', async () => {
    const w = mountView()
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'acme')
    await flushPromises()
    m.getTenant.mockResolvedValue({ items: [] })
    expect(w.vm.searchTerm).toBe('acme')
    await w.vm.getTenant(20, 40)
    expect(m.getTenant).toHaveBeenCalledWith({ name: 'acme' }, 20, 40)
  })

  it('pressing enter refreshes, and the create button opens the create form', async () => {
    const w = mountView()
    w.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
    expect(m.refresh).toHaveBeenCalledTimes(1)
    await w.find('#create-tenant-btn').trigger('click')
    expect(m.create).toHaveBeenCalled()
  })
})

describe('cell rendering', () => {
  it.each([
    ['userFullName', 'userFullName'],
    ['userEmail', 'userEmail'],
    ['companyName', 'companyName'],
    ['contantNumber', 'contantNumber'],
    ['timezone', 'timezone'],
    ['preferredUrl', 'preferredUrl'],
  ])('%s shows the value or a dash', (slot, field) => {
    expect(slotText(mountView({ [field]: 'val' }), slot)).toBe('val')
    expect(slotText(mountView({}), slot)).toBe('---')
  })

  it.each([
    ['namedTechnicianCount', { usedNamedTechnicianCount: 2, namedTechnicianCount: 5 }, '2 / 5'],
    [
      'concurrentTechnician',
      { usedConcurrentTechnicianCount: 1, concurrentTechnicianCount: 3 },
      '1 / 3',
    ],
    ['hardwareAssetCount', { usedHardwareAssetCount: 4, hardwareAssetCount: 9 }, '4 / 9'],
    ['ciCount', { usedCiCount: 7, ciCount: 8 }, '7 / 8'],
    ['otherAssetCount', { usedOtherAssetCount: 1, otherAssetCount: 2 }, '1 / 2'],
    ['endPointScopeCount', { usedEndpointScopeCount: 6, endPointScopeCount: 10 }, '6 / 10'],
  ])('%s shows used / total, defaulting missing numbers to 0', (slot, data, text) => {
    expect(slotText(mountView(data), slot)).toBe(text)
    expect(slotText(mountView({}), slot)).toBe('0 / 0')
  })

  it('isDefault is translated from the enum', () => {
    expect(slotText(mountView({ isDefault: true }), 'isDefault')).toBe('asset_enum.true')
  })

  it('the form header says create or edit', () => {
    expect(mountView({}).text()).toContain('"value":"create"')
    expect(mountView({ id: 3 }).text()).toContain('"value":"edit"')
  })

  it('the save button reads update for existing tenants and save for new ones', () => {
    expect(mountView({}).text()).toContain('save')
    expect(mountView({ id: 1 }).text()).toContain('update')
  })

  it('the default tenant cannot be switched off', () => {
    const sw = mountView({ id: 1, enabled: true, isDefault: true }).findComponent({
      name: 'MSwitch',
    })
    expect(sw.props()).toMatchObject({ checked: true, disabled: true })
    expect(
      mountView({ id: 2, enabled: false, isDefault: false })
        .findComponent({ name: 'MSwitch' })
        .props('disabled')
    ).toBe(false)
  })
})

describe('enable / disable flow', () => {
  it.each([
    [true, 'enable'],
    [false, 'disable'],
  ])(
    'confirming enabled=%s asks the right question, calls the API and refreshes',
    async (enabled, word) => {
      const w = mountView({ id: 1, enabled: !enabled })
      w.findComponent({ name: 'MSwitch' }).vm.$emit('change', enabled)
      await flushPromises()
      const [modal] = modals(w)
      expect(modal.props('open')).toBe(true)
      expect(modal.text()).toContain(word)

      let done
      m.enableDisable.mockReturnValue(new Promise((r) => (done = r)))
      modal.vm.$emit('confirm')
      await nextTick()
      expect(modal.props('processing')).toBe(true)
      done()
      await flushPromises()
      expect(m.enableDisable).toHaveBeenCalledWith({ id: 1, enabled })
      expect(m.refresh).toHaveBeenCalledTimes(1)
      expect(modal.props('open')).toBe(false)
      expect(modal.props('processing')).toBe(false)
    }
  )

  it('cancel closes without calling the API', async () => {
    const w = mountView({ id: 1 })
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await flushPromises()
    modals(w)[0].vm.$emit('cancel')
    await flushPromises()
    expect(modals(w)[0].props('open')).toBe(false)
    expect(m.enableDisable).not.toHaveBeenCalled()
  })

  it('a failed call neither refreshes nor leaves the modal stuck', async () => {
    m.enableDisable.mockRejectedValue(new Error('x'))
    const w = mountView({ id: 1 })
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await flushPromises()
    await expect(w.vm.handleEnableDisableAction()).rejects.toThrow('x')
    expect(m.refresh).not.toHaveBeenCalled()
    expect(modals(w)[0].props('open')).toBe(false)
    expect(modals(w)[0].props('processing')).toBe(false)
  })
})

describe('subdomain edit flow', () => {
  it('asks for confirmation, then updates and refreshes', async () => {
    const w = mountView({ id: 1, subdomain: 'old' })
    w.findComponent({ name: 'Subdomain' }).vm.$emit('change', 'new')
    await flushPromises()
    const modal = modals(w)[1]
    expect(modal.props('open')).toBe(true)
    modal.vm.$emit('confirm')
    await flushPromises()
    expect(m.updateSubdomain).toHaveBeenCalledWith({ id: 1, subdomain: 'new' })
    expect(m.refresh).toHaveBeenCalledTimes(1)
    expect(modal.props('open')).toBe(false)
  })

  it('cancel keeps the old subdomain', async () => {
    const w = mountView({ id: 1, subdomain: 'old' })
    w.findComponent({ name: 'Subdomain' }).vm.$emit('change', 'new')
    await flushPromises()
    modals(w)[1].vm.$emit('cancel')
    await flushPromises()
    expect(modals(w)[1].props('open')).toBe(false)
    expect(m.updateSubdomain).not.toHaveBeenCalled()
  })

  it('shows the current subdomain as non-deletable', () => {
    const s = mountView({ id: 1, subdomain: 'acme' }).findComponent({ name: 'Subdomain' })
    expect(s.props()).toMatchObject({ modelValue: 'acme', canDelete: false })
  })

  it('a failed update still releases the modal', async () => {
    m.updateSubdomain.mockRejectedValue(new Error('no'))
    const w = mountView({ id: 1, subdomain: 'old' })
    w.findComponent({ name: 'Subdomain' }).vm.$emit('change', 'new')
    await flushPromises()
    await expect(w.vm.handleEditSubdomainAction()).rejects.toThrow('no')
    expect(m.refresh).not.toHaveBeenCalled()
    expect(modals(w)[1].props('open')).toBe(false)
  })
})
