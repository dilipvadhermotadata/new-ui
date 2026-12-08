import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const getPiiData = vi.hoisted(() => vi.fn())
const currentModule = vi.hoisted(() => ({ value: { getName: () => 'ticket' } }))
let nextId = 0

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/utils/id', () => ({ generateId: () => `gen-${++nextId}` }))
vi.mock('@/constants', () => ({ default: { AI_GOVERNANCE: 'ai_governance' } }))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getPiiSupportedDataApi: getPiiData,
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    get currentModule() {
      return currentModule.value
    },
  }),
}))
vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue', 'asTable', 'canAdd', 'defaultData'],
    emits: ['update:modelValue'],
    // renders the row slot with a real update/remove pair so the per-cell
    // handlers in the template are reachable
    template:
      '<tbody><slot v-for="(item, i) in modelValue" :key="i" :item="item" :update="(p) => onUpdate(i, p)" :remove="() => onRemove(i)" /></tbody>',
    setup(props, { emit }) {
      return {
        onUpdate: (i, patch) => {
          const next = props.modelValue.map((r, j) => (j === i ? { ...r, ...patch } : r))
          emit('update:modelValue', next)
        },
        onRemove: (i) =>
          emit(
            'update:modelValue',
            props.modelValue.filter((_, j) => j !== i)
          ),
      }
    },
  },
}))

import AdvancePiiTab from '../advance-pii-tab.vue'
import PredefinedPiiTab from '../predefined-pii-tab.vue'

const st = (w) => w.vm.$.setupState
const flush = async () => {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

// ── AdvancePiiTab ────────────────────────────────────────────────────────────

const mountAdvance = (props = {}) => shallowMount(AdvancePiiTab, { props })

describe('AdvancePiiTab — seeding', () => {
  beforeEach(() => {
    nextId = 0
  })

  it('shows one blank row when there is nothing to edit', () => {
    const rows = st(mountAdvance()).patterns
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name: '',
      pattern: '',
      scope: 'input',
      mode: 'mask',
      isNew: true,
    })
  })

  it('maps incoming patterns into editable rows', () => {
    const w = mountAdvance({
      modelValue: [
        {
          id: 'a',
          name: 'Card',
          pattern: '\\d{16}',
          description: 'card',
          scope: 'both',
          mode: 'block',
          enabled: true,
        },
      ],
    })
    expect(st(w).patterns[0]).toMatchObject({
      guid: 'a',
      name: 'Card',
      pattern: '\\d{16}',
      scope: 'both',
      mode: 'block',
      isNew: false,
    })
  })

  it('defaults every missing field on an incoming pattern', () => {
    const w = mountAdvance({ modelValue: [{}] })
    expect(st(w).patterns[0]).toMatchObject({
      name: '',
      pattern: '',
      description: '',
      scope: 'input',
      mode: 'mask',
    })
  })

  it('generates an id for a pattern that arrives without one', () => {
    const w = mountAdvance({ modelValue: [{ name: 'X' }] })
    expect(st(w).patterns[0].guid).toMatch(/^gen-/)
  })

  it('tolerates a null model', () => {
    expect(st(mountAdvance({ modelValue: null })).patterns).toHaveLength(1)
  })

  it('reseeds when the parent replaces the list', async () => {
    const w = mountAdvance()
    await w.setProps({ modelValue: [{ id: 'a', name: 'Card' }] })
    await flush()
    expect(st(w).patterns).toHaveLength(1)
    expect(st(w).patterns[0].name).toBe('Card')
  })
})

