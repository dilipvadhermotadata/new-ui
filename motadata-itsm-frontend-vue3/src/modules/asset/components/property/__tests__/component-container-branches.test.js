import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h, nextTick } from 'vue'

const { api, rules } = vi.hoisted(() => ({
  api: {
    search: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    showCreateForm: vi.fn(),
  },
  rules: {},
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${p.type}` : k),
    tc: (k, n) => (n ? `tc:${k}#${n}` : `tc:${k}`),
    __tc: (k) => `__tc:${k}`,
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => rules }))
vi.mock('../../../asset-api', () => ({
  searchAssetComponentsApi: api.search,
  createAssetComponentApi: api.create,
  updateAssetComponentApi: api.update,
  deleteAssetComponentApi: api.remove,
}))
vi.mock('../../../helpers/asset', async (importOriginal) => ({
  ...(await importOriginal()),
  propertyComponentFieldMap: () => ({
    disk: { canCreate: true },
    memory: { canCreate: true, maxCreation: 3 },
    bios: { canCreate: true, maxCreation: 1 },
    shared_folder: { canCreate: false },
  }),
}))
vi.mock('../../propery-component-list/component-icons', () => ({
  componentIcon: (type) => `icon-${type}`,
}))
vi.mock('../../propery-component-list/propery-component-list-container.vue', () => ({
  default: {
    name: 'ComponentListContainer',
    props: {
      resourceId: null,
      resource: null,
      canEdit: null,
      canCreate: null,
      canDelete: null,
      type: null,
      fetchFn: null,
      createFn: null,
      updateFn: null,
      deleteFn: null,
      moduleName: null,
      headerless: Boolean,
    },
    emits: ['items-change'],
    setup(_, { expose }) {
      expose({ showCreateForm: api.showCreateForm })
      return () => h('div', { class: 'list' })
    },
  },
}))

import ComponentContainer from '../component-container.vue'

