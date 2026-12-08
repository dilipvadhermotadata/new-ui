import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid-1') }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import UpdateActionList from '../update-action-list.vue'

// Callers can pre-disable an option (create entry disables assetTypeId, which the asset type
// picker already sets). It must stay disabled, never be auto-seeded even when the API flags it
// mandatory, and a row saved for it before the change must stay removable.
const option = (value, extra = {}) => ({ value, label: value, type: 'setValue', ...extra })

function mountList({ modelValue = [], actionOptions = [] } = {}) {
  return mount(UpdateActionList, {
    props: { modelValue, actionOptions },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            attributes: { nodeActionPropKey: 'create_entry' },
            moduleName: 'asset_hardware',
          },
        },
      },
      stubs: {
        UpdateActionInput: true,
        // Global MTooltip stub drops the trigger slot, which holds the delete button.
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
      },
    },
  })
}

const rowOptions = (w) => w.findComponent({ name: 'UpdateActionInput' }).props('actionOptions')

const seededActions = (w) =>
  (w.emitted('update:modelValue')?.at(-1)?.[0] || []).map((a) => a.action)

describe('update-action-list — caller-disabled options', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps a caller-disabled option disabled even when no row uses it', () => {
    const w = mountList({
      modelValue: [{ guid: 'g1', action: 'name' }],
      actionOptions: [option('name'), option('assetTypeId', { disabled: true }), option('serial')],
    })
    const byValue = Object.fromEntries(rowOptions(w).map((o) => [o.value, o.disabled]))
    expect(byValue).toEqual({ name: true, assetTypeId: true, serial: false })
  })

  it('does not seed a mandatory option that is disabled', () => {
    const w = mountList({
      actionOptions: [
        option('name', { mandatory: true }),
        option('assetTypeId', { mandatory: true, disabled: true }),
      ],
    })
    expect(seededActions(w)).toEqual(['name'])
  })

  it('lets a saved row for a disabled mandatory option be removed', () => {
    const w = mountList({
      modelValue: [
        { guid: 'g1', action: 'assetTypeId' },
        { guid: 'g2', action: 'name' },
      ],
      actionOptions: [
        option('assetTypeId', { mandatory: true, disabled: true }),
        option('name', { mandatory: true }),
      ],
    })
    expect(w.find('#remove-action-btn-g1').classes()).not.toContain('invisible')
    expect(w.find('#remove-action-btn-g2').classes()).toContain('invisible')
  })
})
