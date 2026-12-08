import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import datetime from '@/filters/datetime'
import { architectureOptions, systemHealthColor } from '@/modules/computer/helpers/options-map'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import ReadonlyLinkValue from '@/components/detail-field-row/readonly-link-value.vue'
import PollerConfigPicker from '@components/data-picker/poller-config-picker.vue'
import RemoteOfficeValue from '@/modules/computer/components/detail/sidebar-v2/remote-office-value.vue'
import ScanDateValue from '@/modules/computer/components/detail/sidebar-v2/scan-date-value.vue'

// Fields that belong to the panel's separate "Scan Info" card — the legacy
// sidebar drew the same split with its own <h6> heading mid-list.
const SCAN_FIELD_KEYS = ['lastPatchScanTime', 'lastVulnScanTime', 'lastRebootTime']

// Field dispatch for the sidebar's properties panel — mirrors usePatchFields.js's
// shape: one FIELD_DEFS table holds every field's label/component/props together.
// Ported field-by-field from the legacy detail primary-row/tags-row/sidebar trio
// (deleted in this change), in that display order.
export function useComputerFields(props, { emit, searchQuery, isPinned }) {
  const { t, tc } = useI18n()
  const router = useRouter()
  const modulesStore = useModulesStore()
  const { availableModules } = useLicenseComputed()

  const ARCHITECTURE_LABEL = Object.fromEntries(architectureOptions().map((o) => [o.key, o.text]))
  const HEALTH_COLOR = systemHealthColor()

  const hasAssetLicense = computed(() => (availableModules.value || []).includes(Constants.ASSET))
  const hasCmdbLicense = computed(() => (availableModules.value || []).includes(Constants.CMDB))
  const hasPatchLicense = computed(() => (availableModules.value || []).includes(Constants.PATCH))
  const hasVulnLicense = computed(() => (availableModules.value || []).includes(Constants.VULN))

  // Vulnerability scanning supports Windows endpoints only, mirroring the
  // vulnerability tab gating on the detail page. Hide the scan date on Linux/Mac.
  const isWindowsEndpoint = computed(
    () => String(props.resource.platform || '').toLowerCase() === 'windows'
  )
  const showVulnScanDate = computed(() => hasVulnLicense.value && isWindowsEndpoint.value)

  function resolveHref(moduleKey, params) {
    try {
      const loc = modulesStore.getModuleRoute(moduleKey, 'view', { params })
      return loc ? router.resolve(loc).href : undefined
    } catch {
      return undefined
    }
  }

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const FIELD_DEFS = {
    healthType: {
      when: () => hasPatchLicense.value,
      label: () => tc('system_health'),
      component: ReadonlyDotValue,
      props: () => ({
        text: props.resource.healthType ? tc(props.resource.healthType) : undefined,
        color: HEALTH_COLOR[props.resource.healthType],
      }),
    },
    loggedOnUser: {
      label: () => tc('used_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.loggedOnUser,
        showAvatar: true,
        size: 16,
        // Endpoints often have no logged-on user; without this the drawer
        // renders an empty span instead of the '---' every other field shows.
        defaultText: '---',
      }),
    },
    servicePack: {
      label: () => tc('service_pack'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.servicePack || '---' }),
    },
    ipAddress: {
      label: () => tc('ip_address'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.ipAddress || '---' }),
    },
    hostName: {
      label: () => tc('host_name'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.hostName || '---' }),
    },
    architecture: {
      label: () => tc('architecture'),
      component: ReadonlyFieldValue,
      props: () => ({
        text:
          ARCHITECTURE_LABEL[props.resource.architecture] || props.resource.architecture || '---',
      }),
    },
    osName: {
      label: () => tc('os_name'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.osName || '---' }),
    },
    osVersion: {
      label: () => tc('os_version'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.osVersion || '---' }),
    },
    tags: {
      label: () => tc('tag', 2),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.resource.tags,
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        disabled: props.disabled,
        linkAddButton: true,
        // Tags wrap in the sidebar's narrow value column, and the picker only
        // spaces them horizontally — wrapped rows would touch without this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },
    assetId: {
      when: () => hasAssetLicense.value,
      label: () => tc('asset_id'),
      component: ReadonlyLinkValue,
      props: () => ({
        href: props.resource.assetName
          ? resolveHref('asset', {
              id: props.resource.assetId,
              assetType: Constants.ASSET_HARDWARE,
            })
          : undefined,
        text: props.resource.assetName,
      }),
    },
    ciId: {
      when: () => hasCmdbLicense.value,
      label: () => tc('ci_id'),
      component: ReadonlyLinkValue,
      props: () => ({
        href: props.resource.ciName
          ? resolveHref('cmdb', { id: props.resource.ciId, ciType: Constants.CMDB })
          : undefined,
        text: props.resource.ciName,
      }),
    },
    agentName: {
      label: () => tc('agent_id'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.agentName || '---' }),
    },
    rebootRequired: {
      label: () => tc('reboot_required'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.rebootRequired ? tc('yes') : tc('no') }),
    },
    agentVersion: {
      label: () => tc('agent_version'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.agentVersion || '---' }),
    },
    pollerId: {
      label: () => tc('poller'),
      component: PollerConfigPicker,
      props: () => ({
        modelValue: props.resource.pollerId,
        disabled: true,
        placeholder: props.resource.pollerId ? '' : '---',
        inputClasses: 'read-only material-input-no-border',
        asInput: true,
        allowClear: false,
      }),
    },
    macAddress: {
      label: () => tc('mac_address'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.macAddress || '---' }),
    },
    domainName: {
      label: () => tc('domain_name'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.domainName || '---' }),
    },
    remoteOfficeId: {
      label: () => tc('remote_office'),
      component: RemoteOfficeValue,
      props: () => ({ remoteOfficeId: props.resource.remoteOfficeId }),
    },
    lastLoggedInUser: {
      label: () => tc('last_logged_in_user'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.lastLoggedInUser || '---' }),
    },
    lastLoginDate: {
      label: () => tc('last_login_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.lastLoginDate ? datetime(props.resource.lastLoginDate) : '---',
      }),
    },
    language: {
      label: () => tc('language'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.language || '---' }),
    },
    lastPatchScanTime: {
      when: () => hasPatchLicense.value,
      label: () => tc('patch_scan_date'),
      component: ScanDateValue,
      props: () => ({
        timestamp: props.resource.lastPatchScanTime,
        status: props.resource.patchScanStatus,
        scanType: 'PATCH',
        errorMessage: props.resource.patchScanError,
      }),
    },
    lastVulnScanTime: {
      when: () => showVulnScanDate.value,
      label: () => tc('vulnerability_scan_date'),
      component: ScanDateValue,
      props: () => ({
        timestamp: props.resource.lastVulnScanTime,
        status: props.resource.vulnScanStatus,
        scanType: 'VULN',
        errorMessage: props.resource.vulnScanError,
      }),
    },
    lastRebootTime: {
      label: () => tc('last_reboot_time'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.lastRebootTime ? datetime(props.resource.lastRebootTime) : '---',
      }),
    },
  }

  // The legacy sidebar's own fields lead, then the legacy header strip's, then
  // the scan dates — the order technicians already read this endpoint in.
  const FIELD_ORDER = [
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
    ...SCAN_FIELD_KEYS,
  ]

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    return FIELD_DEFS[key]?.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  // Search filters by field label — mirrors the old sidebar.vue's plain
  // per-field template (no data-driven field list upstream).
  function isVisible(key) {
    if (!searchQuery.value) return true
    return String(fieldLabel(key)).toLowerCase().includes(searchQuery.value.toLowerCase())
  }

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => {
      const def = FIELD_DEFS[key]
      if (def.when && !def.when()) return false
      return isVisible(key)
    })
  )
  const pinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => isPinned(key)))
  const unpinnedFieldKeys = computed(() =>
    visibleFieldKeys.value.filter((key) => !isPinned(key) && !SCAN_FIELD_KEYS.includes(key))
  )
  const scanFieldKeys = computed(() =>
    visibleFieldKeys.value.filter((key) => !isPinned(key) && SCAN_FIELD_KEYS.includes(key))
  )
  // Same section-map shape the other endpoint field composables return.
  const unpinnedFieldKeysBySection = computed(() => ({
    fields: unpinnedFieldKeys.value,
    scan: scanFieldKeys.value,
  }))

  return {
    pinnedFieldKeys,
    unpinnedFieldKeys,
    scanFieldKeys,
    unpinnedFieldKeysBySection,
    fieldLabel,
    fieldComponent,
    fieldProps,
    isVisible,
    handleFieldChange,
  }
}