const MButton = {
  name: 'MButton',
  emits: ['click'],
  render() {
    return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
  },
}
const stubs = {
  FlotoContentLoader: {
    name: 'FlotoContentLoader',
    props: ['loading'],
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MTooltip: {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  },
  MButton,
  MIcon: {
    name: 'MIcon',
    props: ['name'],
    render() {
      return h('i', { class: this.name })
    },
  },
}

const base = {
  resourceId: 9,
  resource: { id: 9 },
  moduleName: 'asset_hardware',
  assetConfigInfo: { component: ['disk', 'memory', 'bios', 'shared_folder'] },
}

const mounted = []
const mountIt = (props = {}) => {
  const w = mount(ComponentContainer, {
    props: { ...base, ...props },
    global: { stubs },
    attachTo: document.body,
  })
  mounted.push(w)
  return w
}
const sections = (w) => w.findAll('section.hw-section')
const section = (w, type) => w.find(`section[data-type="${type}"]`)
const railItems = (w) => w.findAll('.hw-rail-item')
const lists = (w) => w.findAllComponents({ name: 'ComponentListContainer' })
const listFor = (w, type) => lists(w).find((l) => l.props('type') === type)
const addButtons = (w) => w.findAll('section button[aria-label^="add_type"]')

beforeEach(() => {
  vi.clearAllMocks()
  Object.keys(rules).forEach((k) => delete rules[k])
  api.search.mockResolvedValue({ items: [], total: 0 })
  api.create.mockResolvedValue({ created: true })
  api.update.mockResolvedValue({ id: 1 })
  api.remove.mockResolvedValue({})
})
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('component-container tabs', () => {
  it('lists component groups, hiding software/process/mobile app, and appends discovered accounts last', () => {
    const w = mountIt({
      assetConfigInfo: {
        component: [
          'software_component',
          'disk',
          'process_component',
          'user_component',
          'mobile_application_component',
          'memory',
        ],
      },
    })
    expect(sections(w).map((s) => s.attributes('data-type'))).toEqual([
      'disk',
      'memory',
      'user_component',
    ])
    expect(sections(w).map((s) => s.find('h3').text())).toEqual([
      '__tc:disk',
      '__tc:memory',
      'tc:user#2',
    ])
  })

  it('a config without users has no accounts group', () => {
    expect(sections(mountIt()).map((s) => s.attributes('data-type'))).not.toContain(
      'user_component'
    )
  })

  it('only the first group starts open, and only open groups mount their list', () => {
    const w = mountIt()
    expect(lists(w).map((l) => l.props('type'))).toEqual(['disk'])
    expect(lists(w)[0].props()).toMatchObject({
      resourceId: 9,
      moduleName: 'asset_hardware',
      headerless: true,
      canEdit: true,
      canCreate: true,
      canDelete: true,
    })
  })

  it('an asset with no groups renders no sections', () => {
    const w = mountIt({ assetConfigInfo: { component: [] } })
    expect(sections(w)).toHaveLength(0)
  })

  it('disabling the tab makes every list read-only', () => {
    const w = mountIt({ disabled: true })
    expect(lists(w)[0].props()).toMatchObject({
      canEdit: false,
      canCreate: false,
      canDelete: false,
    })
  })

  it('header and chevron both toggle a group, and the chevron rotates when open', async () => {
    const w = mountIt()
    const memory = () => section(w, 'memory')
    expect(lists(w)).toHaveLength(1)
    await memory()
      .findAll('button')
      .find((b) => b.text().includes('__tc:memory'))
      .trigger('click')
    expect(listFor(w, 'memory')).toBeTruthy()
    expect(memory().find('.lucide-chevron-down').classes()).toContain('rotate-180')
    await memory().find('button[aria-label="__tc:memory"]').trigger('click')
    expect(listFor(w, 'memory')).toBeUndefined()
    expect(memory().find('.lucide-chevron-down').classes()).not.toContain('rotate-180')
  })

  it('the toolbar button hides and shows the jump rail', async () => {
    const w = mountIt()
    expect(railItems(w)).toHaveLength(4)
    expect(railItems(w).map((b) => b.find('i').classes()[0])).toEqual([
      'icon-disk',
      'icon-memory',
      'icon-bios',
      'icon-shared_folder',
    ])
    await w.find('button[aria-label="tc:component#2"]').trigger('click')
    expect(railItems(w)).toHaveLength(0)
    await w.find('button[aria-label="tc:component#2"]').trigger('click')
    expect(railItems(w)).toHaveLength(4)
  })
})

describe('component-container counts and add control', () => {
  const setCount = async (w, type, n) => {
    listFor(w, type).vm.$emit('items-change', Array.from({ length: n }))
    await nextTick()
  }
  const openAll = async (w) => {
    for (const t of ['memory', 'bios', 'shared_folder']) {
      await section(w, t).findAll('button')[0].trigger('click')
    }
  }

  it.each([
    [0, false],
    [1, false],
    [2, true],
    [7, true],
  ])('badge appears only for more than one item (%i -> %s)', async (n, shown) => {
    const w = mountIt()
    await setCount(w, 'disk', n)
    expect(section(w, 'disk').text().includes(String(n)) && n > 1).toBe(shown || false)
    if (shown) expect(section(w, 'disk').find('span.rounded-full').text()).toBe(String(n))
    else expect(section(w, 'disk').find('span.rounded-full').exists()).toBe(false)
  })

  it.each([
    ['uncapped type before count loads', 'disk', undefined, false, true],
    ['uncapped type with items', 'disk', 4, false, true],
    ['empty group defers to its own empty state', 'disk', 0, false, false],
    ['type that forbids creation', 'shared_folder', 2, false, false],
    ['capped type under its cap', 'memory', 2, false, true],
    ['capped type at its cap', 'memory', 3, false, false],
    ['capped type before count loads', 'bios', undefined, false, false],
    ['capped single-row type with one row', 'bios', 1, false, false],
    ['read-only tab', 'disk', 2, true, false],
  ])('%s', async (_n, type, count, disabled, expected) => {
    const w = mountIt({ disabled })
    await openAll(w)
    if (count !== undefined) await setCount(w, type, count)
    expect(section(w, type).find('button[aria-label^="add_type"]').exists()).toBe(expected)
  })

  it('unknown types never show the add control', async () => {
    const w = mountIt({ assetConfigInfo: { component: ['mystery'] } })
    expect(addButtons(w)).toHaveLength(0)
  })

  it('add on a collapsed group opens it, then asks its list to show the create form', async () => {
    const w = mountIt()
    await openAll(w)
    await setCount(w, 'memory', 1)
    await section(w, 'memory').findAll('button')[0].trigger('click')
    expect(listFor(w, 'memory')).toBeUndefined()
    await section(w, 'memory').find('button[aria-label="add_type:__tc:memory"]').trigger('click')
    await flushPromises()
    expect(api.showCreateForm).toHaveBeenCalledTimes(1)
    expect(listFor(w, 'memory')).toBeTruthy()
  })

  it('add on an open group does not re-toggle it', async () => {
    const w = mountIt()
    await setCount(w, 'disk', 1)
    await section(w, 'disk').find('button[aria-label="add_type:__tc:disk"]').trigger('click')
    await flushPromises()
    expect(listFor(w, 'disk')).toBeTruthy()
    expect(api.showCreateForm).toHaveBeenCalledTimes(1)
  })
})

describe('component-container data wiring', () => {
  it('fetch asks the API for the group page of this asset', async () => {
    const w = mountIt()
    const out = { items: [1], total: 1 }
    api.search.mockResolvedValue(out)
    await expect(listFor(w, 'disk').props('fetchFn')('ignored-qual', 20, 40)).resolves.toBe(out)
    expect(api.search).toHaveBeenCalledWith('asset_hardware', [], 9, 'disk', 20, 40)
  })

  it('create stamps the group type onto the payload', async () => {
    const w = mountIt()
    await expect(listFor(w, 'disk').props('createFn')({ size: 5 })).resolves.toEqual({
      created: true,
    })
    expect(api.create).toHaveBeenCalledWith('asset_hardware', 9, { size: 5, type: 'disk' })
  })

  it('delete names the group and the row', async () => {
    const w = mountIt()
    await listFor(w, 'disk').props('deleteFn')(33)
    expect(api.remove).toHaveBeenCalledWith('asset_hardware', 'disk', 33)
  })

  describe('update', () => {
    it.each([
      ['approval rule off', undefined, 'pending', undefined, false],
      [
        'approval rule on, pending asset',
        true,
        'pending',
        'tc:your_request_is_submitted_for_approval',
        true,
      ],
      [
        'approval rule on, pre-approved asset',
        true,
        'pre_approved',
        'tc:your_request_is_submitted_for_approval',
        false,
      ],
      [
        'approval rule on, no approval state',
        true,
        undefined,
        'tc:your_request_is_submitted_for_approval',
        false,
      ],
    ])('%s', async (_n, rule, status, message, refreshes) => {
      if (rule !== undefined) rules.asset_hardwareAskForApproval = { value: rule }
      const w = mountIt({ resource: { id: 9, checkerApprovalStatus: status } })
      const data = { id: 4, size: 8 }
      await expect(listFor(w, 'disk').props('updateFn')(data)).resolves.toEqual({ id: 1 })
      expect(api.update).toHaveBeenCalledWith('asset_hardware', data, message)
      expect(w.emitted('refresh')).toEqual(refreshes ? [[['approval']]] : undefined)
    })

    it('a failed update does not ask for a refresh', async () => {
      rules.asset_hardwareAskForApproval = { value: true }
      api.update.mockRejectedValue(new Error('x'))
      const w = mountIt({ resource: { id: 9, checkerApprovalStatus: 'pending' } })
      await expect(listFor(w, 'disk').props('updateFn')({ id: 1 })).rejects.toThrow('x')
      expect(w.emitted('refresh')).toBeUndefined()
    })
  })
})

describe('component-container jump rail and scroll spy', () => {
  const rectAt = (el, top, bottom = top + 10) => {
    el.getBoundingClientRect = () => ({ top, bottom, height: bottom - top })
  }
  const layout = (w, tops) => {
    const scroller = w.find('.overflow-y-auto.flex-1').element
    rectAt(scroller, 0)
    Object.entries(tops).forEach(([type, top]) => rectAt(section(w, type).element, top))
    return scroller
  }

  class FakeResizeObserver {
    static instances = []
    constructor(cb) {
      this.cb = cb
      this.observe = vi.fn()
      this.disconnect = vi.fn()
      FakeResizeObserver.instances.push(this)
    }
  }
  beforeEach(() => {
    FakeResizeObserver.instances = []
  })

  it('clicking a rail item opens a collapsed group, marks it active and scrolls to it', async () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const w = mountIt()
    const scroller = layout(w, { disk: 0, memory: 300, bios: 600, shared_folder: 900 })
    scroller.scrollTop = 50
    scroller.scrollTo = vi.fn()
    await railItems(w)[1].trigger('click')
    await flushPromises()
    expect(listFor(w, 'memory')).toBeTruthy()
    expect(railItems(w)[1].classes()).toContain('is-active')
    expect(scroller.scrollTo).toHaveBeenCalledWith({ top: 50 + 300 - 0 - 8, behavior: 'smooth' })
  })

  it('does not toggle a group that is already open', async () => {
    const w = mountIt()
    layout(w, { disk: 0 })
    await railItems(w)[0].trigger('click')
    expect(listFor(w, 'disk')).toBeTruthy()
  })

  it('falls back to scrollTop when scrollTo is unavailable, never going negative', async () => {
    const w = mountIt()
    const scroller = layout(w, { disk: 0, memory: -500, bios: 0, shared_folder: 0 })
    scroller.scrollTo = undefined
    scroller.scrollTop = 100
    await railItems(w)[1].trigger('click')
    await flushPromises()
    expect(scroller.scrollTop).toBe(0)
    scroller.scrollTop = 0
    rectAt(section(w, 'memory').element, 400)
    await railItems(w)[1].trigger('click')
    await flushPromises()
    expect(scroller.scrollTop).toBe(392)
  })

  it('follows the section while it grows, then stops watching', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const w = mountIt()
    const scroller = layout(w, { disk: 0, memory: 300 })
    scroller.scrollTo = vi.fn()
    await railItems(w)[1].trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    const [observer] = FakeResizeObserver.instances
    expect(observer.observe).toHaveBeenCalledWith(section(w, 'memory').element)
    rectAt(section(w, 'memory').element, 500)
    observer.cb()
    expect(scroller.scrollTo).toHaveBeenLastCalledWith({ top: 492, behavior: 'smooth' })
    expect(observer.disconnect).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(900)
    expect(observer.disconnect).toHaveBeenCalled()
  })

  it('works where ResizeObserver does not exist', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const w = mountIt()
    const scroller = layout(w, { disk: 0, memory: 300 })
    scroller.scrollTo = vi.fn()
    await railItems(w)[1].trigger('click')
    await flushPromises()
    expect(scroller.scrollTo).toHaveBeenCalledTimes(1)
  })

  it('scrolling marks the last group whose top has passed the toolbar, and reveals it in the rail', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: -400, memory: -100, bios: 200, shared_folder: 500 })
    const card = w.find('.overflow-y-auto.max-h-full').element
    rectAt(card, 0, 100)
    rectAt(railItems(w)[1].element, 150, 190)
    card.scrollTop = 0
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(railItems(w).map((b) => b.classes().includes('is-active'))).toEqual([
      false,
      true,
      false,
      false,
    ])
    expect(card.scrollTop).toBe(90)
  })

  it('reveals items above the visible rail by scrolling up', async () => {
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: -400, memory: -100, bios: 200, shared_folder: 500 })
    const card = w.find('.overflow-y-auto.max-h-full').element
    rectAt(card, 100, 200)
    rectAt(railItems(w)[1].element, 60, 90)
    card.scrollTop = 80
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(card.scrollTop).toBe(40)
  })

  it('leaves the rail alone when the active item is already visible', async () => {
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: -400, memory: -100, bios: 200, shared_folder: 500 })
    const card = w.find('.overflow-y-auto.max-h-full').element
    rectAt(card, 0, 300)
    rectAt(railItems(w)[1].element, 50, 90)
    card.scrollTop = 7
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(card.scrollTop).toBe(7)
  })

  it('defaults to the first group when nothing has scrolled past yet', async () => {
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: 100, memory: 400, bios: 700, shared_folder: 900 })
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(railItems(w)[0].classes()).toContain('is-active')
  })

  it('ignores scroll events right after a jump so the rail does not flicker', async () => {
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: -400, memory: -100, bios: 200, shared_folder: 500 })
    scroller.scrollTo = vi.fn()
    await railItems(w)[3].trigger('click')
    await flushPromises()
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(railItems(w)[3].classes()).toContain('is-active')
  })

  it('stops listening for scroll after unmount', async () => {
    const w = mountIt()
    await nextTick()
    const scroller = layout(w, { disk: -400, memory: -100, bios: 200, shared_folder: 500 })
    await nextTick()
    const remove = vi.spyOn(scroller, 'removeEventListener')
    w.unmount()
    mounted.splice(mounted.indexOf(w), 1)
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})

