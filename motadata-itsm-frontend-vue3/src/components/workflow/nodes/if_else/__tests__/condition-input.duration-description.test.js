import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
// The description is built with t('qualification_operator_value', { label, operator, value }).
// The params must survive into the string, or these assertions cannot see the value.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k} ${Object.values(p).join(' ')}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'id-1') }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ConditionInput from '../condition-input.vue'

const provide = {
  canvasContext: { selectedNode: {}, allNodes: [] },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

// "Created Date" is a dateTime attribute, but a duration operator (Exactly Next)
// makes the VALUE a duration in milliseconds — two different input types at once.
const qualificationOptions = [
  {
    value: 'created_at',
    text: 'Created Date',
    label: 'Created Date',
    valueType: 'long',
    inputType: 'dateTime',
    operators: [{ key: 'exactly_next', value: 'exactly_next', text: 'Exactly Next' }],
  },
]

const HOUR = 3600000

const mountDuration = (value) =>
  mountWithPlugins(ConditionInput, {
    props: {
      modelValue: {
        guid: 'o1',
        qualification: 'created_at',
        operator: 'exactly_next',
        value,
        valueType: 'long',
        operandType: 'property',
      },
      qualificationOptions,
      useDescription: true,
      showLabels: false,
      conditionSize: 3,
      operatorSize: 3,
      valueSize: 6,
    },
    global: { provide },
  })

describe('condition-input: duration description', () => {
  // The value was run through the DATE formatter, printing an epoch date (01/01/1970)
  // instead of the duration.
  it('does not render a duration as a date', async () => {
    const w = mountDuration(HOUR)
    const s = w.vm.$.setupState

    s.formDataValue = 2 * HOUR
    await nextTick()

    expect(s.inputType).toBe('duration')
    expect(s.description).toBeTruthy()
    expect(s.description).not.toMatch(/1970/)
  })

  // The child emits its display text AFTER this watcher runs, so reusing it rendered the
  // PREVIOUS value: 8 -> 9 showed 8, 9 -> 10 showed 9.
  it('does not render the previous value after a change', async () => {
    const w = mountDuration(8 * HOUR)
    const s = w.vm.$.setupState

    // Stale text from the previous value, exactly as the child would have left it.
    s.descriptionValue = 'STALE_PREVIOUS_TEXT'
    s.formDataValue = 9 * HOUR
    await nextTick()

    expect(s.description).toBeTruthy()
    expect(s.description).not.toMatch(/STALE_PREVIOUS_TEXT/)
  })
})
