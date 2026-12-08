import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { ctl } = vi.hoisted(() => ({
  ctl: {
    available: null,
    findStatus: null,
    fetch: null,
    get: null,
    update: null,
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.available }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ requestFindStatus: ctl.findStatus }),
  useStatusMethods: () => ({ fetch: (...a) => ctl.fetch(...a) }),
}))
vi.mock('../../api/data-archive-api', () => ({
  getAutoArchiveApi: (...a) => ctl.get(...a),
  updateAutoArchiveApi: (...a) => ctl.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import AutoArchive from '../auto-archive.vue'

const Form = defineComponent({
  name: 'AutoArchiveForm',
  props: ['formData', 'resetForm', 'statusOptions', 'moduleName'],
  setup: () => () => h('div', { class: 'form' }),
})
const Item = defineComponent({
  name: 'AutoArchiveItem',
  props: ['requestArchive', 'statusOptions', 'moduleName'],
  setup: () => () => h('div', { class: 'item' }),
})

describe('AutoArchive', () => {
  const wrappers = []
  const mountIt = async (moduleName = 'request', options = {}) => {
    const w = mountWithPlugins(AutoArchive, {
      props: { moduleName },
      ...options,
      global: {
        stubs: {
          AutoArchiveForm: Form,
          AutoArchiveItem: Item,
          FlotoDrawerForm: slotStub('FlotoDrawerForm', {
            slotProps: { actions: { submit: () => {}, hide: () => {} } },
          }),
          MTooltip: slotStub('MTooltip'),
        },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.useFakeTimers()
    ctl.available = ref(['request', 'project'])
    ctl.findStatus = ref((k) => ({ id: 9, text: k }))
    ctl.fetch = vi.fn()
    ctl.get = vi.fn().mockResolvedValue({ id: 3, model: 'request', status: true })
    ctl.update = vi.fn()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  it('fetches statuses and the archive config for a licensed module', async () => {
    const w = await mountIt('request')
    expect(ctl.fetch).toHaveBeenCalledWith('request')
    expect(ctl.get).toHaveBeenCalledWith('request')
    expect(w.findComponent(Item).props('requestArchive')).toEqual({
      id: 3,
      model: 'request',
      status: true,
    })
  })

  it('skips the status fetch for the project module', async () => {
    await mountIt('project')
    expect(ctl.fetch).not.toHaveBeenCalled()
    expect(ctl.get).toHaveBeenCalledWith('project')
  })

  it('does not fetch for an unlicensed module', async () => {
    await mountIt('asset')
    expect(ctl.get).not.toHaveBeenCalled()
  })

  it('does not fetch when no license modules are loaded', async () => {
    ctl.available = ref(undefined)
    await mountIt('request')
    expect(ctl.get).not.toHaveBeenCalled()
  })

  it('offers numeric Any plus the closed status for ticket-like modules', async () => {
    const w = await mountIt('request')
    const opts = w.findComponent(Form).props('statusOptions')
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ id: -1, value: -1 })
    expect(opts[1]).toEqual({ id: 9, text: 'closed' })
  })

  it('omits the closed status when the lookup finds none', async () => {
    ctl.findStatus = ref(() => undefined)
    const w = await mountIt('request')
    expect(w.findComponent(Form).props('statusOptions')).toHaveLength(1)
  })

  it('omits the closed status when the module has no status lookup', async () => {
    ctl.available = ref(['sla'])
    const w = await mountIt('sla')
    expect(
      w
        .findComponent(Form)
        .props('statusOptions')
        .map((o) => o.id)
    ).toEqual([-1])
  })

  it('uses the string any option and project closed status for projects', async () => {
    const w = await mountIt('project')
    const ids = w
      .findComponent(Form)
      .props('statusOptions')
      .map((o) => o.id)
    expect(ids).toEqual(['any', 'closed'])
  })

  it('opens the drawer 400ms after the edit link is clicked', async () => {
    const w = await mountIt()
    w.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('cancel closes the drawer and restores unsaved edits', async () => {
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent(Form).props('resetForm')({ id: 3, status: false })
    expect(w.vm.$.setupState.formData).toEqual({ id: 3, status: false })
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({ id: 3, model: 'request', status: true })
  })

  it('submit saves the form, closes the drawer and shows the saved config', async () => {
    ctl.update.mockResolvedValue({ id: 3, status: false })
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(ctl.update).toHaveBeenCalledWith({ id: 3, model: 'request', status: true })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.findComponent(Item).props('requestArchive')).toEqual({ id: 3, status: false })
  })

  it('keeps the drawer open and clears processing when save fails', async () => {
    ctl.update.mockRejectedValue(new Error('x'))
    const w = await mountIt('request')
    w.vm.$.setupState.isDrawerOpen = true
    const p = w.vm.$.setupState.handleRequestArchive().catch((e) => e)
    await flushPromises()
    expect(await p).toBeInstanceOf(Error)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('refetches when the module prop changes to another licensed module', async () => {
    const w = await mountIt('request')
    await w.setProps({ moduleName: 'project' })
    expect(ctl.get).toHaveBeenLastCalledWith('project')
  })

  it('renders the edit tooltip label and drawer header', async () => {
    const w = await mountIt('request')
    expect(w.text()).toContain('edit_value_archive')
    expect(w.text()).toContain('save')
  })
})
