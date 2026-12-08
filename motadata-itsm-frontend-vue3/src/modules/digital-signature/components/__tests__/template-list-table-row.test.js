/**
 * Test type: Component — template-list-table-row.vue
 * Provider name is resolved through the Pinia store (real store + mocked api).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import { useDigitalSignatureStore } from '@/state/digital-signature/digitalSignatureStore'
import Row from '../template-list-table-row.vue'

const columns = [
  { key: 'name', name: 'Name', sortable: true, width: 200 },
  { key: 'description', name: 'Description', sortable: false, width: 300 },
  { key: 'provider', name: 'Provider', sortable: true, width: 150 },
  { key: 'enabled', name: 'Enabled', sortable: true, width: 100 },
  { key: 'action', name: 'Action', sortable: false, width: 100 },
]

function buildProps(overrides = {}) {
  return {
    item: {
      id: 1,
      name: 'Tpl',
      description: 'd',
      provider: 5,
      enabled: true,
    },
    columns,
    columnWidths: [200, 300, 150, 100, 100],
    onRowClick: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    edit: vi.fn(),
    clone: vi.fn(),
    ...overrides,
  }
}

function mountRow(props, providers = []) {
  // Setup.js installs a single global pinia; install a fresh pinia per mount so
  // the component sees the providers we patch in.
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useDigitalSignatureStore()
  if (providers.length) store.$patch({ providers })
  return mount(Row, {
    props,
    global: { plugins: [pinia] },
  })
}

describe('template-list-table-row', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders the resolved provider name from the store', () => {
    const wrapper = mountRow(buildProps(), [{ id: 5, name: 'DocSign Prod', provider: 'docusign' }])
    expect(wrapper.text()).toContain('DocSign Prod')
  })

  it('renders empty provider name when not in the store', () => {
    const wrapper = mountRow(buildProps({ item: { ...buildProps().item, provider: 999 } }))
    const providerCell = wrapper.findAll('td').at(2)
    expect(providerCell.text().trim()).toBe('')
  })

  it('clicking the name calls edit(item)', async () => {
    const props = buildProps()
    const wrapper = mountRow(props)
    await wrapper.find('span.\\!text-\\[var\\(--page-text-color\\)\\]').trigger('click')
    expect(props.edit).toHaveBeenCalledWith(props.item)
  })

  it('toggling MSwitch update:model-value emits update with new enabled value', () => {
    const props = buildProps()
    const wrapper = mountRow(props)
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:model-value', false)
    expect(props.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, enabled: false }))
  })

  it('clicking the row calls onRowClick(item)', async () => {
    const props = buildProps()
    const wrapper = mountRow(props)
    await wrapper.find('tr').trigger('click')
    expect(props.onRowClick).toHaveBeenCalledWith(props.item)
  })
})

/** The action-cell icons and the selection column, behind slot-rendering stubs. */
describe('template-list-table-row action cell and selection', () => {
  const stubs = {
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="tt"><slot name="trigger" /><slot /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MSwitch: {
      name: 'MSwitch',
      props: { checked: { type: Boolean, default: false } },
      emits: ['update:model-value'],
      template: '<div class="sw" />',
    },
    MCheckbox: {
      name: 'MCheckbox',
      props: { checked: { type: Boolean, default: false } },
      emits: ['change'],
      template: '<div class="cb" />',
    },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<button class="del" />',
    },
  }

  const mountRow = (overrides = {}) => {
    setActivePinia(createPinia())
    return mount(Row, { props: buildProps(overrides), global: { stubs } })
  }

  const iconNamed = (w, name) =>
    w.findAllComponents({ name: 'MIcon' }).find((i) => i.props('name') === name)

  beforeEach(() => vi.clearAllMocks())

  it('edits from the pencil without triggering the row click', async () => {
    setActivePinia(createPinia())
    const props = buildProps()
    const wrapper = mount(Row, { props, global: { stubs } })

    await iconNamed(wrapper, 'pencil').trigger('click')

    expect(props.edit).toHaveBeenCalledWith(props.item)
    expect(props.onRowClick).not.toHaveBeenCalled()
  })

  it('clones from the copy icon, and hides it when cloning is off', async () => {
    setActivePinia(createPinia())
    const props = buildProps({ showClone: true })
    const wrapper = mount(Row, { props, global: { stubs } })

    await iconNamed(wrapper, 'copy').trigger('click')
    expect(props.clone).toHaveBeenCalledWith(props.item)

    expect(iconNamed(mountRow({ showClone: false }), 'copy')).toBeUndefined()
  })

  it('removes the template on confirmation', async () => {
    setActivePinia(createPinia())
    const props = buildProps()
    const wrapper = mount(Row, { props, global: { stubs } })

    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')

    expect(props.remove).toHaveBeenCalledWith(props.item)
  })

  it('toggles enabled through the update callback', async () => {
    setActivePinia(createPinia())
    const props = buildProps()
    const wrapper = mount(Row, { props, global: { stubs } })

    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:model-value', false)

    expect(props.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, enabled: false }))
  })

  it('hides the selection checkbox unless the list is selectable', () => {
    expect(mountRow().findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
    expect(mountRow({ selectable: true }).findComponent({ name: 'MCheckbox' }).exists()).toBe(true)
  })

  it('ticks the checkbox only for a selected row and toggles without a row click', async () => {
    setActivePinia(createPinia())
    const toggleSelectItem = vi.fn()
    const props = buildProps({ selectable: true, selectedItemIds: [1], toggleSelectItem })
    const wrapper = mount(Row, { props, global: { stubs } })
    expect(wrapper.findComponent({ name: 'MCheckbox' }).props('checked')).toBe(true)

    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')

    expect(toggleSelectItem).toHaveBeenCalledWith(props.item)
    expect(props.onRowClick).not.toHaveBeenCalled()
  })

  it('resolves the provider name through the store', () => {
    setActivePinia(createPinia())
    const store = useDigitalSignatureStore()
    vi.spyOn(store, 'getProviderName').mockReturnValue('DocuSign Prod')

    const wrapper = mount(Row, { props: buildProps(), global: { stubs } })

    expect(store.getProviderName).toHaveBeenCalledWith(5)
    expect(wrapper.findAll('td')[2].text()).toBe('DocuSign Prod')
  })
})
