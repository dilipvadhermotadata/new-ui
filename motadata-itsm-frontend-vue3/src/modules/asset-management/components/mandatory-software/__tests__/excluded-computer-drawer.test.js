import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchComputerAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'hardware' },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, q) => q),
}))

vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['fetchFn'],
    emits: ['selection-change'],
    methods: { refresh() {} },
    render() {
      return h(
        'div',
        this.$slots.action?.({ item: { id: 42 }, stickAction: () => {}, unstickAction: () => {} })
      )
    },
  },
}))

vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: {
    name: 'BulkUpdateErrorDrawer',
    props: ['errors'],
    render() {
      return h('div', this.$slots.default?.())
    },
  },
}))

import ExcludedComputerDrawer from '../excluded-computer-drawer.vue'
import { errorToast } from '@motadata/ui'
import { searchAssetsApi, searchComputerAssetsApi, bulkUpdateApi } from '@/modules/asset/asset-api'

const mountIt = () =>
  mount(ExcludedComputerDrawer, {
    global: {
      plugins: [createPinia()],
      stubs: {
        FlotoDrawer: {
          name: 'FlotoDrawer',
          props: ['open'],
          emits: ['hide'],
          render() {
            return h('div', { class: 'drawer' }, [
              this.$slots.title?.(),
              this.$slots.default?.(),
              this.$slots.actions?.({ hide: () => this.$emit('hide') }),
            ])
          },
        },
        MAlert: {
          render() {
            return h('div', [this.$slots.default?.(), this.$slots['close-btn']?.()])
          },
        },
        MButton: {
          props: ['id'],
          emits: ['click'],
          render() {
            return h(
              'button',
              { id: this.id, onClick: () => this.$emit('click') },
              this.$slots.default?.()
            )
          },
        },
        FlotoDeleteBtn: { name: 'FlotoDeleteBtn', emits: ['confirm'], template: '<i />' },
      },
    },
  })

const drawers = (w) => w.findAllComponents({ name: 'FlotoDrawer' })
const lists = (w) => w.findAllComponents({ name: 'AssetSelectionList' })
const isAddDisabled = (w) => w.find('#add-btn').attributes('disabled') !== undefined

