import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const currentModule = vi.hoisted(() => ({ value: { getName: () => 'ticket' } }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    get currentModule() {
      return currentModule.value
    },
  }),
}))

const tabStub = vi.hoisted(() => (name) => ({
  default: {
    name,
    props: ['modelValue', 'moduleName', 'disabled'],
    emits: ['update:modelValue'],
    template: `<div class="${name}" />`,
  },
}))
vi.mock('../predefined-pii-tab.vue', () => tabStub('PredefinedPiiTab'))
vi.mock('../advance-pii-tab.vue', () => tabStub('AdvancePiiTab'))

import AddPiiDrawer from '../add-pii-drawer.vue'

const validate = vi.fn().mockResolvedValue(true)

const stubs = {
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: ['open', 'width'],
    emits: ['hide'],
    template:
      '<div class="drawer"><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="hide" /></div>',
    setup(props, { emit }) {
      return { hide: () => emit('hide') }
    },
  },
  FlotoForm: {
    name: 'FlotoForm',
    methods: { validate },
    template: '<form><slot /><slot name="submit" /></form>',
  },
  MTab: {
    name: 'MTab',
    props: ['activeKey'],
    emits: ['update:activeKey'],
    template: '<div class="tabs"><slot /></div>',
  },
  MTabPane: {
    name: 'MTabPane',
    template: '<div class="tab-pane"><slot name="tab" /><slot /></div>',
  },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
}

const PREDEFINED = { id: 1, name: 'Email', type: 'predefined' }
const UNTYPED = { id: 2, name: 'Legacy' }
const ADVANCED = { id: 3, name: 'Card', type: 'advanced' }
const ADVANCE_ALT = { id: 4, name: 'IBAN', type: 'advance' }

const mountDrawer = (props = {}) =>
  mount(AddPiiDrawer, { props: { open: true, ...props }, global: { stubs } })

const st = (w) => w.vm.$.setupState
const saveBtn = (w) => w.findAll('button').at(-1)
const cancelBtn = (w) => w.findAll('button')[0]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  validate.mockResolvedValue(true)
  currentModule.value = { getName: () => 'ticket' }
})

describe('AddPiiDrawer — module resolution', () => {
  it('prefers the module named by the parent', () => {
    const w = mountDrawer({ moduleName: 'asset' })
    expect(w.findComponent({ name: 'PredefinedPiiTab' }).props('moduleName')).toBe('asset')
  })

  it('falls back to the module the user is currently in', () => {
    const w = mountDrawer()
    expect(w.findComponent({ name: 'PredefinedPiiTab' }).props('moduleName')).toBe('ticket')
  })

  it('falls back to ai-management when no module is active', () => {
    currentModule.value = null
    const w = mountDrawer()
    expect(w.findComponent({ name: 'PredefinedPiiTab' }).props('moduleName')).toBe('ai-management')
  })
})

describe('AddPiiDrawer — seeding from the model', () => {
  it('splits the incoming entities across the two tabs', () => {
    const w = mountDrawer({ modelValue: [PREDEFINED, ADVANCED] })
    expect(st(w).predefinedEntities).toEqual([PREDEFINED])
    expect(st(w).advanceEntities).toEqual([ADVANCED])
  })

  it('treats an untyped entity as predefined', () => {
    const w = mountDrawer({ modelValue: [UNTYPED] })
    expect(st(w).predefinedEntities).toEqual([UNTYPED])
    expect(st(w).advanceEntities).toEqual([])
  })

  it('accepts both the advance and advanced spellings', () => {
    const w = mountDrawer({ modelValue: [ADVANCED, ADVANCE_ALT] })
    expect(st(w).advanceEntities).toEqual([ADVANCED, ADVANCE_ALT])
  })

  it('deep copies so edits cannot leak back into the parent list', () => {
    const source = [{ id: 1, name: 'Email', type: 'predefined' }]
    const w = mountDrawer({ modelValue: source })
    st(w).predefinedEntities[0].name = 'changed'
    expect(source[0].name).toBe('Email')
  })

  it('tolerates a null model', () => {
    const w = mountDrawer({ modelValue: null })
    expect(st(w).predefinedEntities).toEqual([])
    expect(st(w).advanceEntities).toEqual([])
  })

  it('re-seeds each time the drawer reopens', async () => {
    const w = mountDrawer({ open: false, modelValue: [PREDEFINED] })
    st(w).predefinedEntities = []
    await w.setProps({ open: true })
    expect(st(w).predefinedEntities).toEqual([PREDEFINED])
  })

  it('leaves the working copy alone while the drawer stays closed', async () => {
    const w = mountDrawer({ open: true, modelValue: [PREDEFINED] })
    st(w).predefinedEntities = [{ id: 9, type: 'predefined' }]
    await w.setProps({ open: false })
    expect(st(w).predefinedEntities).toEqual([{ id: 9, type: 'predefined' }])
  })
})

