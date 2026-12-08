import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-content-loader.test.js covers the loading toggle; the eleven skeleton
// variants are the branches it never reaches.

// the real store is a reactive Pinia store — a plain Set would never
// re-trigger the isLoading computed
const loadingState = vi.hoisted(() => ({ active: null }))
vi.mock('@/state/loading/module', async () => {
  const { reactive } = await import('vue')
  loadingState.active = reactive(new Set())
  return {
    useLoadingStore: () => ({
      start: (n) => loadingState.active.add(n),
      end: (n) => loadingState.active.delete(n),
      isLoading: (n) => loadingState.active.has(n),
    }),
  }
})

let nextId = 0
vi.mock('@utils/id', () => ({ generateId: () => `loader-${++nextId}` }))

import ContentLoader from '../_base-content-loader.vue'

const SKELETONS = [
  ['detail', 'FlotoDetailSkeleton'],
  ['detail-v2', 'FlotoDetailV2Skeleton'],
  ['table', 'FlotoTableSkeleton'],
  ['chart', 'FlotoChartSkeleton'],
  ['kpi', 'FlotoKpiSkeleton'],
  ['form', 'FlotoFormSkeleton'],
  ['list', 'FlotoListSkeleton'],
  ['profile-form', 'FlotoProfileFormSkeleton'],
  ['card', 'FlotoCardSkeleton'],
  ['audit', 'FlotoAuditSkeleton'],
  ['workflow', 'FlotoWorkflowSkeleton'],
  ['admin-shell', 'FlotoAdminShellSkeleton'],
]

const stubs = Object.fromEntries(
  [...SKELETONS.map(([, c]) => c), 'FlotoDefaultSkeleton'].map((name) => [
    name,
    { name, template: `<div class="${name}" />` },
  ])
)

const mountLoader = (props = {}, slots = {}) =>
  mount(ContentLoader, { props: { loading: true, ...props }, slots, global: { stubs } })

beforeEach(() => {
  loadingState.active.clear()
  nextId = 0
})

describe('FlotoContentLoader — skeleton selection', () => {
  it.each(SKELETONS)('renders the %s skeleton', (skeleton, component) => {
    const w = mountLoader({ skeleton })
    expect(w.findComponent({ name: component }).exists()).toBe(true)
  })

  it('renders exactly one skeleton at a time', () => {
    const w = mountLoader({ skeleton: 'table' })
    expect(w.findComponent({ name: 'FlotoDetailSkeleton' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoDefaultSkeleton' }).exists()).toBe(false)
  })

  it('falls back to the default skeleton when none is named', () => {
    expect(mountLoader().findComponent({ name: 'FlotoDefaultSkeleton' }).exists()).toBe(true)
  })

  it('falls back to the default skeleton for an unknown name', () => {
    const w = mountLoader({ skeleton: 'not-a-skeleton' })
    expect(w.findComponent({ name: 'FlotoDefaultSkeleton' }).exists()).toBe(true)
  })

  it('lets a parent replace the whole waiting state', () => {
    const w = mountLoader({ skeleton: 'table' }, { waiting: '<p class="mine">loading…</p>' })
    expect(w.find('.mine').exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(false)
  })
})

describe('FlotoContentLoader — loading toggle', () => {
  it('shows the skeleton, not the content, while loading', () => {
    const w = mountLoader({ loading: true }, { default: '<p class="content">done</p>' })
    expect(w.find('.content').exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoDefaultSkeleton' }).exists()).toBe(true)
  })

  it('shows the content once loading ends', async () => {
    const w = mountLoader({ loading: true }, { default: '<p class="content">done</p>' })
    await w.setProps({ loading: false })
    await nextTick()
    expect(w.find('.content').exists()).toBe(true)
  })

  it('fades the content in rather than snapping it', async () => {
    const w = mountLoader({ loading: false }, { default: '<p />' })
    await nextTick()
    expect(w.find('.content-fade-in').exists()).toBe(true)
  })

  it('registers and releases its own loading key', async () => {
    const w = mountLoader({ loading: true })
    expect(loadingState.active.has('loader-1')).toBe(true)
    await w.setProps({ loading: false })
    expect(loadingState.active.has('loader-1')).toBe(false)
  })

  it('gives each instance its own key so two loaders do not fight', () => {
    mountLoader({ loading: true })
    mountLoader({ loading: true })
    expect(loadingState.active.size).toBe(2)
  })

  it('starts settled when mounted with loading false', async () => {
    mountLoader({ loading: false })
    await nextTick()
    expect(loadingState.active.size).toBe(0)
  })
})

describe('FlotoContentLoader — pass-through', () => {
  it('applies extra classes in both states', async () => {
    const w = mountLoader({ loading: true, classes: 'my-class' })
    expect(w.find('.my-class').exists()).toBe(true)
    await w.setProps({ loading: false })
    await nextTick()
    expect(w.find('.my-class').exists()).toBe(true)
  })

  it('forwards unrecognised attributes onto the wrapper', () => {
    const w = mount(ContentLoader, {
      props: { loading: true },
      attrs: { 'data-testid': 'loader' },
      global: { stubs },
    })
    expect(w.attributes('data-testid')).toBe('loader')
  })
})