describe('AdvancePiiTab — emitting', () => {
  beforeEach(() => {
    nextId = 0
  })

  // the patterns watcher is not immediate, so the seed pass emits nothing —
  // an edit is what pushes the list back to the parent
  const edit = async (w, field = 'name', value = 'Card') => {
    st(w).patterns[0][field] = value
    await flush()
    return w.emitted('update:modelValue')
  }

  it('tags every emitted pattern as advanced', async () => {
    const w = mountAdvance()
    expect((await edit(w)).at(-1)[0][0]).toMatchObject({ type: 'advanced' })
  })

  it('strips the local-only fields before emitting', async () => {
    const w = mountAdvance()
    const emitted = (await edit(w)).at(-1)[0][0]
    expect(emitted.guid).toBeUndefined()
    expect(emitted.isNew).toBeUndefined()
  })

  it('emits nothing until a row actually changes', async () => {
    const w = mountAdvance()
    await flush()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('emits again on each further edit', async () => {
    const w = mountAdvance()
    const before = (await edit(w)).length
    const after = await edit(w, 'pattern', '\\d+')
    expect(after.length).toBeGreaterThan(before)
    expect(after.at(-1)[0][0].pattern).toBe('\\d+')
  })

  it('carries every editable field through to the parent', async () => {
    const w = mountAdvance()
    Object.assign(st(w).patterns[0], {
      name: 'Card',
      pattern: '\\d{16}',
      description: 'card number',
      scope: 'both',
      mode: 'block',
      enabled: false,
    })
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0][0]).toEqual({
      name: 'Card',
      pattern: '\\d{16}',
      description: 'card number',
      scope: 'both',
      mode: 'block',
      enabled: false,
      type: 'advanced',
    })
  })

  it('does not re-seed from the echo of its own emit', async () => {
    const w = mountAdvance()
    st(w).patterns[0].name = 'Local edit'
    await nextTick()
    const emitted = w.emitted('update:modelValue').at(-1)[0]
    await w.setProps({ modelValue: emitted })
    expect(st(w).patterns[0].name).toBe('Local edit')
  })
})

describe('AdvancePiiTab — editing rows', () => {
  beforeEach(() => {
    nextId = 0
  })

  it('adds a new blank row at the top', async () => {
    const w = mountAdvance({ modelValue: [{ id: 'a', name: 'Card' }] })
    st(w).addPattern()
    await flush()
    expect(st(w).patterns).toHaveLength(2)
    expect(st(w).patterns[0]).toMatchObject({ name: '', isNew: true })
    expect(st(w).patterns[1].name).toBe('Card')
  })

  it('marks a row settled once every field is filled', () => {
    const w = mountAdvance()
    const update = vi.fn()
    st(w).handlePatternBlur(
      { isNew: true, name: 'Card', pattern: '\\d+', description: 'card' },
      update
    )
    expect(update).toHaveBeenCalledWith({ isNew: false })
  })

  it('leaves a half-filled row marked new', () => {
    const w = mountAdvance()
    const update = vi.fn()
    st(w).handlePatternBlur({ isNew: true, name: 'Card', pattern: '', description: '' }, update)
    expect(update).not.toHaveBeenCalled()
  })

  it('leaves an already-settled row alone', () => {
    const w = mountAdvance()
    const update = vi.fn()
    st(w).handlePatternBlur(
      { isNew: false, name: 'Card', pattern: '\\d+', description: 'card' },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })
})

const rowStubs = {
  // the global FlotoCrudContainer and FlotoScrollView stubs render no slots,
  // which hides the whole pattern table
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'columns'],
    template: '<div class="crud"><slot name="list-items" :items="[]" /></div>',
  },
  MSwitch: {
    name: 'MSwitch',
    props: ['checked', 'disabled'],
    emits: ['update:checked'],
    template: '<button class="switch" />',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue', 'vid', 'rules', 'placeholder', 'disabled'],
    emits: ['update:modelValue', 'blur'],
    template: '<div class="form-item" />',
  },
  MButton: {
    name: 'MButton',
    props: ['disabled'],
    template: '<button class="btn"><slot /></button>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
}

const mountAdvanceRows = (props = {}) =>
  mount(AdvancePiiTab, { props, global: { stubs: rowStubs } })

const field = (w, suffix) =>
  w
    .findAllComponents({ name: 'FlotoFormItem' })
    .find((c) => (c.props('vid') || '').startsWith(suffix))