describe('AddPiiDrawer — tabs', () => {
  it('opens on the predefined tab', () => {
    expect(st(mountDrawer()).activeTab).toBe('predefined')
  })

  it('renders both tabs', () => {
    const w = mountDrawer()
    expect(w.findComponent({ name: 'PredefinedPiiTab' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'AdvancePiiTab' }).exists()).toBe(true)
    expect(w.text()).toContain('predefined')
    expect(w.text()).toContain('advance')
  })

  it('records what the predefined tab reports', async () => {
    const w = mountDrawer()
    await w.findComponent({ name: 'PredefinedPiiTab' }).vm.$emit('update:modelValue', [PREDEFINED])
    expect(st(w).predefinedEntities).toEqual([PREDEFINED])
  })

  it('records what the advance tab reports', async () => {
    const w = mountDrawer()
    await w.findComponent({ name: 'AdvancePiiTab' }).vm.$emit('update:modelValue', [ADVANCED])
    expect(st(w).advanceEntities).toEqual([ADVANCED])
  })

  it('passes the disabled flag down to both tabs', () => {
    const w = mountDrawer({ disabled: true })
    expect(w.findComponent({ name: 'PredefinedPiiTab' }).props('disabled')).toBe(true)
    expect(w.findComponent({ name: 'AdvancePiiTab' }).props('disabled')).toBe(true)
  })

  it('follows the tab the user switches to', async () => {
    const w = mountDrawer()
    await w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'advance')
    await nextTick()
    expect(st(w).activeTab).toBe('advance')
  })
})

describe('AddPiiDrawer — saving', () => {
  it('emits both tab selections together', async () => {
    const w = mountDrawer({ modelValue: [PREDEFINED, ADVANCED] })
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(w.emitted('save')[0][0]).toEqual([PREDEFINED, ADVANCED])
    expect(w.emitted('update:modelValue')[0][0]).toEqual([PREDEFINED, ADVANCED])
  })

  it('closes the drawer after saving', async () => {
    const w = mountDrawer()
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(w.emitted('update:open')[0]).toEqual([false])
  })

  it('validates the form before emitting', async () => {
    const w = mountDrawer()
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(validate).toHaveBeenCalled()
  })

  it('emits nothing when validation fails', async () => {
    validate.mockRejectedValue(new Error('invalid'))
    const w = mountDrawer()
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(w.emitted('save')).toBeUndefined()
    expect(w.emitted('update:open')).toBeUndefined()
  })

  it('keeps the ordering predefined-first', async () => {
    const w = mountDrawer()
    st(w).advanceEntities = [ADVANCED]
    st(w).predefinedEntities = [PREDEFINED]
    await nextTick()
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(w.emitted('save')[0][0]).toEqual([PREDEFINED, ADVANCED])
  })

  it('saves an empty selection', async () => {
    const w = mountDrawer({ modelValue: [] })
    await saveBtn(w).trigger('click')
    await nextTick()
    expect(w.emitted('save')[0][0]).toEqual([])
  })

  it('offers no save button in read-only mode', () => {
    const w = mountDrawer({ disabled: true })
    expect(w.findAll('button')).toHaveLength(1)
  })
})

describe('AddPiiDrawer — cancelling', () => {
  it('reports the cancel and closes', async () => {
    const w = mountDrawer()
    await cancelBtn(w).trigger('click')
    // BUG: the button calls handleCancel() and then hide(), and hide() re-enters
    // handleCancel through the drawer's own @hide — so cancel fires twice.
    // Pinned exactly so the fix turns this red on purpose.
    expect(w.emitted('cancel')).toHaveLength(2)
    expect(w.emitted('update:open')).toEqual([[false], [false]])
  })

  it('discards the working copy without emitting a save', async () => {
    const w = mountDrawer({ modelValue: [PREDEFINED] })
    st(w).predefinedEntities = []
    await cancelBtn(w).trigger('click')
    expect(w.emitted('save')).toBeUndefined()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('cancels when the drawer is dismissed from its own chrome', async () => {
    const w = mountDrawer()
    await w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('stays cancellable in read-only mode', async () => {
    const w = mountDrawer({ disabled: true })
    await cancelBtn(w).trigger('click')
    expect(w.emitted('cancel')).toHaveLength(2)
  })
})
