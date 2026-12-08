/**
 * Test type: Component — digital-signature-wizard.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Test-mutable holders so we can override what the stub returns per-test.
// Vitest hoists `vi.mock` calls; closures inside setup() resolve __stubControl lazily.
const __stubControl = {
  validateResult: true,
  editorContent: '<p>edited</p>',
}

vi.mock('../../wizard/steps/template-details-step.vue', () => ({
  default: {
    name: 'TemplateDetailsStep',
    props: ['modelValue', 'module'],
    emits: ['update:modelValue', 'submit'],
    template: '<div class="stub-TemplateDetailsStep" />',
    setup(_, { expose }) {
      expose({
        validate: () => Promise.resolve(__stubControl.validateResult),
      })
    },
  },
}))

vi.mock('../../wizard/steps/document-setup-step.vue', () => ({
  default: {
    name: 'DocumentSetupStep',
    props: ['module', 'content', 'templateFile', 'signers', 'fields', 'sequentialSend'],
    template: '<div class="stub-DocumentSetupStep" />',
    setup(_, { expose }) {
      expose({
        validate: () => Promise.resolve(__stubControl.validateResult),
        getEditorContent: () => __stubControl.editorContent,
      })
    },
  },
}))

import Wizard from '../../wizard/digital-signature-wizard.vue'

function build(props = {}) {
  return mount(Wizard, {
    props: { module: 'request', ...props },
  })
}

describe('digital-signature-wizard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    __stubControl.validateResult = true
    __stubControl.editorContent = '<p>edited</p>'
  })

  it('starts on step 0 and last-step is false', async () => {
    const wrapper = build()
    await nextTick()
    expect(wrapper.vm.currentStep).toBe(0)
    expect(wrapper.vm.isLastStep).toBe(false)
  })

  it('handleSaveAndNext on step 0 advances to step 1 when validate passes', async () => {
    const wrapper = build()
    await nextTick()
    await wrapper.vm.handleSaveAndNext()
    expect(wrapper.vm.currentStep).toBe(1)
  })

  it('handleSaveAndNext does NOT advance when validate fails', async () => {
    __stubControl.validateResult = false
    const wrapper = build()
    await nextTick()
    await wrapper.vm.handleSaveAndNext()
    expect(wrapper.vm.currentStep).toBe(0)
  })

  it('goToStep allows backwards navigation only', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.currentStep = 1
    wrapper.vm.goToStep(0)
    expect(wrapper.vm.currentStep).toBe(0)
    wrapper.vm.goToStep(1)
    // forward navigation via goToStep is rejected
    expect(wrapper.vm.currentStep).toBe(0)
  })

  it('on last step, handleSaveAndNext emits "save" with payload (signerTabConfigs from fields)', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.currentStep = 1
    wrapper.vm.wizardData.signers = [
      {
        id: '1',
        signerAlias: 'Signer 1',
        type: 'ExternalUserSignerConfig',
        name: 'A',
        email: 'a@x',
      },
      {
        id: '2',
        signerAlias: 'Signer 2',
        type: 'ExternalUserSignerConfig',
        name: 'B',
        email: 'b@x',
      },
    ]
    wrapper.vm.wizardData.document.fields = [
      { signerId: '1', x: 100, y: 200, pageIndex: 0 },
      { signerId: '2', x: 50, y: 60, pageIndex: 1 },
    ]
    await wrapper.vm.handleSaveAndNext()
    const saved = wrapper.emitted('save')[0][0]
    const s1 = saved.signers.find((s) => s.id === '1')
    const s2 = saved.signers.find((s) => s.id === '2')
    expect(s1.signerTabConfigs).toEqual([{ xPosition: 100, yPosition: 200, pageNumber: 1 }])
    expect(s2.signerTabConfigs).toEqual([{ xPosition: 50, yPosition: 60, pageNumber: 2 }])
    expect(saved.document.content).toBe('<p>edited</p>')
  })

  it('on last step, falls back to wizardData.document.content when editor returns empty', async () => {
    __stubControl.editorContent = ''
    const wrapper = build()
    await nextTick()
    wrapper.vm.currentStep = 1
    wrapper.vm.wizardData.document.content = '<p>fallback</p>'
    await wrapper.vm.handleSaveAndNext()
    const saved = wrapper.emitted('save')[0][0]
    expect(saved.document.content).toBe('<p>fallback</p>')
  })

  it('cancel button click emits "cancel"', async () => {
    const wrapper = build()
    await nextTick()
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    const cancelBtn = buttons.find((b) => b.text().includes('cancel'))
    expect(cancelBtn).toBeTruthy()
    await cancelBtn.trigger('click')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('applyEditItem hydrates wizardData with provided data', async () => {
    const editItem = {
      id: 9,
      details: {
        name: 'X',
        description: 'd',
        module: 'change',
        providerId: 5,
      },
      signers: [{ id: 'a' }, { id: 'b' }],
      document: {
        content: '<p>existing</p>',
        fields: [{ x: 10 }],
        file: null,
      },
      sequentialSend: false,
      enabled: false,
    }
    const wrapper = build({ editItem })
    await nextTick()
    expect(wrapper.vm.wizardData.details.name).toBe('X')
    expect(wrapper.vm.wizardData.details.module).toBe('change')
    expect(wrapper.vm.wizardData.details.providerId).toBe(5)
    expect(wrapper.vm.wizardData.details.id).toBe(9)
    expect(wrapper.vm.wizardData.signers).toHaveLength(2)
    expect(wrapper.vm.wizardData.document.content).toBe('<p>existing</p>')
    expect(wrapper.vm.wizardData.sequentialSend).toBe(false)
    expect(wrapper.vm.wizardData.enabled).toBe(false)
  })

  it('applyEditItem coerces numeric provider strings to Number', async () => {
    const wrapper = build({
      editItem: {
        id: 1,
        details: { name: 'A', providerId: '17', module: 'request' },
        signers: [],
        document: { content: '', fields: [], file: null },
      },
    })
    await nextTick()
    expect(wrapper.vm.wizardData.details.providerId).toBe(17)
  })
})

/** The wizard chrome: step indicator, action buttons and the step bodies. */
describe('digital-signature-wizard chrome', () => {
  const stubs = {
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div><slot /></div>' },
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: ['title', 'backLink'],
      template: '<div class="hdr" />',
    },
    MSteps: {
      name: 'MSteps',
      props: { active: { type: Number, default: 0 } },
      template: '<div class="steps"><slot /></div>',
    },
    MStep: { name: 'MStep', props: ['title'], template: '<div class="step" v-bind="$attrs" />' },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false }, variant: { type: String, default: '' } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
  }

  const mountWizard = async (props = {}) => {
    const wrapper = mount(Wizard, { props: { module: 'request', ...props }, global: { stubs } })
    await nextTick()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    __stubControl.validateResult = true
    __stubControl.editorContent = '<p>edited</p>'
  })

  it('heads the page and links back to the template tab', async () => {
    const wrapper = await mountWizard()
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.props('title')).toBe('digital_signature_template')
    expect(header.props('backLink')).toEqual({
      name: 'digital-signature-provider',
      query: { tab: 'template' },
    })
  })

  it('shows both steps and marks the current one', async () => {
    const wrapper = await mountWizard()
    expect(wrapper.findAllComponents({ name: 'MStep' }).map((s) => s.props('title'))).toEqual([
      'template_details',
      'document_setup',
    ])
    expect(wrapper.findComponent({ name: 'MSteps' }).props('active')).toBe(0)
  })

  it('jumps back to a step from the step indicator', async () => {
    const wrapper = await mountWizard()
    await wrapper.vm.handleSaveAndNext()
    expect(wrapper.vm.currentStep).toBe(1)

    await wrapper.findAll('.step')[0].trigger('click')

    expect(wrapper.vm.currentStep).toBe(0)
    expect(wrapper.findComponent({ name: 'MSteps' }).props('active')).toBe(0)
  })

  it('labels the primary button "next" then "save" on the last step', async () => {
    const wrapper = await mountWizard()
    const primary = () => wrapper.findAll('button')[1]
    expect(primary().text()).toBe('next')

    await wrapper.vm.handleSaveAndNext()
    await nextTick()

    expect(primary().text()).toBe('save')
  })

  it('advances from the primary button', async () => {
    const wrapper = await mountWizard()

    await wrapper.findAll('button')[1].trigger('click')
    await nextTick()

    expect(wrapper.vm.currentStep).toBe(1)
  })

  it('shows the primary button as busy while saving', async () => {
    const wrapper = await mountWizard()
    wrapper.vm.saving = true
    await nextTick()

    expect(wrapper.findAllComponents({ name: 'MButton' })[1].props('loading')).toBe(true)
  })

  it('cancels from the cancel button', async () => {
    const wrapper = await mountWizard()

    await wrapper.findAll('button')[0].trigger('click')

    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('shows the details step first and the document step after advancing', async () => {
    const wrapper = await mountWizard()
    expect(wrapper.findComponent({ name: 'TemplateDetailsStep' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DocumentSetupStep' }).exists()).toBe(false)

    await wrapper.vm.handleSaveAndNext()
    await nextTick()

    expect(wrapper.findComponent({ name: 'TemplateDetailsStep' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'DocumentSetupStep' }).exists()).toBe(true)
  })

  it('advances when the details step asks to submit', async () => {
    const wrapper = await mountWizard()

    await wrapper.findComponent({ name: 'TemplateDetailsStep' }).vm.$emit('submit')
    await nextTick()

    expect(wrapper.vm.currentStep).toBe(1)
  })

  it('re-applies the edit item when the parent swaps it in', async () => {
    const wrapper = await mountWizard()

    await wrapper.setProps({
      editItem: { details: { name: 'Loaded' }, sequentialSend: false, enabled: true },
    })
    await nextTick()

    expect(wrapper.vm.wizardData.details.name).toBe('Loaded')
    expect(wrapper.vm.wizardData.sequentialSend).toBe(false)
    expect(wrapper.vm.wizardData.enabled).toBe(true)
  })
})
