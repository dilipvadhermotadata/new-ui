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
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt:${v}`) }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import LogDownloadFile from '../log-download-file.vue'

const DownloadLink = defineComponent({
  name: 'FlotoDownloadLink',
  props: ['url', 'fileName'],
  setup:
    (p, { slots }) =>
    () =>
      h('div', { class: 'dl', 'data-url': p.url ?? '', 'data-file': p.fileName }, [
        slots.trigger?.({ downloading: false }),
        slots.trigger?.({ downloading: true }),
      ]),
})
const Filter = defineComponent({
  name: 'LogDownloadFilter',
  emits: ['change', 'close', 'update:modelValue'],
  setup: () => () => h('div', { class: 'filter' }),
})
const AllLog = defineComponent({
  name: 'AllLogFile',
  props: ['dateFilter', 'moduleName'],
  setup: (p) => () => h('div', { class: 'all-log' }, JSON.stringify(p.dateFilter)),
})

describe('LogDownloadFile', () => {
  const wrappers = []
  const mountIt = () => {
    const w = mountWithPlugins(LogDownloadFile, {
      global: {
        stubs: {
          FlotoDownloadLink: DownloadLink,
          LogDownloadFilter: Filter,
          AllLogFile: AllLog,
          FlotoExpand: { template: '<div><slot /></div>' },
        },
      },
    })
    wrappers.push(w)
    return w
  }
  const urls = (w) => w.findAll('.dl').map((d) => d.attributes('data-url'))

  beforeEach(() => {
    auth.token = ref('tok')
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('has no download urls without an access token', () => {
    auth.token = ref(undefined)
    expect(urls(mountIt())).toEqual(['', '', ''])
  })

  it('builds undated report, discovery and plugin urls', () => {
    expect(urls(mountIt())).toEqual([
      '/download/report/logfiles?',
      '/download/discovery/logfiles?',
      '/download/plugin/logfiles',
    ])
  })

  it('renders a download label in each trigger and hides the icon while downloading', () => {
    const w = mountIt()
    const link = w.find('.dl')
    expect(link.text()).toContain('download')
    expect(link.findAll('.stub-MIcon')).toHaveLength(1)
  })

  it('uses a distinct zip name per log type', () => {
    const files = mountIt()
      .findAll('.dl')
      .map((d) => d.attributes('data-file'))
    expect(files[0]).toMatch(/^report_server_logs_/)
    expect(files[1]).toMatch(/^discovery_service_logs_/)
    expect(files[2]).toMatch(/^plugin_service_logs_/)
  })

  it('opens the filter and applies the chosen date range to every link', async () => {
    const w = mountIt()
    expect(w.find('.filter').exists()).toBe(false)
    await w.find('button, .stub-MButton').trigger('click')
    expect(w.find('.filter').exists()).toBe(true)
    w.findComponent({ name: 'LogDownloadFilter' }).vm.$emit('change', {
      startDate: 100,
      endDate: 200,
    })
    await w.vm.$nextTick()
    expect(urls(w)[0]).toBe('/download/report/logfiles?startDate=100&endDate=200')
    expect(urls(w)[2]).toBe('/download/plugin/logfiles?startDate=100&endDate=200')
    expect(w.find('.all-log').text()).toContain('"startDate":100')
    expect(w.find('small').text()).toBe('dt:100 - dt:200')
  })

  it('closes the filter on its close event', async () => {
    const w = mountIt()
    await w.find('.stub-MButton').trigger('click')
    w.findComponent({ name: 'LogDownloadFilter' }).vm.$emit('close')
    await w.vm.$nextTick()
    expect(w.find('.filter').exists()).toBe(false)
  })
})
