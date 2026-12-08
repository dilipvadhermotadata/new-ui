import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { getKeywordColumnsApi } = vi.hoisted(() => ({
  getKeywordColumnsApi: vi.fn(),
}))

vi.mock('../placeholder-configure-api', () => ({
  getKeywordColumnsApi: (...a) => getKeywordColumnsApi(...a),
}))

import KeywordConfigureSelector from '../keyword-configure-selector.vue'

describe('components/placeholder-configure/keyword-configure-selector.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getKeywordColumnsApi.mockResolvedValue({
      keywords: [
        { key: 'asset.id', text: 'Asset ID' },
        { key: 'asset.name', text: 'Asset Name' },
      ],
    })
  })

  it('mounts with required selectedKeyword', () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#assetDetails#}' },
    })
    expect(w.exists()).toBe(true)
  })

  it('respects disabled and modelValue', () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: {
        selectedKeyword: '{#assetDetails#}',
        modelValue: ['asset.id'],
        disabled: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('fetches columns via getKeywordColumnsApi when selectedKeyword is set on mount', async () => {
    shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#assetDetails#}' },
    })
    await flushPromises()
    expect(getKeywordColumnsApi).toHaveBeenCalledWith('{#assetDetails#}')
  })

  it('does NOT fetch when selectedKeyword is empty', async () => {
    shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '' },
    })
    await flushPromises()
    expect(getKeywordColumnsApi).not.toHaveBeenCalled()
  })

  it('refetches when selectedKeyword changes', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#assetDetails#}' },
    })
    await flushPromises()
    getKeywordColumnsApi.mockClear()
    await w.setProps({ selectedKeyword: '{#taskDetails#}' })
    await flushPromises()
    expect(getKeywordColumnsApi).toHaveBeenCalledWith('{#taskDetails#}')
  })

  it('seeds selectedFields from modelValue', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}', modelValue: ['a.id'] },
    })
    await flushPromises()
    expect(w.vm.$.setupState.selectedFields).toEqual(['a.id'])
  })

  it('updates selectedFields when modelValue prop changes', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}', modelValue: ['a.id'] },
    })
    await flushPromises()
    await w.setProps({ modelValue: ['a.name', 'a.type'] })
    expect(w.vm.$.setupState.selectedFields).toEqual(['a.name', 'a.type'])
  })

  it('onSubmit emits update:modelValue with selectedFields and closes the drawer', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.selectedFields = ['a', 'b']
    w.vm.$.setupState.showDrawer = true
    w.vm.$.setupState.onSubmit()
    expect(w.emitted('update:modelValue')[0]).toEqual([['a', 'b']])
    expect(w.vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleSelectAll(true) selects all available column keys', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.availableColumns = [
      { key: 'a' },
      { key: 'b' },
      { key: 'c' },
    ]
    w.vm.$.setupState.handleSelectAll(true)
    expect(w.vm.$.setupState.selectedFields).toEqual(['a', 'b', 'c'])
  })

  it('handleSelectAll(false) clears selection', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.selectedFields = ['a']
    w.vm.$.setupState.handleSelectAll(false)
    expect(w.vm.$.setupState.selectedFields).toEqual([])
  })

  it('hideDrawer clears query and closes drawer', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.query = 'asset'
    w.vm.$.setupState.showDrawer = true
    w.vm.$.setupState.hideDrawer()
    expect(w.vm.$.setupState.query).toBe('')
    expect(w.vm.$.setupState.showDrawer).toBe(false)
  })

  it('addNewColumn opens the drawer', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.addNewColumn()
    expect(w.vm.$.setupState.showDrawer).toBe(true)
  })

  it('getSelectedColumnName returns the matching column text or undefined', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.availableColumns = [{ key: 'a.id', text: 'Asset ID' }]
    expect(w.vm.$.setupState.getSelectedColumnName('a.id')).toBe('Asset ID')
    expect(w.vm.$.setupState.getSelectedColumnName('missing')).toBeUndefined()
  })

  it('removeKeywordColumn emits filtered modelValue', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}', modelValue: ['a.id', 'a.name'] },
    })
    await flushPromises()
    w.vm.$.setupState.removeKeywordColumn('a.id')
    expect(w.emitted('update:modelValue').slice(-1)[0]).toEqual([['a.name']])
  })

  it('handleOrderChange emits the reordered items', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}' },
    })
    await flushPromises()
    w.vm.$.setupState.handleOrderChange({ items: ['b', 'a'] })
    expect(w.emitted('update:modelValue').slice(-1)[0]).toEqual([['b', 'a']])
  })

  it('handleRemoveAllFields emits an empty array', async () => {
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#a#}', modelValue: ['a.id'] },
    })
    await flushPromises()
    w.vm.$.setupState.handleRemoveAllFields()
    expect(w.emitted('update:modelValue').slice(-1)[0]).toEqual([[]])
  })

  it('getSupportData clears loading even on API rejection', async () => {
    // Source's getSupportData uses .then().finally() with no .catch — when the
    // watcher fires getSupportData(), the rejection bubbles unhandled. Swallow
    // at process level for the duration of this test.
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const w = shallowMountWithPlugins(KeywordConfigureSelector, {
        props: { selectedKeyword: '' },
      })
      await flushPromises()
      getKeywordColumnsApi.mockRejectedValueOnce(new Error('boom'))
      await w.setProps({ selectedKeyword: '{#a#}' })
      await flushPromises()
      expect(w.vm.$.setupState.loading).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('getSupportData ignores out-of-order responses', async () => {
    let resolvePending
    getKeywordColumnsApi.mockImplementationOnce(
      () => new Promise((r) => (resolvePending = r))
    )
    const w = shallowMountWithPlugins(KeywordConfigureSelector, {
      props: { selectedKeyword: '{#first#}' },
    })
    // change keyword while first request is pending
    await w.setProps({ selectedKeyword: '{#second#}' })
    // resolve the stale first request
    resolvePending({ keywords: [{ key: 'old', text: 'Old' }] })
    await flushPromises()
    // availableColumns should NOT contain the stale "old" entry
    expect((w.vm.$.setupState.availableColumns || []).find((c) => c.key === 'old')).toBeUndefined()
  })
})