describe('ExcludedComputerDrawer (mandatory-software)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bulkUpdateApi.mockResolvedValue({ failed: [] })
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without error', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('starts with both drawers closed', () => {
    const w = mountIt()
    expect(drawers(w).map((d) => d.props('open'))).toEqual([false, false])
  })

  it('starts with nothing selected and no error banner', () => {
    const w = mountIt()
    expect(isAddDisabled(w)).toBe(true)
    expect(w.text()).not.toContain('bulk_update_error')
  })

  it('opens the exclusion drawer shortly after the trigger is clicked', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    vi.advanceTimersByTime(300)
    await w.vm.$nextTick()
    expect(drawers(w)[0].props('open')).toBe(true)
  })

  it('closes the exclusion drawer after a delay when it asks to hide', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    vi.advanceTimersByTime(300)
    await w.vm.$nextTick()
    drawers(w)[0].vm.$emit('hide')
    vi.advanceTimersByTime(500)
    await w.vm.$nextTick()
    expect(drawers(w)[0].props('open')).toBe(false)
  })

  it('closing the add drawer clears the selection', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_to_exclusion_list')
      .trigger('click')
    expect(drawers(w)[1].props('open')).toBe(true)
    lists(w)[1].vm.$emit('selection-change', [{ id: 1 }])
    await w.vm.$nextTick()
    expect(isAddDisabled(w)).toBe(false)
    drawers(w)[1].vm.$emit('hide')
    vi.advanceTimersByTime(500)
    await w.vm.$nextTick()
    expect(drawers(w)[1].props('open')).toBe(false)
    expect(isAddDisabled(w)).toBe(true)
  })

  it('selection change enables the add button', async () => {
    const w = mountIt()
    lists(w)[1].vm.$emit('selection-change', [{ id: 3 }])
    await w.vm.$nextTick()
    expect(isAddDisabled(w)).toBe(false)
  })

  it('the excluded list fetches already-excluded hardware assets', async () => {
    const w = mountIt()
    const criterias = { quals: [] }
    await lists(w)[0].props('fetchFn')(null, criterias, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_hardware', criterias, 10, 0)
    expect(criterias.quals).toHaveLength(1)
  })

  it('the add list fetches not-yet-excluded computers', async () => {
    const w = mountIt()
    const criterias = { quals: [] }
    await lists(w)[1].props('fetchFn')(null, criterias, 10, 0)
    expect(searchComputerAssetsApi).toHaveBeenCalledWith('asset_hardware', criterias, 10, 0)
    expect(criterias.quals).toHaveLength(1)
  })

  it('anchor click opens main drawer after delay; add button opens add drawer', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    vi.advanceTimersByTime(200)
    vi.useRealTimers()
    await w.vm.$nextTick()
    expect(drawers(w)[0].props('open')).toBe(true)
    const addToList = w.findAll('button').find((b) => b.text() === 'add_to_exclusion_list')
    await addToList.trigger('click')
    expect(drawers(w)[1].props('open')).toBe(true)
  })

  it('drawer hide events schedule closing', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_to_exclusion_list')
      .trigger('click')
    vi.advanceTimersByTime(300)
    await w.vm.$nextTick()
    expect(drawers(w).map((d) => d.props('open'))).toEqual([true, true])
    drawers(w).forEach((d) => d.vm.$emit('hide'))
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(drawers(w).map((d) => d.props('open'))).toEqual([false, false])
  })

  it('delete confirm in list removes the item and refreshes', async () => {
    const w = mountIt()
    const refresh = vi.spyOn(lists(w)[0].vm, 'refresh')
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    await flushPromises()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [42],
      expect.objectContaining({ excludeSWMandatoryScan: false })
    )
    expect(refresh).toHaveBeenCalled()
  })

  it('adding selected computers excludes them and refreshes the list', async () => {
    const w = mountIt()
    const refresh = vi.spyOn(lists(w)[0].vm, 'refresh')
    lists(w)[1].vm.$emit('selection-change', [{ id: 5 }, { id: 6 }])
    await w.vm.$nextTick()
    await w.find('#add-btn').trigger('click')
    await flushPromises()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [5, 6],
      expect.objectContaining({ excludeSWMandatoryScan: true })
    )
    expect(refresh).toHaveBeenCalled()
  })

  it('selection change enables add button, which submits and shows failure toast and banner', async () => {
    bulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 5, message: 'bad' }] })
    const w = mountIt()
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_to_exclusion_list')
      .trigger('click')
    lists(w)[1].vm.$emit('selection-change', [{ id: 5, displayName: 'D', name: 'N' }])
    await w.vm.$nextTick()
    await w.find('#add-btn').trigger('click')
    await flushPromises()
    expect(errorToast).toHaveBeenCalledWith('bad')
    expect(drawers(w)[1].props('open')).toBe(false)
    expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([
      { id: 5, message: 'bad', subject: 'D', name: 'N' },
    ])
    expect(w.text()).toContain('bulk_update_error')
  })

  it('banner close icon clears errors; success does not toast', async () => {
    bulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'bad' }] })
    const w = mountIt()
    lists(w)[1].vm.$emit('selection-change', [{ id: 1, displayName: 'D', name: 'N' }])
    await w.vm.$nextTick()
    await w.find('#add-btn').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('bulk_update_error')
    errorToast.mockClear()
    const icons = w.findAllComponents({ name: 'MIcon' })
    icons[icons.length - 1].vm.$emit('click')
    await w.vm.$nextTick()
    expect(w.text()).not.toContain('bulk_update_error')
    await w.find('#add-btn').trigger('click')
    await flushPromises()
    expect(errorToast).not.toHaveBeenCalled()
    expect(w.text()).not.toContain('bulk_update_error')
  })

  it('done and cancel buttons hide their drawers', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_to_exclusion_list')
      .trigger('click')
    vi.advanceTimersByTime(300)
    await w.vm.$nextTick()
    await w.find('#done-btn').trigger('click')
    await w.find('#cancel-btn').trigger('click')
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(drawers(w).map((d) => d.props('open'))).toEqual([false, false])
  })
})
