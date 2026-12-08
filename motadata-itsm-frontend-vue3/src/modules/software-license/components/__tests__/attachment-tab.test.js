/**
 * Test type: Component
 * Covers: components/attachment-tab.vue — rows across the three typed slots,
 * type filter, search, delete payload, add drawer wiring
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/components/attachments/useAttachmentActions', () => ({
  useAttachmentActions: () => ({
    urlFor: (f) => `url:${f.refFileName}`,
    download: vi.fn(),
    isDownloading: () => false,
  }),
}))
vi.mock('../attachment-drawer.vue', () => ({
  default: {
    name: 'AttachmentDrawer',
    props: ['open', 'resource', 'updateApi', 'initialType'],
    template: '<div class="drawer-stub" />',
  },
}))

import AttachmentTab from '../attachment-tab.vue'

// Enough of the crud container to exercise the tab: fetches through fetchFn,
// renders the per-column slots as the real as-table does, exposes refresh.
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  data: () => ({ items: [] }),
  async created() {
    await this.refresh()
  },
  methods: {
    async refresh() {
      this.items = (await this.fetchFn()).items
    },
    remove(item) {
      return this.deleteFn(item)
    },
  },
  template: `<div>
    <slot name="add-controls" />
    <table v-if="items.length"><tbody>
      <tr v-for="item in items" :key="item.id">
        <slot v-for="c in columns" :key="c.key" :name="c.key" :item="item" :remove="() => remove(item)" />
      </tr>
    </tbody></table>
    <slot v-else name="no-data" />
  </div>`,
}

const RESOURCE = {
  id: 1,
  createdBy: 7,
  licenseAttachment: [{ refFileName: 'l1', realName: 'License_Certificate.pdf' }],
  invoiceDate: 100,
  invoiceAttachment: [
    { refFileName: 'i1', realName: 'Invoice_A.pdf' },
    { refFileName: 'i2', realName: 'Invoice_B.png' },
  ],
  purchaseOrderDate: 200,
  purchaseOrderAttachment: [{ refFileName: 'p1', realName: 'PO_4471.pdf' }],
}

async function mountTab(props = {}) {
  const wrapper = mount(AttachmentTab, {
    props: { resource: RESOURCE, updateApi: vi.fn().mockResolvedValue({}), ...props },
    global: {
      stubs: {
        FlotoCrudContainer: CrudStub,
        MTooltip: { template: '<span><slot name="trigger" /><slot /></span>' },
        MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
        MDropdown: {
          props: ['options', 'modelValue'],
          emits: ['change'],
          template: '<div class="dropdown-stub"><slot name="trigger" /></div>',
        },
        MInput: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input class="search-stub" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        FlotoDeleteBtn: {
          emits: ['confirm'],
          template: '<button class="delete-stub" @click="$emit(\'confirm\')" />',
        },
        FlotoUserDrawer: { template: '<i class="user" />' },
        DetailTagPill: { props: ['label', 'tone'], template: '<i class="pill">{{ label }}</i>' },
        DetailEmptyState: { props: ['title'], template: '<div class="empty">{{ title }}</div>' },
      },
    },
  })
  await flushPromises()
  return wrapper
}

const rowNames = (w) => w.findAll('tbody tr').map((tr) => tr.find('a span').text())

describe('AttachmentTab', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists every file from the three typed slots with its type, date and link', async () => {
    const w = await mountTab()
    expect(rowNames(w)).toEqual([
      'License_Certificate.pdf',
      'Invoice_A.pdf',
      'Invoice_B.png',
      'PO_4471.pdf',
    ])
    const rows = w.findAll('tbody tr')
    expect(rows[0].find('.pill').text()).toBe('license_file')
    expect(rows[0].findAll('td')[2].text()).toBe('---')
    expect(rows[1].findAll('td')[2].text()).toBe('dt:100')
    expect(rows[3].findAll('td')[2].text()).toBe('dt:200')
    expect(rows[0].find('a').attributes('href')).toBe('url:l1')
    expect(
      w
        .findComponent(CrudStub)
        .props('columns')
        .map((c) => c.key)
    ).toEqual(['fileName', 'type', 'date', 'uploadedBy', 'actions'])
  })

  it('filters by type and by file name, refreshing the list each time', async () => {
    const w = await mountTab()
    w.vm.handleTypeFilterChange({ key: 'invoice' })
    await flushPromises()
    expect(rowNames(w)).toEqual(['Invoice_A.pdf', 'Invoice_B.png'])
    await w.find('.search-stub').setValue('b.PNG')
    await flushPromises()
    expect(rowNames(w)).toEqual(['Invoice_B.png'])
    w.vm.handleTypeFilterChange({ key: 'all' })
    await w.find('.search-stub').setValue('')
    await flushPromises()
    expect(rowNames(w)).toHaveLength(4)
  })

  it('removes only the chosen file from its own slot through the container delete', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const w = await mountTab({ updateApi })
    await w.findAll('.delete-stub')[1].trigger('click')
    expect(updateApi).toHaveBeenCalledWith({
      invoiceAttachment: [{ refFileName: 'i2', realName: 'Invoice_B.png' }],
    })
  })

  it('opens the add drawer on the active type and hides add/delete when disabled', async () => {
    const w = await mountTab()
    w.vm.handleTypeFilterChange({ key: 'purchase_order' })
    await w.find('[aria-label="add_attachment"]').trigger('click')
    const drawer = w.findComponent({ name: 'AttachmentDrawer' })
    expect(drawer.props('open')).toBe(true)
    expect(drawer.props('initialType')).toBe('purchase_order')

    const disabled = await mountTab({ disabled: true })
    expect(disabled.find('[aria-label="add_attachment"]').exists()).toBe(false)
    expect(disabled.find('.delete-stub').exists()).toBe(false)
    expect(disabled.findComponent({ name: 'AttachmentDrawer' }).exists()).toBe(false)
  })

  it('shows the shared empty state when the license has no files', async () => {
    const w = await mountTab({
      resource: {
        id: 1,
        licenseAttachment: [],
        invoiceAttachment: [],
        purchaseOrderAttachment: [],
      },
    })
    expect(w.find('table').exists()).toBe(false)
    expect(w.find('.empty').text()).toBe('no_attachments_yet')
  })
})