describe('AdvancePiiTab — row cells', () => {
  beforeEach(() => {
    nextId = 0
  })

  const ROW = [{ id: 'a', name: 'Card', pattern: '\\d+', description: 'card', enabled: true }]

  it('renders one row per pattern', () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    expect(w.findAll('.pattern-row')).toHaveLength(1)
  })

  it('flags a freshly added row', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    st(w).addPattern()
    await flush()
    expect(w.findAll('.new-pattern-row')).toHaveLength(1)
  })

  it.each([
    ['pattern-name', 'name', 'Credit card'],
    ['pattern-regex', 'pattern', '\\d{16}'],
    ['pattern-desc', 'description', 'a card number'],
  ])('writes the %s cell back onto the row', async (vid, key, value) => {
    const w = mountAdvanceRows({ modelValue: ROW })
    await field(w, vid).vm.$emit('update:modelValue', value)
    await flush()
    expect(st(w).patterns[0][key]).toBe(value)
  })

  it('writes the scope and mode cells back onto the row', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    await field(w, 'pattern-scope').vm.$emit('update:modelValue', 'both')
    await field(w, 'pattern-mode').vm.$emit('update:modelValue', 'block')
    await flush()
    expect(st(w).patterns[0]).toMatchObject({ scope: 'both', mode: 'block' })
  })

  it('toggles a row on or off', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('update:checked', false)
    await flush()
    expect(st(w).patterns[0].enabled).toBe(false)
  })

  it('treats a row with no enabled flag as on', () => {
    const w = mountAdvanceRows({ modelValue: [{ id: 'a', name: 'Card' }] })
    expect(w.findComponent({ name: 'MSwitch' }).props('checked')).toBe(true)
  })

  it('settles a row once its blur finds every field filled', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    expect(st(w).patterns[0].isNew).toBe(false)
    st(w).patterns[0].isNew = true
    await flush()
    await field(w, 'pattern-name').vm.$emit('blur')
    await flush()
    expect(st(w).patterns[0].isNew).toBe(false)
  })

  it('removes the row', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    // .btn also matches the header add button, so scope to the row
    await w.find('.pattern-row .btn').trigger('click')
    await flush()
    expect(st(w).patterns).toHaveLength(0)
  })

  it('adds a row from the header button', async () => {
    const w = mountAdvanceRows({ modelValue: ROW })
    await w.find('.btn').trigger('click')
    await flush()
    expect(st(w).patterns).toHaveLength(2)
    expect(w.findAll('.new-pattern-row')).toHaveLength(1)
  })

  it('offers neither add nor remove in read-only mode', () => {
    const w = mountAdvanceRows({ modelValue: ROW, disabled: true })
    expect(w.findAll('.btn')).toHaveLength(0)
  })

  it('disables every cell in read-only mode', () => {
    const w = mountAdvanceRows({ modelValue: ROW, disabled: true })
    expect(w.findComponent({ name: 'MSwitch' }).props('disabled')).toBe(true)
    w.findAllComponents({ name: 'FlotoFormItem' }).forEach((c) =>
      expect(c.props('disabled')).toBe(true)
    )
  })
})

describe('AdvancePiiTab — options and columns', () => {
  it('offers input, output and both as scopes', () => {
    expect(st(mountAdvance()).scopeOptions.map((o) => o.value)).toEqual(['input', 'output', 'both'])
  })

  it('offers mask and block as actions', () => {
    expect(st(mountAdvance()).actionOptions.map((o) => o.value)).toEqual(['mask', 'block'])
  })

  it('describes every editable column plus an actions column', () => {
    expect(st(mountAdvance()).tableColumns.map((c) => c.key)).toEqual([
      'enabled',
      'name',
      'pattern',
      'description',
      'scope',
      'mode',
      'actions',
    ])
  })

  it('serves an empty page, since the rows are held locally', async () => {
    await expect(st(mountAdvance()).fetchPatterns(10, 0)).resolves.toEqual({ data: [], total: 0 })
  })
})

// ── PredefinedPiiTab ─────────────────────────────────────────────────────────

const CATEGORIES = {
  categories: [
    {
      key: 'global',
      identifiers: [
        { name: 'email', displayName: 'Email Address', description: 'an email' },
        { name: 'phone', displayName: 'Phone Number', description: 'a phone number' },
      ],
    },
    {
      key: 'finance',
      identifiers: [{ name: 'iban', displayName: 'IBAN', description: 'bank account' }],
    },
  ],
}

