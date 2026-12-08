import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    PATCH: 'patch',
    VULN: 'vuln',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))

const { availableModules } = vi.hoisted(() => ({ availableModules: { value: [] } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

const { getModuleRoute, resolve } = vi.hoisted(() => ({
  getModuleRoute: vi.fn((name, action, opts) => ({ name: `${name}.${action}`, ...opts })),
  resolve: vi.fn((loc) => ({ href: `/${loc.name}/${loc.params.id}` })),
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve }) }))

import { useComputerFields } from '../useComputerFields'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import ReadonlyLinkValue from '@/components/detail-field-row/readonly-link-value.vue'
import ScanDateValue from '../../components/detail/sidebar-v2/scan-date-value.vue'
import RemoteOfficeValue from '../../components/detail/sidebar-v2/remote-office-value.vue'

const ALL_LICENSES = ['asset', 'cmdb', 'patch', 'vuln']

const baseResource = {
  id: 1,
  healthType: 'vulnerable',
  loggedOnUser: 7,
  servicePack: 'SP2',
  ipAddress: '10.0.0.4',
  hostName: 'DESKTOP-1',
  architecture: 'bit_64',
  osName: 'Windows 11',
  osVersion: '23H2',
  platform: 'windows',
  assetId: 12,
  assetName: 'ASSET-12',
  ciId: 13,
  ciName: 'CI-13',
  agentName: 'agent-1',
  rebootRequired: true,
  agentVersion: '9.1',
  pollerId: 3,
  macAddress: 'AA:BB',
  domainName: 'corp.local',
  remoteOfficeId: 5,
  lastLoggedInUser: 'jane',
  language: 'en',
  tags: ['prod'],
  lastPatchScanTime: 100,
  patchScanStatus: 'COMPLETED',
  lastVulnScanTime: 200,
  vulnScanStatus: 'FAILED',
  vulnScanError: 'boom',
  lastRebootTime: 300,
}

function setup(resource = {}, opts = {}) {
  availableModules.value = opts.licenses || ALL_LICENSES
  const props = { resource: { ...baseResource, ...resource }, disabled: opts.disabled || false }
  const searchQuery = ref(opts.search || '')
  const pinned = new Set(opts.pinned || [])
  const emit = vi.fn()
  const api = useComputerFields(props, { emit, searchQuery, isPinned: (k) => pinned.has(k) })
  return { ...api, emit, searchQuery, props }
}

beforeEach(() => vi.clearAllMocks())

describe('useComputerFields — field list', () => {
  // The legacy sidebar's fields lead, then the legacy header strip's.
  it('keeps every legacy field, in the legacy sidebar-first order', () => {
    const { unpinnedFieldKeys, scanFieldKeys } = setup()
    const keys = [...unpinnedFieldKeys.value, ...scanFieldKeys.value]
    expect(keys).toEqual([
      'assetId',
      'ciId',
      'agentName',
      'rebootRequired',
      'agentVersion',
      'pollerId',
      'macAddress',
      'domainName',
      'remoteOfficeId',
      'lastLoggedInUser',
      'lastLoginDate',
      'language',
      'healthType',
      'loggedOnUser',
      'servicePack',
      'ipAddress',
      'hostName',
      'architecture',
      'osName',
      'osVersion',
      'tags',
      'lastPatchScanTime',
      'lastVulnScanTime',
      'lastRebootTime',
    ])
  })

  it('splits the scan dates into their own card, as the legacy sidebar did', () => {
    const { unpinnedFieldKeys, scanFieldKeys } = setup()
    expect(scanFieldKeys.value).toEqual(['lastPatchScanTime', 'lastVulnScanTime', 'lastRebootTime'])
    expect(unpinnedFieldKeys.value).not.toContain('lastPatchScanTime')
  })
})

describe('useComputerFields — license and platform gating', () => {
  it('hides system health and the patch scan date without a patch license', () => {
    const { unpinnedFieldKeys, scanFieldKeys } = setup({}, { licenses: ['asset', 'cmdb', 'vuln'] })
    expect(unpinnedFieldKeys.value).not.toContain('healthType')
    expect(scanFieldKeys.value).not.toContain('lastPatchScanTime')
  })

  it('hides the asset and CI links without those licenses', () => {
    const { unpinnedFieldKeys } = setup({}, { licenses: ['patch'] })
    expect(unpinnedFieldKeys.value).not.toContain('assetId')
    expect(unpinnedFieldKeys.value).not.toContain('ciId')
  })

  // Vulnerability scanning is Windows-only, mirroring the vulnerabilities tab.
  it('hides the vulnerability scan date on a non-Windows endpoint', () => {
    expect(setup({ platform: 'linux' }).scanFieldKeys.value).not.toContain('lastVulnScanTime')
    expect(setup({ platform: 'windows' }).scanFieldKeys.value).toContain('lastVulnScanTime')
  })

  it('hides the vulnerability scan date without a vulnerability license', () => {
    const { scanFieldKeys } = setup({}, { licenses: ['patch'] })
    expect(scanFieldKeys.value).not.toContain('lastVulnScanTime')
  })
})

describe('useComputerFields — labels and components', () => {
  it.each([
    ['healthType', 'system_health', ReadonlyDotValue],
    ['loggedOnUser', 'used_by', 'FlotoUserDrawer'],
    ['servicePack', 'service_pack', ReadonlyFieldValue],
    ['ipAddress', 'ip_address', ReadonlyFieldValue],
    ['hostName', 'host_name', ReadonlyFieldValue],
    ['architecture', 'architecture', ReadonlyFieldValue],
    ['osName', 'os_name', ReadonlyFieldValue],
    ['osVersion', 'os_version', ReadonlyFieldValue],
    ['assetId', 'asset_id', ReadonlyLinkValue],
    ['ciId', 'ci_id', ReadonlyLinkValue],
    ['agentName', 'agent_id', ReadonlyFieldValue],
    ['rebootRequired', 'reboot_required', ReadonlyFieldValue],
    ['agentVersion', 'agent_version', ReadonlyFieldValue],
    ['macAddress', 'mac_address', ReadonlyFieldValue],
    ['domainName', 'domain_name', ReadonlyFieldValue],
    ['remoteOfficeId', 'remote_office', RemoteOfficeValue],
    ['lastLoggedInUser', 'last_logged_in_user', ReadonlyFieldValue],
    ['language', 'language', ReadonlyFieldValue],
    ['tags', 'tag', 'FlotoTagsPicker'],
    ['lastPatchScanTime', 'patch_scan_date', ScanDateValue],
    ['lastVulnScanTime', 'vulnerability_scan_date', ScanDateValue],
    ['lastRebootTime', 'last_reboot_time', ReadonlyFieldValue],
  ])('renders %s with the right label and component', (key, label, component) => {
    const { fieldLabel, fieldComponent } = setup()
    expect(fieldLabel(key)).toBe(label)
    expect(fieldComponent(key)).toBe(component)
  })

  it('labels the poller row and renders it read-only', () => {
    const { fieldLabel, fieldProps } = setup()
    expect(fieldLabel('pollerId')).toBe('poller')
    expect(fieldProps('pollerId')).toMatchObject({ modelValue: 3, disabled: true, asInput: true })
  })
})

describe('useComputerFields — values', () => {
  it('maps the architecture key to its readable label, falling back to the raw value', () => {
    expect(setup().fieldProps('architecture').text).toBe('64 BIT')
    expect(setup({ architecture: 'nope' }).fieldProps('architecture').text).toBe('nope')
    expect(setup({ architecture: undefined }).fieldProps('architecture').text).toBe('---')
  })

  it('colors system health from the shared map', () => {
    expect(setup().fieldProps('healthType')).toEqual({
      text: 'vulnerable',
      color: 'var(--secondary-orange)',
    })
  })

  it('renders reboot required as yes/no rather than a raw boolean', () => {
    expect(setup().fieldProps('rebootRequired').text).toBe('yes')
    expect(setup({ rebootRequired: false }).fieldProps('rebootRequired').text).toBe('no')
  })

  it('builds the asset link through the module route', () => {
    expect(setup().fieldProps('assetId')).toEqual({
      href: '/asset.view/12',
      text: 'ASSET-12',
    })
    expect(getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 12, assetType: 'asset_hardware' },
    })
  })

  it('builds the CI link through the module route', () => {
    expect(setup().fieldProps('ciId')).toEqual({ href: '/cmdb.view/13', text: 'CI-13' })
  })

  // ReadonlyLinkValue renders its own "---" for a missing href, so an
  // unlinked asset must not produce a dangling anchor.
  it('leaves the link href undefined when the record has no linked asset/CI', () => {
    const { fieldProps } = setup({ assetName: undefined, ciName: undefined })
    expect(fieldProps('assetId').href).toBeUndefined()
    expect(fieldProps('ciId').href).toBeUndefined()
  })

  it('falls back to --- for every empty plain-text field', () => {
    const { fieldProps } = setup({
      servicePack: undefined,
      ipAddress: undefined,
      hostName: undefined,
      osName: undefined,
      osVersion: undefined,
      agentName: undefined,
      agentVersion: undefined,
      macAddress: undefined,
      domainName: undefined,
      lastLoggedInUser: undefined,
      language: undefined,
      lastRebootTime: undefined,
    })
    ;[
      'servicePack',
      'ipAddress',
      'hostName',
      'osName',
      'osVersion',
      'agentName',
      'agentVersion',
      'macAddress',
      'domainName',
      'lastLoggedInUser',
      'lastLoginDate',
      'language',
      'lastRebootTime',
    ].forEach((key) => expect(fieldProps(key).text).toBe('---'))
  })

  it('passes each scan date its own status, type and error message', () => {
    const { fieldProps } = setup()
    expect(fieldProps('lastPatchScanTime')).toEqual({
      timestamp: 100,
      status: 'COMPLETED',
      scanType: 'PATCH',
      errorMessage: undefined,
    })
    expect(fieldProps('lastVulnScanTime')).toEqual({
      timestamp: 200,
      status: 'FAILED',
      scanType: 'VULN',
      errorMessage: 'boom',
    })
  })

  it('formats the last reboot time through the datetime filter', () => {
    expect(setup().fieldProps('lastRebootTime').text).toBe('dt(300)')
  })
})

