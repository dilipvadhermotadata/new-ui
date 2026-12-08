/**
 * Cross-cutting integration — wizard step 1 → step 2 → save.
 * Validates that when both steps validate and the user reaches the last step,
 * handleSaveAndNext emits a "save" payload that maps fields → signerTabConfigs
 * with 1-based pageNumber.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Test-mutable holders for stub behaviour
const __ctrl = {
  validateResult: true,
  editorContent: '<p>final</p>',
}

vi.mock(
  '../../components/wizard/steps/template-details-step.vue',
  () => ({
    default: {
      name: 'TemplateDetailsStep',
      props: ['modelValue', 'module'],
      template: '<div class="stub-TemplateDetailsStep" />',
      setup(_, { expose }) {
        expose({ validate: () => Promise.resolve(__ctrl.validateResult) })
      },
    },
  })
)

vi.mock(
  '../../components/wizard/steps/document-setup-step.vue',
  () => ({
    default: {
      name: 'DocumentSetupStep',
      props: [
        'module',
        'content',
        'templateFile',
        'signers',
        'fields',
        'sequentialSend',
      ],
      template: '<div class="stub-DocumentSetupStep" />',
      setup(_, { expose }) {
        expose({
          validate: () => Promise.resolve(__ctrl.validateResult),
          getEditorContent: () => __ctrl.editorContent,
        })
      },
    },
  })
)

import Wizard from '../../components/wizard/digital-signature-wizard.vue'

describe('template wizard end-to-end save (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    __ctrl.validateResult = true
    __ctrl.editorContent = '<p>final</p>'
  })

  it('happy path: step 0 → step 1 → save with mapped signerTabConfigs', async () => {
    const wrapper = mount(Wizard, { props: { module: 'request' } })
    await nextTick()

    // step 0 → step 1
    expect(wrapper.vm.currentStep).toBe(0)
    await wrapper.vm.handleSaveAndNext()
    expect(wrapper.vm.currentStep).toBe(1)

    // populate signers + fields and trigger save
    wrapper.vm.wizardData.signers = [
      {
        id: 'a',
        signerAlias: 'Signer 1',
        type: 'ExternalUserSignerConfig',
        name: 'Alice',
        email: 'a@x',
      },
      {
        id: 'b',
        signerAlias: 'Signer 2',
        type: 'ExternalUserSignerConfig',
        name: 'Bob',
        email: 'b@x',
      },
    ]
    wrapper.vm.wizardData.document.fields = [
      { signerId: 'a', x: 10, y: 20, pageIndex: 0 },
      { signerId: 'a', x: 30, y: 40, pageIndex: 1 },
      { signerId: 'b', x: 50, y: 60, pageIndex: 2 },
    ]

    await wrapper.vm.handleSaveAndNext()
    const payload = wrapper.emitted('save')[0][0]

    // Editor wins over wizardData.document.content
    expect(payload.document.content).toBe('<p>final</p>')

    const a = payload.signers.find((s) => s.id === 'a')
    const b = payload.signers.find((s) => s.id === 'b')
    expect(a.signerTabConfigs).toEqual([
      { xPosition: 10, yPosition: 20, pageNumber: 1 },
      { xPosition: 30, yPosition: 40, pageNumber: 2 },
    ])
    expect(b.signerTabConfigs).toEqual([
      { xPosition: 50, yPosition: 60, pageNumber: 3 },
    ])
  })

  it('aborts and stays on the current step when validate fails', async () => {
    __ctrl.validateResult = false
    const wrapper = mount(Wizard, { props: { module: 'request' } })
    await nextTick()
    await wrapper.vm.handleSaveAndNext()
    expect(wrapper.vm.currentStep).toBe(0)
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  it('save defaults missing field xPosition/yPosition/pageIndex to 0', async () => {
    const wrapper = mount(Wizard, { props: { module: 'request' } })
    await nextTick()
    await wrapper.vm.handleSaveAndNext()
    wrapper.vm.wizardData.signers = [
      {
        id: 'x',
        signerAlias: 'S',
        type: 'ExternalUserSignerConfig',
        name: 'A',
        email: 'a@x',
      },
    ]
    wrapper.vm.wizardData.document.fields = [{ signerId: 'x' }]
    await wrapper.vm.handleSaveAndNext()
    const payload = wrapper.emitted('save')[0][0]
    expect(payload.signers[0].signerTabConfigs).toEqual([
      { xPosition: 0, yPosition: 0, pageNumber: 1 },
    ])
  })
})