const mountPredefined = async (props = {}) => {
  const w = shallowMount(PredefinedPiiTab, { props })
  await flush()
  return w
}

describe('PredefinedPiiTab — loading', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getPiiData.mockResolvedValue(CATEGORIES)
    currentModule.value = { getName: () => 'ticket' }
  })

  it('loads the supported identifiers on mount', async () => {
    const w = await mountPredefined()
    expect(getPiiData).toHaveBeenCalledWith('ai_governance')
    expect(st(w).piiCategories).toHaveLength(2)
    expect(st(w).loading).toBe(false)
  })

  it('accepts a bare array of categories', async () => {
    getPiiData.mockResolvedValue(CATEGORIES.categories)
    const w = await mountPredefined()
    expect(st(w).piiCategories).toHaveLength(2)
  })

  it('reports a load failure without throwing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getPiiData.mockRejectedValue(new Error('boom'))
    const w = await mountPredefined()
    expect(st(w).error).toBe('failed_to_load_pii_data')
    expect(st(w).piiCategories).toEqual([])
    expect(st(w).loading).toBe(false)
  })

  it('treats a response with no categories as empty', async () => {
    getPiiData.mockResolvedValue({ somethingElse: 1 })
    const w = await mountPredefined()
    expect(st(w).piiCategories).toEqual([])
  })

  it('ignores a second load while one is running', async () => {
    const w = await mountPredefined()
    st(w).loading = true
    await st(w).fetchPiiData()
    expect(getPiiData).toHaveBeenCalledTimes(1)
  })

  it('resolves the module from the prop, the store, then the fallback', async () => {
    expect(st(await mountPredefined({ moduleName: 'asset' })).moduleName).toBe('asset')
    expect(st(await mountPredefined()).moduleName).toBe('ticket')
    currentModule.value = null
    expect(st(await mountPredefined()).moduleName).toBe('ai-management')
  })
})

describe('PredefinedPiiTab — search', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getPiiData.mockResolvedValue(CATEGORIES)
  })

  it('shows every category when nothing is typed', async () => {
    const w = await mountPredefined()
    expect(st(w).filteredPiiCategories).toHaveLength(2)
    expect(st(w).filteredPiiCategories[0].filteredIdentifiers).toHaveLength(2)
  })

  it('matches on the display name', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = 'Email'
    await nextTick()
    expect(st(w).filteredPiiCategories).toHaveLength(1)
    expect(st(w).filteredPiiCategories[0].filteredIdentifiers[0].name).toBe('email')
  })

  it('matches on the raw name and on the description', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = 'iban'
    await nextTick()
    expect(st(w).filteredPiiCategories[0].key).toBe('finance')
    st(w).searchQuery = 'bank account'
    await nextTick()
    expect(st(w).filteredPiiCategories[0].key).toBe('finance')
  })

  it('ignores case and surrounding space', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = '   EMAIL   '
    await nextTick()
    expect(st(w).filteredPiiCategories[0].filteredIdentifiers[0].name).toBe('email')
  })

  it('drops categories with no match', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = 'nothing-matches'
    await nextTick()
    expect(st(w).filteredPiiCategories).toEqual([])
  })

  it('treats a whitespace-only query as no query', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = '   '
    await nextTick()
    expect(st(w).filteredPiiCategories).toHaveLength(2)
  })
})

