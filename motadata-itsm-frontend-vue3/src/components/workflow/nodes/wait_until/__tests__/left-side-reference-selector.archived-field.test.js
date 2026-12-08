import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import LeftSideReferenceSelector from '../left-side-reference-selector.vue'

const mountInput = (props) =>
  shallowMountWithPlugins(LeftSideReferenceSelector, {
    props: { modelValue: '', ...props },
    global: {
      provide: {
        canvasContext: { selectedNode: {}, allNodes: [], allConnections: [] },
        workflowContext: { workflow: { moduleName: 'request' } },
      },
      stubs: {
        MPopover: { template: '<div><slot name="trigger" /></div>' },
        MInput: { name: 'MInput', props: ['placeholder', 'modelValue'], template: '<input />' },
      },
    },
  }).findComponent({ name: 'MInput' })

describe('left-side-reference-selector.vue archived label', () => {
  it('shows the archived label in place of the reference path', () => {
    const input = mountInput({ archivedLabel: 'Cost centre (Archived)', placeholder: 'Pick' })
    expect(input.props('placeholder')).toBe('Cost centre (Archived)')
    expect(input.props('modelValue')).toBe('')
  })

  it('keeps the normal placeholder otherwise', () => {
    expect(mountInput({ placeholder: 'Pick' }).props('placeholder')).toBe('Pick')
  })
})
