/**
 * Test type: Component
 * Covers: components/search/search.vue — portal sources, custom fields, save search, option merge
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive, ref, nextTick, defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const ctl = vi.hoisted(() => ({
  forms: {},
  portalFields: [],
  page: {},
  auth: null,
  msp: null,
  modules: null,
  sources: [],
  getSearchSources: null,
  focus: null,
  pageStore: null,
}))

vi.mock('@state/form/formStore', () => ({
  useFormStore: () => ({
    getFormByModule: (m) => ctl.forms[m],
    getPortalFields: () => ctl.portalFields,
  }),
}))
vi.mock('@state/page/pageStore', () => ({ usePageStore: () => ctl.pageStore }))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => ctl.auth }))
vi.mock('@state/msp-config/mspConfigStore', () => ({ useMspConfigStore: () => ctl.msp }))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.modules }),
}))
vi.mock('../sources', () => ({ getSearchSources: (...a) => ctl.getSearchSources(...a) }))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (m, v) => ({ module: m, quals: v }),
}))
vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: (a, c) => `A${a ? 1 : 0}C${c ? 1 : 0}`,
}))

const { stubs } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const mk = (name, props, emits, extra = {}) => ({
    default: defineComponent({
      name,
      props,
      emits,
      setup: (_, { slots, expose }) => {
        if (extra.expose) expose(extra.expose())
        return () => h('div', { class: `s-${name}` }, slots.default?.())
      },
    }),
  })
  return {
    stubs: {
      param: mk(
        'ParamSelector',
        ['sources', 'searchBarPlaceholder', 'allowKeywords'],
        ['selected', 'advanced-search-param-selected', 'remove'],
        { expose: () => ({ focusOnInput: (...a) => globalThis.__focus?.(...a) }) }
      ),
      value: mk('ValueSelector', ['value', 'source', 'moduleName'], ['remove', 'change', 'cancel']),
      adv: mk(
        'AdvancedValueSelector',
        ['value', 'source', 'moduleName', 'transformSourcesFn'],
        ['cancel', 'change']
      ),
      save: mk('SaveSearch', ['search', 'isSaved'], ['save', 'save-as']),
    },
  }
})
vi.mock('../param-selector.vue', () => stubs.param)
vi.mock('../value-selector.vue', () => stubs.value)
vi.mock('../advanced-value-selector.vue', () => stubs.adv)
vi.mock('../save-search.vue', () => stubs.save)

import Search from '../search.vue'

let wrappers = []
let errors = []

const src = (paramName, extra = {}) => ({ paramName, name: paramName, ...extra })

const mountIt = (props = {}, ctx = {}) => {
  const w = mount(Search, {
    props: { moduleName: 'request', ...props },
    global: {
      provide: {
        searchBarContext: {
          getSupportData: vi.fn(),
          supportData: {},
          assetTypes: [],
          ciTypes: [],
          ...ctx,
        },
        popupContext: { additionalMethods: [] },
      },
      config: { errorHandler: (e) => errors.push(e) },
    },
  })
  wrappers.push(w)
  return w
}
const param = (w) => w.findComponent({ name: 'ParamSelector' })
const names = (w) =>
  param(w)
    .props('sources')
    .map((s) => s.paramName)

beforeEach(() => {
  errors = []
  ctl.forms = {}
  ctl.portalFields = []
  ctl.page = reactive({})
  ctl.auth = reactive({ user: { id: 1, requesterGroupId: [] }, isPortalLogin: false })
  ctl.msp = reactive({ enableMsp: true })
  ctl.modules = ref(['asset', 'cmdb'])
  ctl.sources = [src('status'), src('priority')]
  ctl.getSearchSources = vi.fn(() => ctl.sources)
  ctl.pageStore = {
    getPageProperty: (m, p) => ctl.page[p],
    updateSearchCriterias: vi.fn(),
    setDirty: vi.fn(),
    addSearch: vi.fn(),
    updateSearch: vi.fn(),
  }
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  expect(errors).toEqual([])
})

describe('portal vs technician sources', () => {
  beforeEach(() => {
    ctl.sources = [src('a', { showOnSupportPortal: true }), src('b'), src('c'), src('77'), src('e')]
    ctl.portalFields = [
      { paramName: 'b' },
      { id: 77 },
      { paramName: 'e', requesterGroups: [5] },
      { paramName: 'a' },
    ]
  })

  it('technician sees every source', () => {
    const w = mountIt()
    expect(names(w)).toEqual(['a', 'b', 'c', '77', 'e'])
  })

  it('portal user on a portal-enabled module sees flagged sources plus accessible portal fields', () => {
    ctl.auth.isPortalLogin = true
    const w = mountIt()
    expect(names(w)).toEqual(['a', 'b', '77'])
  })

  it('portal user with a matching requester group also gets the restricted field', () => {
    ctl.auth.isPortalLogin = true
    ctl.auth.user = { id: 1, requesterGroupId: [5] }
    const w = mountIt()
    expect(names(w)).toContain('e')
  })

  it('portal user without an id only sees unrestricted fields', () => {
    ctl.auth.isPortalLogin = true
    ctl.auth.user = {}
    const w = mountIt()
    expect(names(w)).toEqual(['a', 'b', '77'])
  })

  it('portal user on another module only sees flagged sources', () => {
    ctl.auth.isPortalLogin = true
    const w = mountIt({ moduleName: 'purchase' })
    expect(names(w)).toEqual(['a'])
  })

  it('falls back to no portal fields when none are configured', () => {
    ctl.auth.isPortalLogin = true
    ctl.portalFields = undefined
    const w = mountIt()
    expect(names(w)).toEqual(['a'])
  })

  it('drops an exclusive source once it is used but keeps non-exclusive ones', () => {
    ctl.sources = [src('x', { exclusive: true }), src('y', { exclusive: false })]
    const w = mountIt({ defaultValue: [{ paramName: 'x' }, { paramName: 'y' }] })
    expect(names(w)).toEqual(['y'])
  })
})

describe('source list construction', () => {
  it('excludes company params when MSP is off', () => {
    ctl.msp.enableMsp = false
    ctl.sources = [src('companyId'), src('sPortalCompanyIds'), src('status')]
    const w = mountIt()
    expect(names(w)).toEqual(['status'])
  })

  it('keeps company params when MSP is on and honours excludeSearchParams', () => {
    ctl.sources = [src('companyId'), src('status'), src('drop')]
    const w = mountIt({ excludeSearchParams: ['drop'] })
    expect(names(w)).toEqual(['companyId', 'status'])
  })

  it('appends additionSearchParams', () => {
    const w = mountIt({ additionSearchParams: [src('extra')] })
    expect(names(w)).toEqual(['status', 'priority', 'extra'])
  })

  it('uses fixedSearchParams instead of the module sources', () => {
    const w = mountIt({ fixedSearchParams: [src('only')] })
    expect(names(w)).toEqual(['only'])
    expect(ctl.getSearchSources).not.toHaveBeenCalled()
  })

  it('builds no sources in keywords-only mode and uses its placeholder', () => {
    const w = mountIt({ onlyKeywords: true })
    expect(names(w)).toEqual([])
    expect(param(w).props('searchBarPlaceholder')).toBe('search_bar_placeholder_only_keywords')
  })

  it.each([
    [{ searchBarPlaceholder: 'custom' }, 'custom'],
    [{ allowKeywords: false }, 'search_bar_placeholder_only_field'],
    [{}, 'search_bar_placeholder'],
  ])('placeholder for %j', (props, expected) => {
    const w = mountIt(props)
    expect(param(w).props('searchBarPlaceholder')).toBe(expected)
  })

  it('rebuilds sources when support data arrives', async () => {
    const ctx = reactive({ supportData: {} })
    const w = mount(Search, {
      props: { moduleName: 'request' },
      global: {
        provide: {
          searchBarContext: Object.assign(ctx, {
            getSupportData: vi.fn(),
            assetTypes: [],
            ciTypes: [],
          }),
          popupContext: { additionalMethods: [] },
        },
      },
    })
    wrappers.push(w)
    ctl.getSearchSources.mockClear()
    ctx.supportData = { loaded: true }
    await nextTick()
    expect(ctl.getSearchSources).toHaveBeenCalledWith('request', [], { loaded: true })
  })

  it('rebuilds sources when MSP exclusions flip', async () => {
    ctl.sources = [src('companyId'), src('status')]
    const w = mountIt()
    expect(names(w)).toEqual(['companyId', 'status'])
    ctl.msp.enableMsp = false
    await nextTick()
    expect(names(w)).toEqual(['status'])
  })
})

describe('custom fields per module', () => {
  const attr = (model, extra = {}) => ({ model, ...extra })

  it('asset sub-module gets all-type fields plus the selected type fields, flagged for the portal', () => {
    ctl.forms.asset = {
      fields: [
        { id: 'all', attributes: attr('asset') },
        { id: 'allExplicit', attributes: attr('asset', { assetTypeId: 'all' }) },
        { id: 'hw', attributes: attr('asset', { assetTypeId: '5' }) },
        { id: 'sw', attributes: attr('asset', { assetTypeId: '9' }) },
        { id: 'ci', attributes: attr('cmdb') },
      ],
    }
    mountIt(
      { moduleName: 'asset_hardware' },
      { assetTypes: [{ id: 1, systemName: 'x', children: [{ id: 5, systemName: 'Hardware' }] }] }
    )
    const fields = ctl.getSearchSources.mock.calls[0][1]
    expect(fields.map((f) => f.id)).toEqual(['all', 'allExplicit', 'hw'])
    expect(fields.every((f) => f.showOnSupportPortal)).toBe(true)
  })

  it('asset sub-module without a matching type only gets all-type fields', () => {
    ctl.forms.asset = {
      fields: [
        { id: 'all', attributes: attr('asset') },
        { id: 'hw', attributes: attr('asset', { assetTypeId: '5' }) },
      ],
    }
    mountIt({ moduleName: 'asset_hardware' })
    expect(ctl.getSearchSources.mock.calls[0][1].map((f) => f.id)).toEqual(['all'])
  })

  it('cmdb uses the ci type from the search context', () => {
    ctl.forms.asset = {
      fields: [
        { id: 'all', attributes: attr('cmdb') },
        { id: 'ci3', attributes: attr('cmdb', { ciTypeId: '3' }) },
        { id: 'ci4', attributes: attr('cmdb', { ciTypeId: '4' }) },
        { id: 'asset', attributes: attr('asset') },
      ],
    }
    mountIt({ moduleName: 'cmdb' }, { ciType: { id: 3 } })
    expect(ctl.getSearchSources.mock.calls[0][1].map((f) => f.id)).toEqual(['all', 'ci3'])
  })

  it('purchase drops cost fields', () => {
    ctl.forms.purchase = {
      fields: [
        { id: 'plain', attributes: {} },
        { id: 'costFalse', attributes: { costField: 'false' } },
        { id: 'cost', attributes: { costField: 'true' } },
      ],
    }
    mountIt({ moduleName: 'purchase' })
    expect(ctl.getSearchSources.mock.calls[0][1].map((f) => f.id)).toEqual(['plain', 'costFalse'])
  })

  it.each(['technician', 'requester'])('%s reads the user form', (moduleName) => {
    ctl.forms.user = { fields: [{ id: 'u' }] }
    mountIt({ moduleName })
    expect(ctl.getSearchSources.mock.calls[0][1]).toEqual([{ id: 'u' }])
  })

  it('uses no fields when the module has no form', () => {
    mountIt()
    expect(ctl.getSearchSources.mock.calls[0][1]).toEqual([])
  })
})

describe('save search', () => {
  const saveSearch = (w) => w.findComponent({ name: 'SaveSearch' })
  const base = {
    moduleName: 'request',
    searchAttributes: { a: 1 },
    defaultValue: [{ paramName: 'status' }],
  }

  it('hides the save control without criteria or when saving is disallowed', () => {
    expect(saveSearch(mountIt({ moduleName: 'request' })).exists()).toBe(false)
    expect(saveSearch(mountIt({ ...base, allowSaveSearch: false })).exists()).toBe(false)
  })

  it('updates the selected search when it can be updated', () => {
    ctl.page.selectedSearch = { id: 9, canUpdate: true }
    const w = mountIt(base)
    saveSearch(w).vm.$emit('save', { name: 'N' })
    expect(ctl.pageStore.updateSearch).toHaveBeenCalledWith('request', {
      name: 'N',
      attributes: { a: 1 },
      qualification: [{ paramName: 'status' }],
      id: 9,
    })
    expect(ctl.pageStore.addSearch).not.toHaveBeenCalled()
  })

  it('adds a new search when the selected one is read-only', () => {
    ctl.page.selectedSearch = { id: 9, canUpdate: false }
    const w = mountIt(base)
    saveSearch(w).vm.$emit('save', { name: 'N' })
    expect(ctl.pageStore.addSearch).toHaveBeenCalledWith('request', {
      name: 'N',
      attributes: { a: 1 },
      qualification: [{ paramName: 'status' }],
      id: undefined,
    })
    expect(ctl.pageStore.updateSearch).not.toHaveBeenCalled()
  })

  it('adds a new search when none is selected', () => {
    const w = mountIt(base)
    saveSearch(w).vm.$emit('save', { name: 'N' })
    expect(ctl.pageStore.addSearch).toHaveBeenCalledTimes(1)
  })

  it('save-as always adds, even for an updatable search', () => {
    ctl.page.selectedSearch = { id: 9, canUpdate: true }
    const w = mountIt(base)
    saveSearch(w).vm.$emit('save-as', { name: 'Copy' })
    expect(ctl.pageStore.addSearch).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ name: 'Copy', qualification: [{ paramName: 'status' }] })
    )
    expect(ctl.pageStore.updateSearch).not.toHaveBeenCalled()
  })

  it('marks the search as saved only when not dirty', async () => {
    const w = mountIt(base)
    expect(saveSearch(w).props('isSaved')).toBe(true)
    param(w).vm.$emit('selected', { keyword: 'abc' })
    await nextTick()
    expect(saveSearch(w).props('isSaved')).toBe(false)
  })
})

describe('qualification editing', () => {
  const lastChange = (w) => w.emitted('change').at(-1)[0]

  it('adds a keyword qualification and re-keys the param selector', async () => {
    const w = mountIt()
    const before = param(w).vm.$.vnode.key
    param(w).vm.$emit('selected', { keyword: 'abc' })
    await nextTick()
    expect(lastChange(w)).toEqual({
      module: 'request',
      quals: [{ keyword: 'abc', value: 'abc', valueType: 'keyword' }],
    })
    expect(param(w).vm.$.vnode.key).not.toBe(before)
  })

  it('ignores an empty source selection', async () => {
    const w = mountIt()
    param(w).vm.$emit('selected', undefined)
    param(w).vm.$emit('advanced-search-param-selected', undefined)
    await nextTick()
    expect(param(w).exists()).toBe(true)
  })

  it('swaps in a value selector for a field source and adds the qualification', async () => {
    const w = mountIt()
    param(w).vm.$emit('selected', { paramName: 'status' })
    await nextTick()
    expect(param(w).exists()).toBe(false)
    const vs = w.findAllComponents({ name: 'ValueSelector' }).at(-1)
    expect(vs.props('source')).toMatchObject({ paramName: 'status' })
    vs.vm.$emit('change', { paramName: 'status', valueType: 'boolean' })
    await nextTick()
    expect(lastChange(w).quals).toEqual([
      { paramName: 'status', valueType: 'boolean', value: false },
    ])
    expect(param(w).exists()).toBe(true)
  })

  it('cancelling the value selector restores the param selector', async () => {
    const w = mountIt()
    param(w).vm.$emit('selected', { paramName: 'status' })
    await nextTick()
    w.findAllComponents({ name: 'ValueSelector' }).at(-1).vm.$emit('cancel')
    await nextTick()
    expect(param(w).exists()).toBe(true)
  })

  it('focuses the param selector after a cancel', async () => {
    globalThis.__focus = vi.fn()
    const w = mountIt()
    param(w).vm.$emit('selected', { paramName: 'status' })
    await nextTick()
    w.findAllComponents({ name: 'ValueSelector' }).at(-1).vm.$emit('cancel')
    await flushPromises()
    expect(globalThis.__focus).toHaveBeenCalled()
    delete globalThis.__focus
  })

  it('updates and removes a qualification by index', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status' }, { paramName: 'priority' }] })
    const [first, second] = w.findAllComponents({ name: 'ValueSelector' })
    expect(first.props('source')).toMatchObject({ paramName: 'status' })
    second.vm.$emit('change', { paramName: 'priority', value: 2 })
    await nextTick()
    expect(lastChange(w).quals).toEqual([
      { paramName: 'status' },
      { paramName: 'priority', value: 2 },
    ])
    w.findAllComponents({ name: 'ValueSelector' })[0].vm.$emit('remove')
    await nextTick()
    expect(lastChange(w).quals).toEqual([{ paramName: 'priority', value: 2 }])
  })

  it('backspace from the param selector removes the last qualification', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status' }] })
    param(w).vm.$emit('remove')
    await nextTick()
    expect(lastChange(w).quals).toEqual([])
  })

  it('resolves keyword and unknown params when rendering existing qualifications', () => {
    const w = mountIt({ defaultValue: [{ keyword: 'k' }, { paramName: 'nope' }] })
    const [kw, unknown] = w.findAllComponents({ name: 'ValueSelector' })
    expect(kw.props('source')).toEqual({ valueType: 'keyword' })
    expect(unknown.props('source')).toEqual({})
  })

  it('reset clears criteria back to the default and notifies the parent', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status' }] })
    param(w).vm.$emit('selected', { keyword: 'abc' })
    await nextTick()
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    await flushPromises()
    expect(lastChange(w).quals).toEqual([{ paramName: 'status' }])
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('exposes addKeyword and a silent reset', async () => {
    const w = mountIt()
    w.vm.addKeyword('hello')
    await nextTick()
    expect(lastChange(w).quals[0]).toMatchObject({ keyword: 'hello', valueType: 'keyword' })
    const n = w.emitted('change').length
    w.vm.resetSearch(false)
    await nextTick()
    expect(w.emitted('change')).toHaveLength(n)
  })
})

describe('defaultValue watcher', () => {
  it('ignores an equal new array and resets on a real change', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status' }] })
    await w.setProps({ defaultValue: [{ paramName: 'status' }] })
    expect(w.emitted('change')).toBeUndefined()
    await w.setProps({
      defaultValue: [{ paramName: 'priority' }],
      shouldNotifyOnDefaultChange: true,
    })
    await nextTick()
    expect(w.emitted('change').at(-1)[0].quals).toEqual([{ paramName: 'priority' }])
  })

  it('resets silently by default', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status' }] })
    await w.setProps({ defaultValue: [] })
    await nextTick()
    expect(w.emitted('change')).toBeUndefined()
    expect(w.findAllComponents({ name: 'ValueSelector' })).toHaveLength(0)
  })
})

describe('persisted criteria', () => {
  it('reads criteria and dirty state from the page store', () => {
    ctl.page.searchCriterias = [{ paramName: 'status' }]
    ctl.page.searchDirty = true
    const w = mountIt({ persistCriteria: true })
    expect(w.findAllComponents({ name: 'ValueSelector' })).toHaveLength(1)
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)
  })

  it('writes edits through the store and clears dirty on reset', async () => {
    const w = mountIt({ persistCriteria: true })
    param(w).vm.$emit('selected', { keyword: 'abc' })
    await nextTick()
    expect(ctl.pageStore.updateSearchCriterias).toHaveBeenCalledWith('request', [
      { keyword: 'abc', value: 'abc', valueType: 'keyword' },
    ])
    w.vm.resetSearch(false)
    await flushPromises()
    expect(ctl.pageStore.setDirty).toHaveBeenCalledWith('request', false)
  })

  it('accepts a { quals } object from the store setter', async () => {
    const w = mountIt({ persistCriteria: true })
    w.vm.$.setupState.value = { quals: [{ paramName: 'status' }] }
    expect(ctl.pageStore.updateSearchCriterias).toHaveBeenCalledWith('request', [
      { paramName: 'status' },
    ])
  })
})

describe('vuexOptionKey merge', () => {
  const vsrc = (extra = {}) => src('team', { vuexOptionKey: '{moduleName}Teams', ...extra })

  it('merges context options into source options and dedupes by key, id then value', () => {
    ctl.sources = [
      vsrc({
        options: [
          { key: 'a', name: 'A' },
          { id: 2, name: 'B' },
        ],
      }),
    ]
    const w = mountIt(
      {},
      {
        requestTeams: [
          { key: 'a', name: 'dupe' },
          { id: 2, name: 'dupe' },
          { value: 'v', name: 'V' },
          { value: 'v', name: 'dupe' },
          { name: 'raw' },
          { name: 'raw' },
          null,
        ],
      }
    )
    expect(
      param(w)
        .props('sources')[0]
        .options.map((o) => o && o.name)
    ).toEqual(['A', 'B', 'V', 'raw', null])
  })

  it('falls back to getOptionsForKey when the direct array is empty', () => {
    ctl.sources = [vsrc()]
    const getOptionsForKey = vi.fn(() => [{ id: 1, name: 'dyn' }])
    const w = mountIt({}, { requestTeams: [], getOptionsForKey })
    expect(getOptionsForKey).toHaveBeenCalledWith('requestTeams')
    expect(param(w).props('sources')[0].options).toEqual([{ id: 1, name: 'dyn' }])
  })

  it('treats a missing resolver result as no options', () => {
    ctl.sources = [vsrc({ options: 'not-an-array' })]
    const w = mountIt({}, { getOptionsForKey: () => undefined })
    expect(param(w).props('sources')[0].options).toEqual([])
  })

  it('ignores a non-array context value', () => {
    ctl.sources = [vsrc({ options: [{ id: 1 }] })]
    const w = mountIt({}, { requestTeams: 'oops' })
    expect(param(w).props('sources')[0].options).toEqual([{ id: 1 }])
  })

  it('refreshes when the context option list changes', async () => {
    ctl.sources = [vsrc()]
    const ctx = reactive({ requestTeams: [], supportData: {} })
    const w = mount(Search, {
      props: { moduleName: 'request' },
      global: {
        provide: {
          searchBarContext: Object.assign(ctx, {
            getSupportData: vi.fn(),
            assetTypes: [],
            ciTypes: [],
          }),
          popupContext: { additionalMethods: [] },
        },
      },
    })
    wrappers.push(w)
    ctx.requestTeams = [{ id: 7, name: 'late' }]
    await nextTick()
    expect(param(w).props('sources')[0].options).toEqual([{ id: 7, name: 'late' }])
  })

  it('fills fixed params from the context too', () => {
    const w = mountIt({ fixedSearchParams: [vsrc()] }, { requestTeams: [{ id: 1, name: 'T' }] })
    expect(param(w).props('sources')[0].options).toEqual([{ id: 1, name: 'T' }])
  })
})

describe('advanced sources', () => {
  const advanced = (extra = {}) => ({
    paramName: 'cf1',
    name: 'Custom',
    customFieldType: 'dropdown',
    options: [{ id: 1 }],
    ...extra,
  })

  it('registers a hidden source when a qualification with a saved context arrives', async () => {
    const w = mountIt()
    await w.setProps({
      defaultValue: [
        { paramName: 'cf1', qualContext: true, description: JSON.stringify(advanced()) },
      ],
    })
    await nextTick()
    const vs = w.findComponent({ name: 'ValueSelector' })
    expect(vs.props('source')).toMatchObject({ paramName: 'cf1', hidden: true })
  })

  it('builds a hierarchy for dependent fields', async () => {
    const options = [
      { id: 1, name: 'root' },
      { id: 2, name: 'kid', parentId: 1 },
    ]
    const w = mountIt()
    await w.setProps({
      defaultValue: [
        {
          paramName: 'dep',
          qualContext: true,
          description: JSON.stringify(
            advanced({ paramName: 'dep', customFieldType: 'dependent', options })
          ),
        },
      ],
    })
    await nextTick()
    const vs = w.findComponent({ name: 'ValueSelector' })
    const opts = vs.props('source').options
    expect(opts).toHaveLength(1)
    expect(opts[0].children.map((c) => c.id)).toEqual([2])
  })

  it('does not register the same source twice', async () => {
    const q = { paramName: 'cf1', qualContext: true, description: JSON.stringify(advanced()) }
    const w = mountIt()
    w.vm.$.setupState.value = [q]
    await nextTick()
    w.vm.$.setupState.value = [q, { paramName: 'status' }]
    await nextTick()
    expect(w.vm.$.setupState.allSources.filter((s) => s.paramName === 'cf1')).toHaveLength(1)
  })

  it('skips qualifications without a context description', async () => {
    const w = mountIt({ defaultValue: [{ paramName: 'status', qualContext: true }] })
    w.vm.$.setupState.value = [{ paramName: 'status' }]
    await nextTick()
    expect(w.vm.$.setupState.allSources.map((s) => s.paramName)).toEqual(['status', 'priority'])
  })

  it('opens the advanced selector, transforms its sources and adds the result', async () => {
    const w = mountIt({ excludeSearchParams: ['priority'] })
    param(w).vm.$emit('advanced-search-param-selected', { paramName: 'status' })
    await nextTick()
    expect(param(w).exists()).toBe(false)
    const adv = w.findComponent({ name: 'AdvancedValueSelector' })
    expect(adv.props('source')).toMatchObject({ paramName: 'status' })
    expect(
      adv
        .props('transformSourcesFn')([src('priority'), src('keep')])
        .map((s) => s.paramName)
    ).toEqual(['keep'])
    adv.vm.$emit('change', { paramName: 'status', value: 1 })
    await nextTick()
    expect(w.emitted('change').at(-1)[0].quals).toEqual([{ paramName: 'status', value: 1 }])
    expect(w.findComponent({ name: 'AdvancedValueSelector' }).exists()).toBe(false)
  })

  it('cancelling the advanced selector restores the param selector', async () => {
    const w = mountIt()
    param(w).vm.$emit('advanced-search-param-selected', { paramName: 'status' })
    await nextTick()
    w.findComponent({ name: 'AdvancedValueSelector' }).vm.$emit('cancel')
    await nextTick()
    expect(param(w).exists()).toBe(true)
  })

  it('transform returns fixed params untouched when provided', async () => {
    const fixed = [src('only')]
    const w = mountIt({ fixedSearchParams: fixed })
    expect(w.vm.$.setupState.transformSources([src('zzz')])).toEqual(fixed)
  })
})

describe('popup manager', () => {
  it('registers a destroySearchPopover hook once', () => {
    const additionalMethods = []
    const mk = () =>
      mount(Search, {
        props: { moduleName: 'request' },
        global: {
          provide: {
            searchBarContext: {
              getSupportData: vi.fn(),
              supportData: {},
              assetTypes: [],
              ciTypes: [],
            },
            popupContext: { additionalMethods },
          },
        },
      })
    wrappers.push(mk(), mk())
    expect(additionalMethods).toHaveLength(1)
    expect(typeof additionalMethods[0].destroySearchPopover).toBe('function')
  })
})