describe('component-container find in page', () => {
  const addMarks = (w, perType) => {
    Object.entries(perType).forEach(([type, n]) => {
      const sec = section(w, type).element
      for (let i = 0; i < n; i++)
        sec.appendChild(Object.assign(document.createElement('mark'), { textContent: 'hit' }))
    })
  }
  const state = (w) => w.vm.$.setupState

  it('searching opens every group, counts hits per group and highlights the first', async () => {
    const w = mountIt()
    state(w).fieldSearch = 'ab'
    await nextTick()
    expect(lists(w)).toHaveLength(4)
    addMarks(w, { disk: 2, memory: 1 })
    state(w).fieldSearch = 'abc'
    await nextTick()
    await nextTick()
    expect(state(w).matchCount).toBe(3)
    expect(state(w).sectionHits).toEqual({ disk: 2, memory: 1 })
    const marks = w.findAll('mark')
    expect(marks[0].classes()).toContain('is-active')
    expect(marks[1].classes()).not.toContain('is-active')
  })

  it('stepping wraps around both ways and moves the highlight', async () => {
    const w = mountIt()
    state(w).fieldSearch = 'a'
    await nextTick()
    addMarks(w, { disk: 1, bios: 2 })
    state(w).fieldSearch = 'ab'
    await nextTick()
    await nextTick()
    const marks = () => w.findAll('mark').map((m) => m.classes().includes('is-active'))
    state(w).step(1)
    await nextTick()
    expect(marks()).toEqual([false, true, false])
    state(w).step(1)
    state(w).step(1)
    await nextTick()
    expect(marks()).toEqual([true, false, false])
    state(w).step(-1)
    await nextTick()
    expect(marks()).toEqual([false, false, true])
    expect(railItems(w)[2].classes()).toContain('is-active')
  })

  it('stepping with no hits does nothing', async () => {
    const w = mountIt()
    state(w).step(1)
    expect(state(w).activeIndex).toBe(0)
  })

  it('clearing the search restores the groups that were open before', async () => {
    const w = mountIt()
    await section(w, 'bios').findAll('button')[0].trigger('click')
    expect(
      lists(w)
        .map((l) => l.props('type'))
        .sort()
    ).toEqual(['bios', 'disk'])
    state(w).fieldSearch = 'x'
    await nextTick()
    expect(lists(w)).toHaveLength(4)
    state(w).fieldSearch = ''
    await nextTick()
    expect(
      lists(w)
        .map((l) => l.props('type'))
        .sort()
    ).toEqual(['bios', 'disk'])
  })

  it('no search means no hit counts', async () => {
    const w = mountIt()
    addMarks(w, { disk: 2 })
    await nextTick()
    expect(state(w).matchCount).toBe(0)
  })

  it('DOM changes while searching are re-counted on the next frame', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    const w = mountIt()
    await nextTick()
    await nextTick()
    state(w).fieldSearch = 'x'
    await nextTick()
    await nextTick()
    expect(state(w).matchCount).toBe(0)
    addMarks(w, { disk: 2 })
    await flushPromises()
    vi.advanceTimersByTime(20)
    await nextTick()
    expect(state(w).matchCount).toBe(2)
  })

  it('shrinking results reset the active index', async () => {
    const w = mountIt()
    state(w).fieldSearch = 'a'
    await nextTick()
    addMarks(w, { disk: 3 })
    state(w).fieldSearch = 'ab'
    await nextTick()
    await nextTick()
    state(w).step(2)
    await nextTick()
    expect(state(w).activeIndex).toBe(2)
    w.findAll('mark')[2].element.remove()
    w.findAll('mark')[1].element.remove()
    state(w).fieldSearch = 'abc'
    await nextTick()
    await nextTick()
    expect(state(w).activeIndex).toBe(0)
  })
})
