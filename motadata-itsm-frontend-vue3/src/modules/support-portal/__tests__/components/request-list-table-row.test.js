import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => (k === 'in_progress' ? 'In Progress' : k),
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({ name: 'support-portal.view-request' }) }),
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))
vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  default: { name: 'ListTableCustomFieldValue', template: '<div />' },
}))
vi.mock('@modules/ticket/components/request-rating-view.vue', () => ({
  default: { name: 'RequestRatingView', template: '<div />' },
}))

import RequestListTableRow from '../../components/request-list-table-row.vue'

const SIGNATURE_COLUMN = {
  key: 'digitalSignatureApprovalStatus',
  name: 'Digital Signature Approval Status',
}

function mountRow(item, columns = [SIGNATURE_COLUMN]) {
  return shallowMount(RequestListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: 'request',
      item,
      selectedItemIds: [],
      onRowClick: vi.fn(),
      update: vi.fn(),
      columns,
      toggleSelectItem: vi.fn(),
    },
    global: { plugins: [createPinia()] },
  })
}

describe('request-list-table-row · digital signature status column', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders the translated signature status', () => {
    const wrapper = mountRow({ id: 1, digitalSignatureApprovalStatus: 'in_progress' })
    expect(wrapper.text()).toContain('In Progress')
  })

  it('falls back to --- when the record has no signature status', () => {
    const wrapper = mountRow({ id: 1, digitalSignatureApprovalStatus: null })
    expect(wrapper.text()).toContain('---')
  })

  it('has a render branch for the column — never the missing-slot fallback', () => {
    // The `v-else` fallback prints "Column Slot Missing!" for any column key the
    // row does not handle; that is what a column added to the picker but not here
    // would show.
    const wrapper = mountRow({ id: 1, digitalSignatureApprovalStatus: 'completed' })
    expect(wrapper.text()).not.toContain('Column Slot Missing')
  })

  it('still prints the missing-slot fallback for a genuinely unknown column', () => {
    const wrapper = mountRow({ id: 1 }, [{ key: 'someUnmappedKey', name: 'Unmapped' }])
    expect(wrapper.text()).toContain('Column Slot Missing')
  })
})