describe('useComputerFields — tags editing', () => {
  it('emits an update patch when tags change', () => {
    const { fieldProps, emit } = setup()
    fieldProps('tags')['onUpdate:modelValue'](['prod', 'eu'])
    expect(emit).toHaveBeenCalledWith('update:model-value', { tags: ['prod', 'eu'] })
  })

  it('freezes the tags picker when the page is disabled', () => {
    expect(setup({}, { disabled: true }).fieldProps('tags').disabled).toBe(true)
  })
})

describe('useComputerFields — search and pinning', () => {
  it('filters by field label', () => {
    const { unpinnedFieldKeys } = setup({}, { search: 'scan' })
    expect(unpinnedFieldKeys.value).toEqual([])
    expect(setup({}, { search: 'os_' }).unpinnedFieldKeys.value).toEqual(['osName', 'osVersion'])
  })

  it('moves a pinned field out of its card and into the pinned list', () => {
    const { pinnedFieldKeys, unpinnedFieldKeys } = setup({}, { pinned: ['ipAddress'] })
    expect(pinnedFieldKeys.value).toEqual(['ipAddress'])
    expect(unpinnedFieldKeys.value).not.toContain('ipAddress')
  })

  it('pins a scan field out of the scan card too', () => {
    const { pinnedFieldKeys, scanFieldKeys } = setup({}, { pinned: ['lastRebootTime'] })
    expect(pinnedFieldKeys.value).toEqual(['lastRebootTime'])
    expect(scanFieldKeys.value).not.toContain('lastRebootTime')
  })

  it('never surfaces a license-gated field just because it is pinned', () => {
    const { pinnedFieldKeys } = setup({}, { licenses: ['patch'], pinned: ['assetId'] })
    expect(pinnedFieldKeys.value).toEqual([])
  })
})
