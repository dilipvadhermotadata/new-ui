import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid-1') }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import UpdateActionList from '../update-action-list.vue'

// UPDATE nodes never auto-seed mandatory fields, so they used to open with an empty list.
// A single blank attribute row is seeded once so there's a field ready to fill; CREATE
// nodes are untouched (they get their own default/mandatory fields elsewhere).
const UPDATE_KEY = 'update_incident'
const CREATE_KEY = 'create_incident'

function mountList({ modelValue = [], nodeActionPropKey = UPDATE_KEY, actionOptions = [] } = {}) {
  return mount(UpdateActionList, {
    props: { modelValue, actionOptions },
    global: {
      provide: {
        canvasContext: {
          selectedNode: { attributes: { nodeActionPropKey }, moduleName: 'request' },
        },
      },
      stubs: { UpdateActionInput: true },
    },
  })
}

const setup = (w) => w.vm.$.setupState

describe('update-action-list — default blank field (update node)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('seeds ONE blank field for an update node opened with an empty list', () => {
    const w = mountList({ modelValue: [], nodeActionPropKey: UPDATE_KEY })
    expect(setup(w).formData).toHaveLength(1)
    expect(setup(w).formData[0]).toEqual({ guid: 'gid-1' })
  })

  it('emits update:modelValue with the seeded blank field', () => {
    const w = mountList({ modelValue: [], nodeActionPropKey: UPDATE_KEY })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toEqual([{ guid: 'gid-1' }])
  })

  it('does NOT seed when the update node already has fields (keeps saved data)', () => {
    const existing = [{ guid: 'existing-1', action: 'priority' }]
    const w = mountList({ modelValue: existing, nodeActionPropKey: UPDATE_KEY })
    expect(setup(w).formData).toHaveLength(1)
    expect(setup(w).formData[0].guid).toBe('existing-1')
  })

  it('does NOT seed a blank for a create node (empty list stays empty)', () => {
    const w = mountList({ modelValue: [], nodeActionPropKey: CREATE_KEY, actionOptions: [] })
    expect(setup(w).formData).toHaveLength(0)
  })
})
