import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { getConfigurableKeywordsApi } = vi.hoisted(() => ({
  getConfigurableKeywordsApi: vi.fn(),
}))

vi.mock('../placeholder-configure-api', () => ({
  getConfigurableKeywordsApi: (...a) => getConfigurableKeywordsApi(...a),
}))

import PlaceholderConfigureInput from '../placeholder-configure-input.vue'
import Constants from '@/constants'

// Local stub for MultipleFormItems — its default slot in the source dereferences
// `item.guid`; the auto-stub still renders the slot with `item=undefined`.
const MultipleFormItemsStub = {
  name: 'MultipleFormItems',
  template: '<div class="stub-MultipleFormItems"><slot name="add-item" :add="() => {}" /></div>',
}

const mountInput = (props = {}) =>
  shallowMountWithPlugins(PlaceholderConfigureInput, {
    props,
    global: { stubs: { MultipleFormItems: MultipleFormItemsStub } },
  })

describe('components/placeholder-configure/placeholder-configure-input.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getConfigurableKeywordsApi.mockResolvedValue([
      { keyword: '{#assetDetails#}', displayName: 'Asset Details' },
      { keyword: '{#taskDetails#}', displayName: 'Task Details' },
    ])
  })

  it('mounts with empty defaults', async () => {
    const w = mountInput()
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('fetches keywords on mount when isKeywordOptionsAvailable is false', async () => {
    mountInput({ moduleName: 'request' })
    await flushPromises()
    expect(getConfigurableKeywordsApi).toHaveBeenCalledWith('request', {
      definedPropertyType: 'print_template_type',
    })
  })

  it('does NOT fetch keywords when isKeywordOptionsAvailable is true', async () => {
    mountInput({ moduleName: 'request', isKeywordOptionsAvailable: true })
    await flushPromises()
    expect(getConfigurableKeywordsApi).not.toHaveBeenCalled()
  })

  it('forwards definedPropertyType to the API', async () => {
    mountInput({ moduleName: 'asset', definedPropertyType: 'custom_template' })
    await flushPromises()
    expect(getConfigurableKeywordsApi).toHaveBeenCalledWith('asset', {
      definedPropertyType: 'custom_template',
    })
  })

  it('localKeywordOptions is populated after fetch (key/text shape)', async () => {
    const w = mountInput({ moduleName: 'request' })
    await flushPromises()
    expect(w.vm.$.setupState.localKeywordOptions).toEqual([
      { key: '{#assetDetails#}', text: 'Asset Details' },
      { key: '{#taskDetails#}', text: 'Task Details' },
    ])
  })

  it('resolvedKeywordOptions prefers the keywordOptions prop when supplied', async () => {
    const propOptions = [{ key: '{#x#}', text: 'X' }]
    const w = mountInput({ keywordOptions: propOptions, isKeywordOptionsAvailable: true })
    await flushPromises()
    expect(w.vm.$.setupState.resolvedKeywordOptions).toEqual(propOptions)
  })

  it('resolvedKeywordOptions falls back to local list when prop is empty', async () => {
    const w = mountInput({ moduleName: 'request' })
    await flushPromises()
    expect(w.vm.$.setupState.resolvedKeywordOptions).toEqual([
      { key: '{#assetDetails#}', text: 'Asset Details' },
      { key: '{#taskDetails#}', text: 'Task Details' },
    ])
  })

  it('configurableKeywordList getter returns props.modelValue', async () => {
    const w = mountInput({
      modelValue: [{ keyword: '{#a#}' }],
      isKeywordOptionsAvailable: true,
    })
    await flushPromises()
    expect(w.vm.$.setupState.configurableKeywordList).toEqual([{ keyword: '{#a#}' }])
  })

  it('configurableKeywordList getter returns [] when modelValue is null', async () => {
    const w = mountInput({ modelValue: null, isKeywordOptionsAvailable: true })
    await flushPromises()
    expect(w.vm.$.setupState.configurableKeywordList).toEqual([])
  })

  it('configurableKeywordList setter emits update:modelValue with the array', async () => {
    const w = mountInput({ isKeywordOptionsAvailable: true })
    w.vm.$.setupState.configurableKeywordList = [{ keyword: '{#x#}', fields: [] }]
    expect(w.emitted('update:modelValue').slice(-1)[0]).toEqual([
      [{ keyword: '{#x#}', fields: [] }],
    ])
  })

  it('configurableKeywordList setter emits empty array when set to null', async () => {
    const w = mountInput({ isKeywordOptionsAvailable: true })
    w.vm.$.setupState.configurableKeywordList = null
    expect(w.emitted('update:modelValue').slice(-1)[0]).toEqual([[]])
  })

  it('configureKeywordModule maps SEND_TO_REPAIR to ASSET_MOVEMENT', async () => {
    const w = mountInput({
      moduleName: Constants.SEND_TO_REPAIR,
      isKeywordOptionsAvailable: true,
    })
    await flushPromises()
    expect(w.vm.$.setupState.configureKeywordModule).toBe(Constants.ASSET_MOVEMENT)
  })

  it('configureKeywordModule maps RETURN_FROM_REPAIR to ASSET_MOVEMENT', async () => {
    const w = mountInput({
      moduleName: Constants.RETURN_FROM_REPAIR,
      isKeywordOptionsAvailable: true,
    })
    await flushPromises()
    expect(w.vm.$.setupState.configureKeywordModule).toBe(Constants.ASSET_MOVEMENT)
  })

  it('configureKeywordModule maps ASSET_TRANSFER to ASSET_MOVEMENT', async () => {
    const w = mountInput({
      moduleName: Constants.ASSET_TRANSFER,
      isKeywordOptionsAvailable: true,
    })
    await flushPromises()
    expect(w.vm.$.setupState.configureKeywordModule).toBe(Constants.ASSET_MOVEMENT)
  })

  it('configureKeywordModule passes through other module names verbatim', async () => {
    const w = mountInput({ moduleName: 'request', isKeywordOptionsAvailable: true })
    await flushPromises()
    expect(w.vm.$.setupState.configureKeywordModule).toBe('request')
  })

  it('defaultData is { keyword: "", fields: [] }', async () => {
    const w = mountInput({ isKeywordOptionsAvailable: true })
    await flushPromises()
    expect(w.vm.$.setupState.defaultData).toEqual({ keyword: '', fields: [] })
  })
})
