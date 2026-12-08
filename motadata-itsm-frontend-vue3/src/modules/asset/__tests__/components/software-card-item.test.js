import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: (to) => ({ href: `/resolved/${to.name}` }) }),
}))

vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: {
    name: 'ManufacturerPicker',
    template: '<span class="manufacturer-picker">{{ modelValue }}</span>',
    props: ['modelValue'],
  },
}))

import SoftwareCardItem from '@/modules/asset/components/propery-component-list/software-card-item.vue'

// The global test-setup stub for MCard only forwards the default slot, not
// named slots — EntityCardItem (which this component renders through) needs
// MCard's #header, so this file overrides the stub locally.
const mcardStub = {
  name: 'MCard',
  template: `
    <div class="stub-MCard">
      <div class="stub-MCard-header"><slot name="header" /></div>
      <slot />
    </div>
  `,
}

const fieldDetails = {
  fields: [
    { paramName: 'softwareName', name: 'Software Name' },
    { paramName: 'manufacturerId', name: 'Manufacturer' },
    { paramName: 'version', name: 'Version' },
    { paramName: 'installDate', name: 'Installed Date' },
    { paramName: 'installLocation', name: 'Installed Location' },
    { paramName: 'installedsize', name: 'Installed Size' },
    { paramName: 'description', name: 'Description' },
  ],
}

const item = {
  id: 7,
  softwareName: 'Intel(R) PROSet/Wireless',
  manufacturerId: 3,
  version: '21.40.1.3406',
  installDate: 1731283200000,
  installLocation: 'C:\\Program Files\\Intel',
  installedsize: 1024,
  description: 'Intel(R) PROSet/Wireless Software',
}

const createWrapper = (props = {}) =>
  mount(SoftwareCardItem, {
    props: { item, fieldDetails, ...props },
    global: {
      stubs: {
        MCard: mcardStub,
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :id="id" @click="$emit(\'click\')"><slot /></button>',
          props: ['id'],
        },
        MIcon: { template: '<i />' },
        FlotoDeleteBtn: {
          template: '<button :id="id" @click="$emit(\'confirm\')" />',
          props: ['id'],
        },
      },
    },
  })

describe('SoftwareCardItem', () => {
  it('renders only version, installed date and installed location — not description', () => {
    const labels = createWrapper()
      .findAll('.detail-label')
      .map((n) => n.text())
    expect(labels).toEqual(['Version', 'Installed Date', 'Installed Location'])
  })

  it('falls back to --- for empty field values', () => {
    const wrapper = createWrapper({ item: { ...item, version: '', installDate: null } })
    const values = wrapper.findAll('.card-fields > div').map((n) => n.text())
    expect(values[0]).toContain('---')
    expect(values[1]).toContain('---')
  })

  it('renders the software name as a link only when a route link is given', () => {
    expect(createWrapper().find('a').exists()).toBe(false)
    expect(
      createWrapper({ link: { name: 'asset.view', params: { id: 7 } } })
        .find('a')
        .exists()
    ).toBe(true)
  })

  it('shows the manufacturer as a subtitle below the title, not the field grid', () => {
    const wrapper = createWrapper()
    expect(
      wrapper.find('.entity-card-subtitle').findComponent({ name: 'ManufacturerPicker' }).exists()
    ).toBe(true)
  })

  it('omits the manufacturer subtitle when the item has none', () => {
    const wrapper = createWrapper({ item: { ...item, manufacturerId: undefined } })
    expect(wrapper.find('.entity-card-subtitle').exists()).toBe(false)
  })

  it('renders edit/delete actions in the header corner, not the bottom actions slot', () => {
    const wrapper = createWrapper({ canEdit: true, canDelete: true })
    expect(wrapper.find(`#edit-software-${item.id}`).exists()).toBe(true)
    expect(wrapper.find(`#delete-software-${item.id}`).exists()).toBe(true)
    expect(wrapper.find('.card-actions').exists()).toBe(false)
  })

  it('emits edit and remove for the clicked item', async () => {
    const wrapper = createWrapper({ canEdit: true, canDelete: true })
    await wrapper.find(`#edit-software-${item.id}`).trigger('click')
    expect(wrapper.emitted('edit')[0][0].id).toBe(item.id)

    await wrapper.find(`#delete-software-${item.id}`).trigger('click')
    expect(wrapper.emitted('remove')[0][0].id).toBe(item.id)
  })

  it('lays out edit/delete actions horizontally', () => {
    const wrapper = createWrapper({ canEdit: true, canDelete: true })
    const statusSlot = wrapper.find('.stub-MCard-header span.ml-auto')
    expect(statusSlot.classes()).toContain('!flex')
    expect(statusSlot.classes()).toContain('items-center')
  })

  it('hides the header actions entirely when neither edit nor delete is allowed', () => {
    const wrapper = createWrapper({ canEdit: false, canDelete: false })
    expect(wrapper.find(`#edit-software-${item.id}`).exists()).toBe(false)
    expect(wrapper.find(`#delete-software-${item.id}`).exists()).toBe(false)
  })

  it('keeps edit/delete actions always visible, not hover-gated', () => {
    const wrapper = createWrapper({ canEdit: true, canDelete: false })
    const statusSlot = wrapper.find('.stub-MCard-header span.ml-auto')
    expect(statusSlot.exists()).toBe(true)
    expect(statusSlot.classes()).not.toContain('opacity-0')
  })

  it('does not gate visibility on hover when no actions are allowed', () => {
    const wrapper = createWrapper({ canEdit: false, canDelete: false })
    const statusSlot = wrapper.find('.stub-MCard-header span.ml-auto')
    expect(statusSlot.exists()).toBe(false)
  })
})
