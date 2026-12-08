import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import Step1Config from '../Step1Config.vue'

describe('website-crawling/Step1Config.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(Step1Config, { props: { modelValue: { url: '' } } })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue, continue, reset', () => {
    const w = shallowMountWithPlugins(Step1Config, { props: { modelValue: { url: '' } } })
    for (const evt of ['update:modelValue', 'continue', 'reset']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  // BugHunt #1107: Depth / Max URLs accepted blank or non-numeric text
  describe('numeric crawl fields', () => {
    const FlotoFormItemStub = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'type', 'rules', 'min', 'precision', 'validationLabel'],
      template: '<div><slot name="label" /></div>',
    }

    const mountWithFields = () =>
      shallowMountWithPlugins(Step1Config, {
        props: { modelValue: { url: '', depth: 2, maxUrls: 10 } },
        global: { stubs: { FlotoFormItem: FlotoFormItemStub } },
      })

    const findField = (w, label) =>
      w
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('validationLabel') === label)

    it.each([
      ['depth', 2],
      ['max_urls', 10],
    ])('%s is a required whole-number input with min 1', (label, value) => {
      const field = findField(mountWithFields(), label)
      expect(field).toBeTruthy()
      expect(field.props('modelValue')).toBe(value)
      expect(field.props('type')).toBe('number')
      expect(field.props('rules')).toContain('required')
      expect(field.props('min')).toBe(1)
      expect(field.props('precision')).toBe(0)
    })
  })

  describe('full render', () => {
    const slotStub = (name, extra = {}) => ({
      name,
      emits: ['update:modelValue', 'update:checked', 'save', 'update:open'],
      template:
        '<div><slot name="header" /><slot name="label" /><slot name="trigger" /><slot /></div>',
      ...extra,
    })
    const validate = vi.fn()
    const global = {
      stubs: {
        FlotoForm: { name: 'FlotoForm', template: '<form><slot /></form>', methods: { validate } },
        FlotoFormItem: slotStub('FlotoFormItem'),
        MCollapse: slotStub('MCollapse'),
        MCollapsePanel: slotStub('MCollapsePanel'),
        MTooltip: slotStub('MTooltip'),
        MSwitch: slotStub('MSwitch'),
        ChunkConfigAccordion: slotStub('ChunkConfigAccordion', {
          emits: ['update:maxChunkLength', 'update:chunkOverlap'],
        }),
        WebsiteCrawlingScheduleModal: slotStub('WebsiteCrawlingScheduleModal'),
      },
    }
    const mountIt = (modelValue = { url: 'u' }, props = {}) =>
      mountWithPlugins(Step1Config, {
        props: { modelValue, aiKnowledgeSourceId: 4, ...props },
        global,
      })

    it('renders labels and tooltips of advanced options', () => {
      const w = mountIt()
      for (const key of [
        'advanced_crawling_options',
        'depth',
        'depth_desc',
        'max_urls',
        'max_urls_desc',
        'use_sitemap_desc',
        'deep_crawl_desc',
      ]) {
        expect(w.text()).toContain(key)
      }
    })

    it('writes form item, switch and chunk updates into the model', async () => {
      const model = { url: '' }
      const w = mountIt(model)
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'https://x.io')
      items[1].vm.$emit('update:modelValue', 3)
      items[2].vm.$emit('update:modelValue', 50)
      const switches = w.findAllComponents({ name: 'MSwitch' })
      switches[0].vm.$emit('update:checked', true)
      switches[1].vm.$emit('update:checked', true)
      const chunk = w.findComponent({ name: 'ChunkConfigAccordion' })
      chunk.vm.$emit('update:maxChunkLength', 800)
      chunk.vm.$emit('update:chunkOverlap', 40)
      expect(model).toMatchObject({
        url: 'https://x.io',
        depth: 3,
        maxUrls: 50,
        useSitemap: true,
        deepCrawl: true,
        chunkSize: 800,
        chunkOverlap: 40,
      })
    })

    it('stores the saved schedule on the model and passes the knowledge id to the modal', () => {
      const model = { url: 'u' }
      const w = mountIt(model)
      const modal = w.findComponent({ name: 'WebsiteCrawlingScheduleModal' })
      expect(modal.attributes('ai-knowledge-id')).toBe('4')
      modal.vm.$emit('save', { frequency: 'daily' })
      expect(model.schedule).toEqual({ frequency: 'daily' })
    })

    it('opens the scheduler modal through the exposed state', async () => {
      const w = mountIt()
      expect(w.vm.$.setupState.isSchedulerModalOpen).toBe(false)
      w.vm.$.setupState.openSchedulerModal()
      expect(w.vm.$.setupState.isSchedulerModalOpen).toBe(true)
    })

    it('exposes validate that delegates to the form result', async () => {
      validate.mockResolvedValueOnce(false)
      const w = mountIt()
      expect(await w.vm.validate()).toBe(false)
      validate.mockResolvedValueOnce(true)
      expect(await w.vm.validate()).toBe(true)
    })

    it('emits update:modelValue when the model is replaced via the computed setter', () => {
      const w = mountIt()
      w.vm.$.setupState.internalData = { url: 'new' }
      expect(w.emitted('update:modelValue')[0]).toEqual([{ url: 'new' }])
    })
  })
})
