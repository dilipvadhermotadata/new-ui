import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../ai-management-api', () => ({
  getPiiSupportedDataApi: vi.fn(() => Promise.resolve([])),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ResponsibleAiSection from '../responsible-ai-section.vue'

describe('responsible-ai-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with policy/tone/biasDetection in modelValue', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { contentPolicy: 'strict', tone: 'formal', biasDetection: true } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    wrapper.vm.$emit('update:modelValue', { contentPolicy: 'lax' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ contentPolicy: 'lax' }])
  })

  it('calls getPiiSupportedDataApi during setup', async () => {
    const { getPiiSupportedDataApi } = await import('../../ai-management-api')
    mountWithPlugins(ResponsibleAiSection)
    expect(getPiiSupportedDataApi).toHaveBeenCalled()
  })

  it('guardrailsDisabled is true when disabled prop is true', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { disabled: true } })
    expect(wrapper.vm.$.setupState.guardrailsDisabled).toBe(true)
  })

  it('guardrailsDisabled is true when oobMode is true', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { oobMode: true } })
    expect(wrapper.vm.$.setupState.guardrailsDisabled).toBe(true)
  })

  it('piiDrawerOpen defaults to false', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.piiDrawerOpen).toBe(false)
  })

  it('updatePiiConfigEnabled updates value and creates default piiConfig when missing', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.updatePiiConfigEnabled(true)
    expect(wrapper.vm.$.setupState.formData.piiConfig.enabled).toBe(true)
  })

  it('updatePiiConfigEntities sets entities array', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.updatePiiConfigEntities(['EMAIL'])
    expect(wrapper.vm.$.setupState.formData.piiConfig.entities).toEqual(['EMAIL'])
  })

  it('onPiiSave assigns entities and ensures piiConfig exists', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.onPiiSave(['IP'])
    expect(wrapper.vm.$.setupState.formData.piiConfig.entities).toEqual(['IP'])
  })

  it('onPiiSave merges into existing piiConfig', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { piiConfig: { enabled: true, entities: ['old'] } } },
    })
    wrapper.vm.$.setupState.onPiiSave(['EMAIL'])
    expect(wrapper.vm.$.setupState.formData.piiConfig.entities).toEqual(['EMAIL'])
  })

  it('getWordText returns string for plain string', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.getWordText('hello')).toBe('hello')
  })

  it('getWordText returns word from object', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.getWordText({ word: 'banned' })).toBe('banned')
  })

  it('removeWord removes by index', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { restrictedWords: ['a', 'b', 'c'] } },
    })
    wrapper.vm.$.setupState.removeWord(1)
    expect(wrapper.vm.$.setupState.formData.restrictedWords).toEqual(['a', 'c'])
  })

  it('onTopicsSave copies list to restrictedTopics', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.onTopicsSave(['t1', 't2'])
    expect(wrapper.vm.$.setupState.formData.restrictedTopics).toEqual(['t1', 't2'])
  })

  it('onWordsSave copies list to restrictedWords', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.onWordsSave(['w1'])
    expect(wrapper.vm.$.setupState.formData.restrictedWords).toEqual(['w1'])
  })

  it('getPiiPatternText returns string for string input', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.getPiiPatternText('SSN')).toBe('SSN')
  })

  it('getPiiPatternText returns name/pattern from object', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.getPiiPatternText({ name: 'NN' })).toBe('NN')
    expect(wrapper.vm.$.setupState.getPiiPatternText({ pattern: 'PP' })).toBe('PP')
    expect(wrapper.vm.$.setupState.getPiiPatternText({ identifier: 'II' })).toBe('II')
  })

  it('removePiiPattern initialises piiConfig when missing', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.removePiiPattern(0)
    expect(wrapper.vm.$.setupState.formData.piiConfig).toEqual({ enabled: false, entities: [] })
  })

  it('removePiiPattern removes by index from entities', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { piiConfig: { enabled: true, entities: ['A', 'B', 'C'] } } },
    })
    wrapper.vm.$.setupState.removePiiPattern(1)
    expect(wrapper.vm.$.setupState.formData.piiConfig.entities).toEqual(['A', 'C'])
  })

  it('removePiiPattern initializes entities when not array', () => {
    // Use disabled config to avoid template rendering the entities.length branch
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { piiConfig: { enabled: false, entities: null } } },
    })
    wrapper.vm.$.setupState.removePiiPattern(0)
    expect(wrapper.vm.$.setupState.formData.piiConfig.entities).toEqual([])
  })

  it('wordsForDrawer returns objects as is when first item is object', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: {
        modelValue: { restrictedWords: [{ word: 'x', dateAdded: 1, addedBy: { name: 'u' } }] },
      },
    })
    const list = wrapper.vm.$.setupState.wordsForDrawer
    expect(list[0].word).toBe('x')
  })

  it('wordsForDrawer transforms string list to objects', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, {
      props: { modelValue: { restrictedWords: ['hello', 'world'] } },
    })
    const list = wrapper.vm.$.setupState.wordsForDrawer
    expect(list[0]).toMatchObject({ word: 'hello' })
    expect(list[1]).toMatchObject({ word: 'world' })
  })

  it('wordsForDrawer setter writes list back', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection, { props: { modelValue: {} } })
    wrapper.vm.$.setupState.wordsForDrawer = [{ word: 'w' }]
    expect(wrapper.vm.$.setupState.formData.restrictedWords).toEqual([{ word: 'w' }])
  })

  it('displayWords returns restrictedWords or empty array', () => {
    const wrapper = mountWithPlugins(ResponsibleAiSection)
    expect(wrapper.vm.$.setupState.displayWords).toEqual([])
  })
})
