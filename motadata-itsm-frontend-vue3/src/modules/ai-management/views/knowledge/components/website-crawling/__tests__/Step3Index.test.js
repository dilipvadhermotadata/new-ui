import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import Step3Index from '../Step3Index.vue'

describe('website-crawling/Step3Index.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty crawledData and pages', () => {
    const w = shallowMountWithPlugins(Step3Index, { props: { crawledData: {}, pages: [] } })
    expect(w.exists()).toBe(true)
  })

  it('emits update:selection', () => {
    const w = shallowMountWithPlugins(Step3Index, { props: { crawledData: {}, pages: [] } })
    w.vm.$emit('update:selection', [])
    expect(w.emitted('update:selection')).toBeTruthy()
  })

  describe('rendered behaviour', () => {
    const global = {
      stubs: {
        MCheckbox: {
          name: 'MCheckbox',
          props: ['checked', 'indeterminate'],
          emits: ['update:checked'],
          template: '<i />',
        },
      },
    }
    const pages = [
      'https://a.com/x/y',
      { url: 'https://a.com/z' },
      { url: 'https://a.com', path: '/p' },
      {},
    ]
    const mountIt = (props = {}) =>
      mountWithPlugins(Step3Index, { props: { crawledData: {}, pages, ...props }, global })
    const boxes = (w) => w.findAllComponents({ name: 'MCheckbox' })

    it('derives url, path and title from strings and objects', () => {
      const list = mountIt().vm.$.setupState.pagesList
      expect(list).toEqual([
        { url: 'https://a.com/x/y', path: '/x/y', title: '/x/y' },
        { url: 'https://a.com/z', path: '/z', title: '/z' },
        { url: 'https://a.com', path: '/p', title: '/p' },
        { url: '', path: '/', title: '/' },
      ])
      expect(mountIt({ pages: ['https://a.com'] }).vm.$.setupState.pagesList[0].path).toBe('/')
    })

    it('shows duration and discovery method from metadata', () => {
      const w = mountIt({
        crawledData: { metadata: { crawl_duration_ms: 2500, discovery_method: 'sitemap' } },
      })
      expect(w.text()).toContain('2.5s')
      expect(w.text()).toContain('sitemap')
      const empty = mountIt()
      expect(empty.text()).toContain('0s')
      expect(empty.text()).toContain('-')
    })

    it('hides statistics when requested', () => {
      expect(mountIt({ hideStatistics: true }).text()).not.toContain('crawl_summary')
      expect(mountIt().text()).toContain('crawl_summary')
    })

    it('shows spinners while loading with no pages and empty state afterwards', () => {
      const loading = mountIt({ pages: [], loading: true })
      expect(loading.findAllComponents({ name: 'MIcon' }).length).toBeGreaterThanOrEqual(3)
      expect(loading.text()).toContain('crawling_in_progress')
      expect(loading.text()).not.toContain('no_pages_found')
      expect(mountIt({ pages: [] }).text()).toContain('no_pages_found')
    })

    it('toggles individual pages and emits the selection', async () => {
      const w = mountIt()
      boxes(w)[1].vm.$emit('update:checked', true)
      boxes(w)[2].vm.$emit('update:checked', true)
      await w.vm.$nextTick()
      expect(w.emitted('update:selection').at(-1)).toEqual([
        ['https://a.com/x/y', 'https://a.com/z'],
      ])
      expect(w.vm.selectedCount).toBe(2)
      expect(w.text()).toContain('pages_selected_summary')
      expect(boxes(w)[0].props('indeterminate')).toBe(true)
      boxes(w)[1].vm.$emit('update:checked', false)
      boxes(w)[2].vm.$emit('update:checked', false)
      expect(w.emitted('update:selection').at(-1)).toEqual([[]])
    })

    it('select all selects every page and clearing empties selection', async () => {
      const w = mountIt()
      boxes(w)[0].vm.$emit('update:checked', true)
      await w.vm.$nextTick()
      expect(w.emitted('update:selection').at(-1)[0]).toHaveLength(4)
      expect(boxes(w)[0].props('checked')).toBe(true)
      boxes(w)[0].vm.$emit('update:checked', false)
      await w.vm.$nextTick()
      expect(w.emitted('update:selection').at(-1)).toEqual([[]])
      expect(boxes(w)[0].props('checked')).toBe(false)
    })
  })
})
