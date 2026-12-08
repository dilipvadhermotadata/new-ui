import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockDownloadDetailTab = vi.fn().mockResolvedValue('track-1')

vi.mock('@modules/reports/reports-api', () => ({
  downloadDetailTabApi: (...args) => mockDownloadDetailTab(...args),
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['buttonText', 'header', 'options', 'defaultData', 'downloadFn'],
    template: '<div><slot name="trigger" /></div>',
  },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: 'orgpwd' } }),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `encrypted-${val}`),
}))

// Passthrough so the raw criteria array stays assertable.
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((_moduleName, criterias) => criterias),
}))

import { transformSearchCriteriasForServer } from '@data/search'
import DetailTabDownloadButton from '../detail-tab-download-button.vue'

describe('DetailTabDownloadButton', () => {
  const defaultProps = {
    parentModel: 'asset_hardware',
    detailTab: 'hw_asset_software',
    resource: { id: 42, displayName: 'Debian', archived: false },
    tabLabel: 'Software',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockDownloadDetailTab.mockResolvedValue('track-1')
  })

  const wrap = (overrides = {}) =>
    shallowMount(DetailTabDownloadButton, { props: { ...defaultProps, ...overrides } })

  const exportButton = (wrapper) => wrapper.findComponent({ name: 'ExportButton' })

  const invokeDownload = (wrapper, data) => exportButton(wrapper).props('downloadFn')(data)

  const lastBody = () => mockDownloadDetailTab.mock.calls[0][1]

  it('offers exactly csv and excel, with csv preselected', () => {
    const btn = exportButton(wrap())
    expect(btn.exists()).toBe(true)
    expect(btn.props('options')).toEqual([
      { text: 'csv', value: 'csv' },
      { text: 'excel', value: 'excel' },
    ])
    expect(btn.props('defaultData')).toEqual({ exportFormat: 'csv' })
    expect(btn.props('buttonText')).toBe('download')
    expect(btn.props('header')).toBe('download')
  })

  it('exposes the documented test hook on its own root element', () => {
    const wrapper = wrap()
    // MPopover renders no element, so the hook cannot rely on attr fall-through
    expect(wrapper.element.tagName).toBe('SPAN')
    expect(wrapper.attributes('data-testid')).toBe('detail-tab-download')
    expect(wrapper.find('[data-testid="detail-tab-download"]').exists()).toBe(true)
  })

  it('lets a caller class land on that root', () => {
    const wrapper = shallowMount(DetailTabDownloadButton, {
      props: defaultProps,
      attrs: { class: 'mr-2' },
    })
    expect(wrapper.classes()).toContain('mr-2')
  })

  it('triggers from the same circular download icon the list pages use', () => {
    // shallowMount does not render a stub's NAMED slots, so ExportButton and MTooltip have to
    // render for real to reach the trigger markup.
    const wrapper = shallowMount(DetailTabDownloadButton, {
      props: defaultProps,
      global: {
        stubs: {
          ExportButton: false,
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
        },
      },
    })
    const button = wrapper.findComponent({ name: 'MButton' })
    expect(button.exists()).toBe(true)
    expect(button.attributes('shape')).toBe('circle')
    expect(button.attributes('variant')).toBe('neutral-lighter')
    expect(button.attributes('aria-label')).toBe('download')
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('name')).toBe('download')
    expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(true)
  })

  it('posts the contract body for excel with the password toggle on', async () => {
    const wrapper = wrap()
    await invokeDownload(wrapper, {
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'p1',
    })

    expect(mockDownloadDetailTab).toHaveBeenCalledTimes(1)
    expect(mockDownloadDetailTab.mock.calls[0][0]).toBe('asset_hardware')
    const body = lastBody()
    expect(body.type).toBe('DetailTabDownloadDataRest')
    expect(body.model).toBe('asset_hardware')
    expect(body.detailTab).toBe('hw_asset_software')
    expect(body.exportFormat).toBe('excel')
    expect(body.enabled).toBe(true)
    expect(body.exportDisplayName).toBe('Software - Debian')
    expect(body.attachmentPassword).toBe('encrypted-p1')
    expect(body.columns).toEqual([])
  })

  it('qualifies on the parent record id', async () => {
    const wrapper = wrap()
    await invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })

    expect(transformSearchCriteriasForServer).toHaveBeenCalledWith('asset_hardware', [
      { operator: { value: 'in' }, paramName: 'id', value: [42], valueType: 'long' },
    ])
    expect(lastBody().qualification).toEqual([
      { operator: { value: 'in' }, paramName: 'id', value: [42], valueType: 'long' },
    ])
  })

  it('falls back to the preference attachment password', async () => {
    const wrapper = wrap()
    await invokeDownload(wrapper, { exportFormat: 'excel', enabled: true })
    expect(lastBody().attachmentPassword).toBe('encrypted-orgpwd')
  })

  it('sends no password when the toggle is off', async () => {
    const wrapper = wrap()
    await invokeDownload(wrapper, {
      exportFormat: 'excel',
      enabled: false,
      protectedPassword: 'p1',
    })
    expect(lastBody().attachmentPassword).toBe('')
  })

  it('sends no password for csv', async () => {
    const wrapper = wrap()
    await invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })
    const body = lastBody()
    expect(body.exportFormat).toBe('csv')
    expect(body.attachmentPassword).toBe('')
  })

  it('drops the password when protected excel is switched to csv', async () => {
    const wrapper = wrap()
    // ExportButton hides the toggle for csv but keeps the values set while on excel.
    await invokeDownload(wrapper, { exportFormat: 'csv', enabled: true, protectedPassword: 'p1' })
    const body = lastBody()
    expect(body.enabled).toBe(false)
    expect(body.attachmentPassword).toBe('')
  })

  it('adds the removed pair for an archived record', async () => {
    const wrapper = wrap({ resource: { id: 42, displayName: 'Debian', archived: true } })
    await invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })

    const qualification = lastBody().qualification
    expect(qualification).toHaveLength(3)
    expect(qualification).toContainEqual({
      operator: { value: 'equal' },
      paramName: 'removed',
      value: true,
      valueType: 'boolean',
    })
    expect(qualification).toContainEqual({
      operator: { value: 'equal' },
      paramName: 'removed',
      value: false,
      valueType: 'boolean',
    })
  })

  it('falls back to name when the resource has no displayName', async () => {
    const wrapper = wrap({ resource: { id: 7, name: 'C-7' } })
    await invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })
    expect(lastBody().exportDisplayName).toBe('Software - C-7')
  })

  it('resolves the tracking id so ExportButton takes its string branch', async () => {
    const wrapper = wrap()
    const result = await invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })
    expect(result).toBe('track-1')
  })

  it('propagates a failed download so ExportButton takes its catch branch', async () => {
    const failure = new Error('download rejected')
    mockDownloadDetailTab.mockRejectedValue(failure)
    const wrapper = wrap()
    await expect(invokeDownload(wrapper, { exportFormat: 'csv', enabled: false })).rejects.toThrow(
      'download rejected'
    )
  })

  it('carries any registered tab key and parent model through', async () => {
    const wrapper = wrap({
      parentModel: 'contract',
      detailTab: 'contract_renewal',
      tabLabel: 'Renewals',
      resource: { id: 9, displayName: 'CON-9' },
    })
    await invokeDownload(wrapper, { exportFormat: 'excel', enabled: false })

    expect(mockDownloadDetailTab.mock.calls[0][0]).toBe('contract')
    const body = lastBody()
    expect(body.model).toBe('contract')
    expect(body.detailTab).toBe('contract_renewal')
    expect(body.exportDisplayName).toBe('Renewals - CON-9')
  })
})