describe('PredefinedPiiTab — selection', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getPiiData.mockResolvedValue(CATEGORIES)
  })

  it('seeds the selection from the parent', async () => {
    const w = await mountPredefined({
      modelValue: [{ name: 'email', mode: 'block', scope: 'both' }],
    })
    expect(st(w).isSelected('email')).toBe(true)
    expect(st(w).getIdentifierAction('email')).toBe('block')
    expect(st(w).getIdentifierScope('email')).toBe('both')
  })

  it('defaults mode and scope on a seeded entry that omits them', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }] })
    expect(st(w).getIdentifierAction('email')).toBe('mask')
    expect(st(w).getIdentifierScope('email')).toBe('input')
  })

  it('skips seeded entries with no name', async () => {
    const w = await mountPredefined({ modelValue: [{ mode: 'mask' }] })
    expect(st(w).selectedIdentifiers).toEqual({})
  })

  it('reads mask and input as the defaults for an unselected identifier', async () => {
    const w = await mountPredefined()
    expect(st(w).isSelected('email')).toBe(false)
    expect(st(w).getIdentifierAction('email')).toBe('mask')
    expect(st(w).getIdentifierScope('email')).toBe('input')
  })

  it('selects an identifier with the default treatment', async () => {
    const w = await mountPredefined()
    st(w).toggleIdentifier('email', true)
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([
      { name: 'email', mode: 'mask', scope: 'input', type: 'predefined' },
    ])
  })

  it('deselects an identifier', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }] })
    st(w).toggleIdentifier('email', false)
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  it('changes the action on a selected identifier', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }] })
    st(w).updateIdentifierAction('email', 'block')
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0][0].mode).toBe('block')
  })

  it('changes the scope on a selected identifier', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }] })
    st(w).updateIdentifierScope('email', 'output')
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0][0].scope).toBe('output')
  })

  it('falls back to the defaults when cleared', async () => {
    const w = await mountPredefined({
      modelValue: [{ name: 'email', mode: 'block', scope: 'both' }],
    })
    st(w).updateIdentifierAction('email', null)
    st(w).updateIdentifierScope('email', null)
    await flush()
    expect(w.emitted('update:modelValue').at(-1)[0][0]).toMatchObject({
      mode: 'mask',
      scope: 'input',
    })
  })

  it('ignores an action or scope change on an unselected identifier', async () => {
    const w = await mountPredefined()
    st(w).updateIdentifierAction('email', 'block')
    st(w).updateIdentifierScope('email', 'both')
    await flush()
    expect(st(w).selectedIdentifiers).toEqual({})
  })

  it('emits the identifiers in category order, not selection order', async () => {
    const w = await mountPredefined()
    st(w).toggleIdentifier('iban', true)
    st(w).toggleIdentifier('email', true)
    await flush()
    expect(
      w
        .emitted('update:modelValue')
        .at(-1)[0]
        .map((i) => i.name)
    ).toEqual(['email', 'iban'])
  })
})

describe('PredefinedPiiTab — category select-all', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getPiiData.mockResolvedValue(CATEGORIES)
  })

  it('selects every identifier in a category', async () => {
    const w = await mountPredefined()
    st(w).toggleSelectAll('global', true)
    await flush()
    expect(st(w).isAllSelected('global')).toBe(true)
    expect(st(w).getSelectedCount('global')).toBe(2)
  })

  it('clears every identifier in a category', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }, { name: 'phone' }] })
    st(w).toggleSelectAll('global', false)
    await flush()
    expect(st(w).getSelectedCount('global')).toBe(0)
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  it('reads as indeterminate on a partial selection', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }] })
    expect(st(w).isIndeterminate('global')).toBe(true)
    expect(st(w).isAllSelected('global')).toBe(false)
  })

  it('is neither full nor indeterminate when nothing is selected', async () => {
    const w = await mountPredefined()
    expect(st(w).isAllSelected('global')).toBe(false)
    expect(st(w).isIndeterminate('global')).toBe(false)
  })

  it('is not indeterminate once everything is selected', async () => {
    const w = await mountPredefined({ modelValue: [{ name: 'email' }, { name: 'phone' }] })
    expect(st(w).isIndeterminate('global')).toBe(false)
  })

  it('reports an unknown category as empty rather than throwing', async () => {
    const w = await mountPredefined()
    expect(st(w).getFilteredIdentifiersByCategory('nope')).toEqual([])
    expect(st(w).isAllSelected('nope')).toBe(false)
    expect(st(w).getSelectedCount('nope')).toBe(0)
  })

  it('only selects what the current search leaves visible', async () => {
    const w = await mountPredefined()
    st(w).searchQuery = 'Email'
    await nextTick()
    st(w).toggleSelectAll('global', true)
    await flush()
    expect(Object.keys(st(w).selectedIdentifiers)).toEqual(['email'])
  })

  it('offers input, output and both as scopes', async () => {
    expect(st(await mountPredefined()).scopeOptions.map((o) => o.value)).toEqual([
      'input',
      'output',
      'both',
    ])
  })
})
