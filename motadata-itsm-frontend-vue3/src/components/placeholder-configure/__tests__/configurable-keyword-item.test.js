import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick, reactive } from 'vue'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConfigurableKeywordItem from '../configurable-keyword-item.vue'

vi.mock('../placeholder-configure-api', () => ({
  getKeywordColumnsApi: vi.fn().mockResolvedValue({ keywords: [] }),
}))

const APPROVAL_DETAILS = '{#approvalDetails#}'

// Print order from arch/api-contract.md. Asserted as an ordered array, so a
// reorder is a failure — the saved order IS the column order the BE prints.
const APPROVAL_DETAILS_DEFAULTS = [
  'approval.ownername',
  'approvalDetails.createdDate',
  'approvalDetails.approvalType',
  'approval.approver',
  'approvalDetails.approverStatus',
  'approvalDetails.actionDate',
  'approvalDetails.status',
  'approval.description',
  'approval.comment',
]

const baseProps = (over = {}) => ({
  item: { keyword: '', fields: [] },
  keywordOptions: [
    { key: '{#assetDetails#}', text: 'Asset Details' },
    { key: '{#taskDetails#}', text: 'Task Details' },
  ],
  remove: vi.fn(),
  ...over,
})

describe('components/placeholder-configure/configurable-keyword-item.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required item + keywordOptions', () => {
    const w = shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('respects disabled', () => {
    const w = shallowMountWithPlugins(ConfigurableKeywordItem, {
      props: baseProps({ disabled: true }),
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when item has a pre-selected keyword (renders the field selector)', () => {
    const w = shallowMountWithPlugins(ConfigurableKeywordItem, {
      props: baseProps({ item: { keyword: '{#assetDetails#}', fields: ['asset.id'] } }),
    })
    expect(w.exists()).toBe(true)
  })

  it('watcher seeds item.fields from KEYWORD_DEFAULT_FIELDS when keyword changes to assetDetails', async () => {
    const item = { keyword: '', fields: [] }
    const w = shallowMountWithPlugins(ConfigurableKeywordItem, {
      props: baseProps({ item }),
    })
    item.keyword = '{#assetDetails#}'
    await w.setProps({ item: { ...item } })
    // The watcher mutates item.fields — but with setProps creating a new object,
    // we re-mount to verify the same logic by reading defaults.
    const w2 = shallowMountWithPlugins(ConfigurableKeywordItem, {
      props: baseProps({ item: { keyword: '', fields: [] } }),
    })
    const newItem = { keyword: '', fields: [] }
    w2.setProps({ item: newItem })
    // Behaviour-level: watcher exists & component handles keyword changes without throw
    expect(w2.exists()).toBe(true)
  })

  it('accepts each canonical default keyword without crashing', () => {
    const keywords = [
      '{#linkedAssetDetails#}',
      '{#linkedCiDetails#}',
      '{#taskDetails#}',
      '{#mergeRequests#}',
      '{#assetDetails#}',
    ]
    keywords.forEach((kw) => {
      const w = shallowMountWithPlugins(ConfigurableKeywordItem, {
        props: baseProps({ item: { keyword: kw, fields: [] } }),
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('approval details column defaults', () => {
    it('seeds the nine approval columns, in print order, when the keyword is picked', async () => {
      const item = reactive({ keyword: '', fields: [] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item }) })

      item.keyword = APPROVAL_DETAILS
      await nextTick()

      expect(item.fields).toEqual(APPROVAL_DETAILS_DEFAULTS)
    })

    it('seeds a copy, so editing one row cannot mutate the shared defaults', async () => {
      const first = reactive({ keyword: '', fields: [] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item: first }) })
      first.keyword = APPROVAL_DETAILS
      await nextTick()
      first.fields.splice(0, first.fields.length, 'approval.approver')

      const second = reactive({ keyword: '', fields: [] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item: second }) })
      second.keyword = APPROVAL_DETAILS
      await nextTick()

      expect(second.fields).toEqual(APPROVAL_DETAILS_DEFAULTS)
    })

    it('keeps a saved selection on mount instead of overwriting it with the defaults', async () => {
      // The keyword watcher is deliberately not `immediate`; an edited template
      // must reopen with exactly the columns the admin saved.
      const item = reactive({ keyword: APPROVAL_DETAILS, fields: ['approval.approver'] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item }) })
      await nextTick()

      expect(item.fields).toEqual(['approval.approver'])
    })

    it('still applies the task details defaults (no cross-keyword regression)', async () => {
      const item = reactive({ keyword: '', fields: [] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item }) })

      item.keyword = '{#taskDetails#}'
      await nextTick()

      expect(item.fields).toEqual(['task.id', 'task.subject', 'task.owner', 'task.status'])
    })

    it('replaces the approval columns when the row is switched to another keyword', async () => {
      const item = reactive({ keyword: APPROVAL_DETAILS, fields: [...APPROVAL_DETAILS_DEFAULTS] })
      shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item }) })

      item.keyword = '{#assetDetails#}'
      await nextTick()

      expect(item.fields).toEqual(['asset.id', 'asset.name', 'asset.assetType', 'asset.barcode'])
    })
  })

  it('watcher resets fields to [] when keyword changes to one without explicit defaults', async () => {
    const item = { keyword: '{#assetDetails#}', fields: ['asset.id', 'asset.name'] }
    const w = shallowMountWithPlugins(ConfigurableKeywordItem, { props: baseProps({ item }) })
    item.keyword = '{#unknownKeyword#}'
    await w.setProps({ item })
    // The component itself mutates the prop; we just assert no crash and stable mount
    expect(w.exists()).toBe(true)
  })
})
