import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'

const { auth } = vi.hoisted(() => ({ auth: { token: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: auth.token }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AllLogFile from '../all-log-file.vue'

const DownloadLink = defineComponent({
  name: 'FlotoDownloadLink',
  props: ['url', 'fileName'],
  setup:
    (p, { slots }) =>
    () =>
      h('div', { class: 'dl', 'data-url': p.url ?? '', 'data-file': p.fileName }, [
        slots.trigger?.({ downloading: false }),
      ]),
})
const Checkbox = defineComponent({
  name: 'MCheckbox',
  setup:
    (_, { slots }) =>
    () =>
      h('label', slots.default?.()),
})
const Group = defineComponent({
  name: 'MCheckboxGroup',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', slots.default?.()),
})

describe('AllLogFile download url', () => {
  const wrappers = []
  const mountIt = (props = {}) => {
    const w = mountWithPlugins(AllLogFile, {
      props,
      global: {
        stubs: { FlotoDownloadLink: DownloadLink, MCheckbox: Checkbox, MCheckboxGroup: Group },
      },
    })
    wrappers.push(w)
    return w
  }
  const url = (w) => w.find('.dl').attributes('data-url')

  beforeEach(() => {
    auth.token = ref('tok')
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('has no url without an access token', () => {
    auth.token = ref('')
    expect(url(mountIt())).toBe('')
  })

  it('renders every module as a checkbox plus the select-all one', () => {
    const w = mountIt()
    expect(w.findAll('label')).toHaveLength(25)
  })

  it('uses the module name prop in the path', () => {
    expect(url(mountIt({ moduleName: 'report' }))).toBe('/download/report/logfiles?dummy=true')
  })

  it.each([
    [[], { startDate: 0, endDate: 0 }, '/download/main-server/logfiles?dummy=true'],
    [
      ['admin'],
      { startDate: 0, endDate: 0 },
      '/download/main-server/logfiles?dummy=true&prx=admin',
    ],
    [
      ['admin', 'nsq', 'audit'],
      { startDate: 0, endDate: 0 },
      '/download/main-server/logfiles?dummy=true&prx=admin&prx=nsq&prx=audit',
    ],
    [
      ['email'],
      { startDate: 10, endDate: 20 },
      '/download/main-server/logfiles?dummy=true&prx=email&startDate=10&endDate=20',
    ],
    [
      [],
      { startDate: 10, endDate: 20 },
      '/download/main-server/logfiles?dummy=true&startDate=10&endDate=20',
    ],
    [[], { startDate: 10, endDate: 0 }, '/download/main-server/logfiles?dummy=true'],
    [[], { startDate: 0, endDate: 20 }, '/download/main-server/logfiles?dummy=true'],
  ])('modules %j with dates %j builds %s', async (modules, dateFilter, expected) => {
    const w = mountIt({ dateFilter })
    w.findComponent({ name: 'MCheckboxGroup' }).vm.$emit('update:modelValue', modules)
    await w.vm.$nextTick()
    expect(url(w)).toBe(expected)
  })

  it('select all ticks every module and drops the prx filter', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.selectedModules).toHaveLength(24)
    expect(w.vm.$.setupState.selectedAll).toBe(true)
    expect(url(w)).toBe('/download/main-server/logfiles?dummy=true')
  })

  it('unticking select all clears the modules', async () => {
    const w = mountIt()
    const all = w.findComponent({ name: 'MCheckbox' })
    all.vm.$emit('change', true)
    await w.vm.$nextTick()
    all.vm.$emit('change', false)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.selectedModules).toEqual([])
    expect(w.vm.$.setupState.selectedAll).toBe(false)
  })

  it('deselecting one module after select-all clears select-all', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    w.vm.$.setupState.selectedModules = w.vm.$.setupState.selectedModules.slice(1)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.selectedAll).toBe(false)
  })

  it('names the zip with the main_server_logs prefix', () => {
    expect(mountIt().find('.dl').attributes('data-file')).toMatch(/^main_server_logs_.*\.zip$/)
  })
})
