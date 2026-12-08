import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@components/overview/overview-layout.vue', () => ({
  default: {
    name: 'OverviewLayout',
    props: ['sections'],
    template:
      '<div class="overview-layout"><slot name="managedSoftware" /><slot name="licenseInfo" /></div>',
  },
}))
vi.mock('../../detail/managed-assets.vue', () => ({
  default: {
    name: 'ManagedAssets',
    props: { managedAssets: Array, bare: Boolean },
    template: '<div class="managed-assets" />',
  },
}))
vi.mock('../../license-info/license-info-tab.vue', () => ({
  default: {
    name: 'LicenseInfoTab',
    props: {
      resource: Object,
      updateApi: Function,
      licenseType: Object,
      disabled: Boolean,
      flat: Boolean,
    },
    template: '<div class="license-info-tab" />',
    setup(props, { expose }) {
      const startEditing = vi.fn()
      expose({ isEditing: false, startEditing })
      return { startEditing }
    },
  },
}))

import LicenseOverview from '@/modules/software-license/components/overview/license-overview.vue'

const RESOURCE = {
  id: 1,
  description: 'CAD seats',
  purchaseCount: 40,
  allocationCount: 32,
  totalInstallation: 30,
  softwareAssetIds: [11, 12],
}

function mountOverview(props = {}) {
  return mount(LicenseOverview, {
    props: {
      resourceId: 1,
      moduleName: 'software_license',
      resource: RESOURCE,
      updateApi: vi.fn(),
      licenseType: { systemName: 'Single Machine' },
      ...props,
    },
    global: {
      stubs: {
        DetailCard: {
          name: 'DetailCard',
          props: ['variant', 'icon', 'title'],
          template: '<section><slot name="header-actions" /><slot /></section>',
        },
        // The harness stubs render only the default slot; the header button
        // lives in the tooltip's trigger slot.
        MTooltip: { template: '<span><slot name="trigger" /><slot /></span>' },
        MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
      },
    },
  })
}

const sectionsOf = (wrapper) => wrapper.findComponent({ name: 'OverviewLayout' }).props('sections')
describe('SoftwareLicenseOverview', () => {
  // The description leads the detail page above the tabs (DetailDescription).
  it('lays out managed software then license info', () => {
    const sections = sectionsOf(mountOverview())
    expect(sections.map((s) => s.id)).toEqual(['managedSoftware', 'licenseInfo'])
  })

  it('shows no counter row for any license type', () => {
    ;['Single Machine', 'Volume Users', 'Unlimited Machines'].forEach((systemName) => {
      const sections = sectionsOf(mountOverview({ licenseType: { systemName } }))
      expect(sections.some((s) => s.type === 'stats')).toBe(false)
    })
  })

  it('lists the managed software with its count, or a dash when there is none', () => {
    const wrapper = mountOverview()
    expect(wrapper.findComponent({ name: 'ManagedAssets' }).props()).toMatchObject({
      managedAssets: [11, 12],
      bare: true,
    })
    expect(wrapper.text()).toContain('software_count')
    const empty = mountOverview({ resource: { ...RESOURCE, softwareAssetIds: [] } })
    expect(empty.findComponent({ name: 'ManagedAssets' }).exists()).toBe(false)
  })

  it('keeps License Info editable by hosting the legacy tab inside the card', () => {
    const updateApi = vi.fn()
    const tab = mountOverview({ updateApi }).findComponent({ name: 'LicenseInfoTab' })
    expect(tab.props('flat')).toBe(true)
    expect(tab.props('updateApi')).toBe(updateApi)
    expect(tab.props('licenseType')).toEqual({ systemName: 'Single Machine' })
  })

  // The prototype puts the pencil in the card header, not inside the fields.
  it('starts License Info editing from the card header button', async () => {
    const wrapper = mountOverview()
    const btn = wrapper.find('[aria-label="edit"]')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    expect(wrapper.findComponent({ name: 'LicenseInfoTab' }).vm.startEditing).toHaveBeenCalled()
  })

  it('draws both cards as the shared section card', () => {
    const cards = mountOverview().findAllComponents({ name: 'DetailCard' })
    expect(cards.map((card) => card.props('variant'))).toEqual(['section', 'section'])
    expect(cards.map((card) => card.props('title'))).toEqual(['managed_software', 'license_info'])
  })

  it('hides the header edit button when the card is disabled', () => {
    expect(mountOverview({ disabled: true }).find('[aria-label="edit"]').exists()).toBe(false)
  })
})
