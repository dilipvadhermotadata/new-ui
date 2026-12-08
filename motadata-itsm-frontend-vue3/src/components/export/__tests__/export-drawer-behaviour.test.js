import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o?.name ? `${k}:${o.name}` : k), tc: (k) => k }),
}))

const ctl = vi.hoisted(() => ({ rtl: null, password: null }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.rtl = ref(false)
  return { useAuthComputed: () => ({ isRtl: ctl.rtl }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.password = ref('')
  return { usePreferenceComputed: () => ({ attachmentPassword: ctl.password }) }
})

const notify = vi.hoisted(() => ({ errorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({ useNotifications: () => notify }))
const ticketApi = vi.hoisted(() => ({ getExportAvailableColumnsApi: vi.fn() }))
vi.mock('@/modules/ticket/ticket-api', () => ticketApi)

const { drawerStub, listStub, formatStub, passwordStub, hide, submit } = await vi.hoisted(
  async () => {
    const { defineComponent, h } = await import('vue')
    const hide = vi.fn()
    const submit = vi.fn()
    const mkProps = (name, props, emits, cls) =>
      defineComponent({
        name,
        props,
        emits,
        setup:
          (_, { slots }) =>
          () =>
            h(
              'div',
              { class: cls },
              Object.values(slots).map((s) => s({ hide, submit }))
            ),
      })
    return {
      hide,
      submit,
      drawerStub: mkProps(
        'FlotoDrawerForm',
        ['open', 'width', 'scrolledContent'],
        ['cancel', 'show', 'submit'],
        'drawer'
      ),
      listStub: defineComponent({
        name: 'ColumnSelectionList',
        props: ['modelValue', 'columns', 'allColumns', 'query', 'collapsibleColumnSelection'],
        emits: ['update:modelValue'],
        setup: () => () => h('div', { class: 'cols' }),
      }),
      formatStub: defineComponent({
        name: 'ExportFormat',
        props: ['value', 'options'],
        emits: ['change'],
        setup: () => () => h('div', { class: 'fmt' }),
      }),
      passwordStub: defineComponent({
        name: 'PasswordInput',
        props: ['modelValue', 'rules', 'label'],
        emits: ['update:modelValue'],
        setup: () => () => h('div', { class: 'pw' }),
      }),
    }
  }
)
vi.mock('@/components/crud/_base-drawer-form.vue', () => ({
  __esModule: true,
  default: drawerStub,
}))
vi.mock('@/modules/reports/components/form-components/column-selection-list.vue', () => ({
  __esModule: true,
  default: listStub,
}))
vi.mock('@/components/export-format.vue', () => ({ __esModule: true, default: formatStub }))
vi.mock('@/components/password-input.vue', () => ({ __esModule: true, default: passwordStub }))

import ExportDrawer from '../export-drawer.vue'

const COLUMNS = [
  { key: 'a.name', text: 'Name', groupName: 'g1' },
  { key: 'subject', text: 'Subject', groupName: 'g1' },
  { key: 'b.owner', text: 'Owner', groupName: 'g2' },
  { key: 'trailing.', text: 'Bad', groupName: 'g2' },
]

let wrappers = []
let created
const createFn = vi.fn()
const mountIt = (props = {}) => {
  const wrapper = mount(ExportDrawer, {
    props: { moduleName: 'request', createFn, ...props },
    global: { stubs: { FlotoDrawerForm: drawerStub } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const state = (w) => w.vm.$.setupState
const drawer = (w) => w.findComponent(drawerStub)

beforeEach(() => {
  vi.clearAllMocks()
  created = []
  ctl.rtl.value = false
  ctl.password.value = ''
  createFn.mockImplementation(async (d) => {
    created.push(JSON.parse(JSON.stringify(d)))
  })
  ticketApi.getExportAvailableColumnsApi.mockResolvedValue({ exportColumns: COLUMNS })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.restoreAllMocks()
})

describe('opening and loading columns', () => {
  it('the default trigger opens the drawer and announces it', async () => {
    const w = mountIt()
    expect(drawer(w).props('open')).toBe(false)
    await w.find('.stub-MButton').trigger('click')
    await flushPromises()
    expect(drawer(w).props('open')).toBe(true)
    expect(w.emitted('update:open').at(-1)).toEqual([true])
    expect(ticketApi.getExportAvailableColumnsApi).toHaveBeenCalledWith('request', {})
  })

  it('exposes open() to a host trigger slot', async () => {
    const w = mount(ExportDrawer, {
      props: { moduleName: 'request', createFn },
      global: { stubs: { FlotoDrawerForm: drawerStub } },
      slots: { trigger: ({ open }) => h('button', { class: 'host', onClick: open }) },
    })
    wrappers.push(w)
    await w.find('.host').trigger('click')
    expect(drawer(w).props('open')).toBe(true)
  })

  it('follows the open prop, loading columns when it turns on', async () => {
    const w = mountIt({ open: false })
    await w.setProps({ open: true })
    await flushPromises()
    expect(drawer(w).props('open')).toBe(true)
    expect(ticketApi.getExportAvailableColumnsApi).toHaveBeenCalled()
    await w.setProps({ open: false })
    expect(drawer(w).props('open')).toBe(false)
    expect(w.emitted('update:open').at(-1)).toEqual([false])
  })

  it('loads on the drawer show event too', async () => {
    const w = mountIt()
    drawer(w).vm.$emit('show')
    await flushPromises()
    expect(ticketApi.getExportAvailableColumnsApi).toHaveBeenCalledTimes(1)
  })

  it('uses a custom loader with the module and extra params', async () => {
    const supportedDataFn = vi.fn().mockResolvedValue({ exportColumns: [{ key: 'x', text: 'X' }] })
    const w = mountIt({ supportedDataFn, additionalParams: { id: 4 }, open: true })
    await flushPromises()
    expect(supportedDataFn).toHaveBeenCalledWith('request', { id: 4 })
    expect(ticketApi.getExportAvailableColumnsApi).not.toHaveBeenCalled()
    expect(w.findComponent(listStub).props('columns')).toEqual([{ key: 'x', text: 'X' }])
  })

  it.each([
    ['no response', undefined],
    ['non-array columns', { exportColumns: 'nope' }],
  ])('treats %s as no columns', async (_n, response) => {
    ticketApi.getExportAvailableColumnsApi.mockResolvedValue(response)
    const w = mountIt({ open: true })
    await flushPromises()
    expect(state(w).availableColumns).toEqual([])
    expect(state(w).loading).toBe(false)
  })

  it('survives a failed load and stops loading', async () => {
    ticketApi.getExportAvailableColumnsApi.mockRejectedValue(new Error('x'))
    const w = mountIt({ open: true })
    await flushPromises()
    expect(state(w).availableColumns).toEqual([])
    expect(state(w).loading).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it('preselects default columns by the last path segment', async () => {
    const w = mountIt({ open: true, defaultSelectedColumns: ['name', 'subject'] })
    await flushPromises()
    expect(w.findComponent(listStub).props('modelValue')).toEqual(['a.name', 'subject'])
  })

  it('titles the drawer from the title prop, else the module', () => {
    expect(mountIt({ title: 'my_title' }).text()).toContain('export_name:my_title')
    expect(mountIt().text()).toContain('export_name:request')
  })
})

describe('format and password', () => {
  it('offers CSV and Excel, plus PDF only when allowed', () => {
    expect(
      mountIt()
        .findComponent(formatStub)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['csv', 'excel'])
    expect(
      mountIt({ allowPdf: true })
        .findComponent(formatStub)
        .props('options')
        .map((o) => o.value)
    ).toEqual(['csv', 'excel', 'pdf'])
  })

  it('password protection is not offered for CSV', () => {
    expect(mountIt().find('[id="enabled-switch"]').exists()).toBe(false)
    expect(mountIt().findComponent(passwordStub).exists()).toBe(false)
  })

  it.each(['excel', 'pdf'])(
    '%s shows the protection switch, and the password field once enabled',
    async (format) => {
      const w = mountIt({ allowPdf: true })
      w.findComponent(formatStub).vm.$emit('change', format)
      await flushPromises()
      expect(w.findComponent(passwordStub).exists()).toBe(false)
      w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      await flushPromises()
      expect(w.findComponent(passwordStub).exists()).toBe(true)
      expect(w.findComponent(passwordStub).props('rules')).toEqual({ required: true })
    }
  )

  it('a stored organisation password makes the field optional and shows the hint', async () => {
    ctl.password.value = 'org-secret'
    const w = mountIt()
    w.findComponent(formatStub).vm.$emit('change', 'excel')
    await flushPromises()
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await flushPromises()
    expect(w.findComponent(passwordStub).props('rules')).toEqual({ required: false })
    expect(w.text()).toContain('attachment_password_info')
  })

  it('switching back to CSV hides the protection controls', async () => {
    const w = mountIt()
    w.findComponent(formatStub).vm.$emit('change', 'excel')
    await flushPromises()
    w.findComponent(formatStub).vm.$emit('change', 'csv')
    await flushPromises()
    expect(w.findComponent({ name: 'MSwitch' }).exists()).toBe(false)
  })

  it('sends the chosen format and password with the export', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    w.findComponent(formatStub).vm.$emit('change', 'excel')
    await flushPromises()
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await flushPromises()
    await emitModel(w, passwordStub, 'pw')
    state(w).data = { ...state(w).data, columns: ['subject'] }
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(created[0]).toMatchObject({
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'pw',
      columns: ['subject'],
    })
  })
})

describe('column selection', () => {
  it('select-all skips keys that end in a dot and picks the rest and clears again', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    w.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    await flushPromises()
    expect(w.findComponent(listStub).props('modelValue')).toEqual(['a.name', 'subject', 'b.owner'])
    w.findComponent({ name: 'MCheckbox' }).vm.$emit('change', false)
    await flushPromises()
    expect(w.findComponent(listStub).props('modelValue')).toEqual([])
  })

  it('the list receives the search query and writes selections back', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    await emitModel(w, 'MInput', 'sub')
    const list = w.findComponent(listStub)
    expect(list.props('query')).toBe('sub')
    list.vm.$emit('update:modelValue', ['subject'])
    await flushPromises()
    expect(state(w).data.columns).toEqual(['subject'])
  })

  it('groups columns into collapsible panels and filters them by the search', async () => {
    const w = mountIt({ open: true, collapsibleColumnSelection: true })
    await flushPromises()
    expect(w.findAllComponents({ name: 'MCollapsePanel' })).toHaveLength(2)
    expect(w.findAllComponents(listStub)).toHaveLength(2)
    expect(w.findAllComponents(listStub)[0].props('allColumns')).toEqual(COLUMNS)
    w.findAllComponents(listStub)[1].vm.$emit('update:modelValue', ['b.owner'])
    await flushPromises()
    expect(state(w).data.columns).toEqual(['b.owner'])
    await emitModel(w, 'MInput', 'owner')
    expect(Object.keys(state(w).columnGroups)).toEqual(['g2'])
  })

  it('renders no panels when there are no columns', async () => {
    ticketApi.getExportAvailableColumnsApi.mockResolvedValue({ exportColumns: [] })
    const w = mountIt({ open: true, collapsibleColumnSelection: true })
    await flushPromises()
    expect(w.findComponent({ name: 'MCollapse' }).exists()).toBe(false)
  })

  it('flat selection has no groups', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    expect(state(w).columnGroups).toEqual({})
  })
})

describe('recipients', () => {
  it('asks for e-mail addresses only when requested, and sends them', async () => {
    expect(mountIt().findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(false)
    const w = mountIt({ takeEmails: true, open: true })
    await flushPromises()
    await emitModel(w, 'FlotoTagsPicker', ['a@b.c'])
    state(w).data = { ...state(w).data, columns: ['subject'] }
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(created[0].emails).toEqual(['a@b.c'])
  })
})

describe('exporting', () => {
  it('refuses to export with no columns and says why', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(createFn).not.toHaveBeenCalled()
    expect(notify.errorNotification).toHaveBeenCalledWith({
      message: 'error',
      description: 'expoert_data_validation_message',
    })
  })

  it('exports, then closes and resets the form', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    state(w).data = { ...state(w).data, columns: ['subject'], exportFormat: 'excel' }
    await emitModel(w, 'MInput', 'q')
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(created).toHaveLength(1)
    expect(state(w).data).toEqual({
      exportFormat: 'csv',
      columns: [],
      enabled: false,
      protectedPassword: '',
      emails: [],
    })
    expect(state(w).query).toBe('')
    expect(drawer(w).props('open')).toBe(false)
    expect(w.emitted('update:open').at(-1)).toEqual([false])
    expect(state(w).processing).toBe(false)
  })

  it('stays open and stops processing when the export fails', async () => {
    createFn.mockRejectedValue(new Error('server'))
    const w = mountIt({ open: true })
    await flushPromises()
    state(w).data = { ...state(w).data, columns: ['subject'] }
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(state(w).processing).toBe(false)
    expect(drawer(w).props('open')).toBe(true)
    expect(console.error).toHaveBeenCalled()
  })

  it('cancel discards choices and closes', async () => {
    const w = mountIt({ open: true })
    await flushPromises()
    state(w).data = { ...state(w).data, columns: ['subject'] }
    drawer(w).vm.$emit('cancel')
    await flushPromises()
    expect(state(w).data.columns).toEqual([])
    expect(drawer(w).props('open')).toBe(false)
  })

  it('footer buttons submit and hide the drawer', async () => {
    const w = mountIt()
    await w.find('#export-btn').trigger('click')
    await w.find('#cancel-btn').trigger('click')
    expect(submit).toHaveBeenCalled()
    expect(hide).toHaveBeenCalled()
  })
})
