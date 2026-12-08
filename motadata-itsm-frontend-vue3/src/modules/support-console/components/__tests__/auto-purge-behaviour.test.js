import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { ctl } = vi.hoisted(() => ({ ctl: { available: null, get: null, update: null } }))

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
vi.mock('../../api/data-archive-api', () => ({
  getAutoPurgeApi: (...a) => ctl.get(...a),
  updateAutoPurgeApi: (...a) => ctl.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import AutoPurge from '../auto-purge.vue'

const Form = defineComponent({
  name: 'AutoPurgeForm',
  props: ['formData'],
  setup: () => () => h('div'),
})
const Item = defineComponent({
  name: 'AutoPurgeItem',
  props: ['requestPurge'],
  setup: () => () => h('div'),
})

describe('AutoPurge', () => {
  const wrappers = []
  const mountIt = async (moduleName = 'request') => {
    const w = mountWithPlugins(AutoPurge, {
      props: { moduleName },
      global: {
        stubs: {
          AutoPurgeForm: Form,
          AutoPurgeItem: Item,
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
    ctl.available = ref(['request'])
    ctl.get = vi.fn().mockResolvedValue({ id: 1, status: true })
    ctl.update = vi.fn()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  it('loads the purge rules for a licensed module', async () => {
    const w = await mountIt('request')
    expect(ctl.get).toHaveBeenCalledWith('request')
    expect(w.findComponent(Item).props('requestPurge')).toEqual({ id: 1, status: true })
    expect(w.findComponent(Form).props('formData')).toEqual({ id: 1, status: true })
  })

  it.each(['email', 'email_incoming_admin_audit', 'email_outgoing_admin_audit'])(
    'treats %s as licensed whenever request is licensed',
    async (name) => {
      await mountIt(name)
      expect(ctl.get).toHaveBeenCalledWith(name)
    }
  )

  it('does not add the email modules without a request license', async () => {
    ctl.available = ref(['asset'])
    await mountIt('email')
    expect(ctl.get).not.toHaveBeenCalled()
  })

  it('does not fetch an unlicensed module or with no license data', async () => {
    await mountIt('asset')
    ctl.available = ref(undefined)
    await mountIt('request')
    expect(ctl.get).not.toHaveBeenCalled()
  })

  it('keeps already-listed email modules from being added twice', async () => {
    ctl.available = ref([
      'request',
      'email',
      'email_incoming_admin_audit',
      'email_outgoing_admin_audit',
    ])
    const w = await mountIt('email')
    expect(w.vm.$.setupState.dataPurgeSupportedLicense).toHaveLength(4)
  })

  it('opens the drawer 400ms after the edit link click', async () => {
    const w = await mountIt()
    w.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('cancel closes the drawer and discards edits', async () => {
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.formData = { id: 1, status: false }
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({ id: 1, status: true })
  })

  it('submit patches the rules and refreshes the summary', async () => {
    ctl.update.mockResolvedValue({ id: 1, status: false })
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(ctl.update).toHaveBeenCalledWith({ id: 1, status: true })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.findComponent(Item).props('requestPurge')).toEqual({ id: 1, status: false })
  })

  it('keeps the drawer open and stops processing when save fails', async () => {
    ctl.update.mockRejectedValue(new Error('x'))
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    const p = w.vm.$.setupState.handleRequestPurge().catch((e) => e)
    await flushPromises()
    expect(await p).toBeInstanceOf(Error)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('refetches when the module prop changes', async () => {
    const w = await mountIt('request')
    await w.setProps({ moduleName: 'email' })
    expect(ctl.get).toHaveBeenLastCalledWith('email')
  })
})
