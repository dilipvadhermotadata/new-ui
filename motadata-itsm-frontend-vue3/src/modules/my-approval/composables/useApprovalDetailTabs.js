import { ref, computed, watch } from 'vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { searchResourceDigitalSignaturesApi } from '@modules/digital-signature/digital-signature-api'
import { getServiceCatalogApi } from '@modules/service-catalog/service-catalog-api'
import { getPurchaseStatusSystemName as purchaseStatusName } from '@modules/purchase/helpers/status'
import purchaseConfig from '@modules/purchase/config'
import { loadModuleTranslations } from '@/i18n'
import { checkRecordAccessApi } from '../my-approval-api'
import {
  TAB_GROUP,
  MIRRORED_ASSET_MODULES,
  getApprovalTabGroup,
  buildMirroredTabs,
  buildPortalMirroredTabs,
  orderApprovalTabs,
  buildTicketSidebarAccess,
  buildAssetSidebarAccess,
  getRuleHiddenApprovalTabIds,
} from '../helpers/approval-detail-tabs'

// Keys the navbar uses to show these modules; others use the module name itself.
const VIEW_PERMISSION_KEYS = {
  [Constants.ASSET_HARDWARE]: 'asset.hardware_software_asset',
  [Constants.ASSET_NON_IT]: 'asset.non_it_asset',
}

const SETTLEMENT_STATUSES = ['ordered', 'partially_received', 'received', 'closed'].map(
  (key) => purchaseStatusName[key]
)

/**
 * Tab strip of the approval details screen: `ownTabs` (the live tabs this screen owns) merged
 * with a read-only mirror of the record's details-screen tabs, in that screen's order.
 */
export function useApprovalDetailTabs({
  resource,
  parentModuleName,
  activeTabKey,
  ownTabs,
  assetTabState,
  ruleHiddenTabIds = ref([]),
}) {
  const { t, tc } = useI18n()
  const { isPortalLogin, user } = useAuthComputed()
  const { myAllowedModules } = usePreferenceComputed()
  const { availableModules } = useLicenseComputed()
  const portalConfig = useSupportPortalConfigComputed()
  const { canViewTask } = useTaskPermissions()
  const { findStatusFromId } = useStatusMethods()

  const hasSignatureData = ref(false)
  const catalogLinkSettings = ref({})
  // Approvals reach approvers outside the record's scope, who must not see its tabs.
  const hasRecordAccess = ref(false)

  const tabGroup = computed(() => getApprovalTabGroup(parentModuleName.value))

  const isRequest = computed(() => parentModuleName.value === Constants.REQUEST)

  // Requesters only have request and (when allowed) change details screens in the portal.
  const canMirrorForPortal = computed(
    () =>
      isRequest.value ||
      (parentModuleName.value === Constants.CHANGE && portalConfig.allowReqToAccessMyChanges.value)
  )

  // Approvers without the module's view permission keep the pre-revamp tabs.
  const hasModuleViewPermission = computed(() => {
    const moduleName = parentModuleName.value
    // Asset movement has no view permission of its own.
    if (tabGroup.value === TAB_GROUP.ASSET_MOVEMENT) {
      return true
    }
    return myAllowedModules.value.includes(VIEW_PERMISSION_KEYS[moduleName] || moduleName)
  })

  const isMirrorable = computed(() => {
    if (!resource.value.id || !tabGroup.value) {
      return false
    }
    if (isPortalLogin.value) {
      return canMirrorForPortal.value
    }
    return (
      hasModuleViewPermission.value &&
      (tabGroup.value !== TAB_GROUP.ASSET ||
        MIRRORED_ASSET_MODULES.includes(parentModuleName.value))
    )
  })

  // Custom scopes apply to tickets, assets and CIs only.
  const isScopedRecord = computed(() =>
    [TAB_GROUP.TICKET, TAB_GROUP.ASSET].includes(tabGroup.value)
  )

  const canMirror = computed(
    () => isMirrorable.value && (!isScopedRecord.value || hasRecordAccess.value)
  )

  const canViewSignatures = computed(() => {
    if (isPortalLogin.value) {
      return Boolean(portalConfig.allowRequesterToAccestTicketSignatureTab.value)
    }
    return (
      myAllowedModules.value.includes(`${parentModuleName.value}.digital_signature.view`) ||
      myAllowedModules.value.includes(`${parentModuleName.value}.digital_signature.manage`)
    )
  })

  // Same rules as the support portal request details screen.
  const canPortalLink = (licensedModule, flags) => {
    if (!availableModules.value.includes(licensedModule)) {
      return false
    }
    const record = resource.value
    const isOwnRequest = record.requesterId === user.value.id
    if (record.requestType === 'service_request') {
      return Boolean(
        catalogLinkSettings.value[isOwnRequest ? flags.catalogOwn : flags.catalogOthers]
      )
    }
    if (record.requestType === 'incident' && portalConfig[flags.portal].value) {
      return isOwnRequest || Boolean(portalConfig[flags.portalOthers].value)
    }
    return false
  }

  const signatureModuleName = computed(() =>
    isRequest.value && resource.value.serviceCatalogId
      ? Constants.SERVICE_CATALOG
      : parentModuleName.value
  )

  const portalMirroredTabs = () =>
    buildPortalMirroredTabs({
      t,
      tc,
      record: resource.value,
      moduleName: parentModuleName.value,
      isRequest: isRequest.value,
      hasSignature: hasSignatureData.value && canViewSignatures.value,
      signatureModuleName: signatureModuleName.value,
      showAuditTrail: Boolean(portalConfig.allowRequesterToViewAuditTrail.value),
      canLinkAsset: canPortalLink(Constants.ASSET, {
        catalogOwn: 'allowRequesterToLinkMyAsset',
        catalogOthers: 'allowToLinkOthersAsset',
        portal: 'allowToLinkAsset',
        portalOthers: 'allowToLinkOthersAsset',
      }),
      canLinkCi: canPortalLink(Constants.CMDB, {
        catalogOwn: 'allowRequesterToLinkMyCi',
        catalogOthers: 'allowToLinkOthersCi',
        portal: 'allowToLinkCi',
        portalOthers: 'allowToLinkOthersCi',
      }),
    })

  const mirroredTabs = computed(() => {
    if (!canMirror.value) {
      return []
    }
    if (isPortalLogin.value) {
      return portalMirroredTabs()
    }
    const record = resource.value
    const moduleName = parentModuleName.value
    const purchaseStatus = (findStatusFromId(Constants.PURCHASE, record.statusId) || {}).systemName
    return buildMirroredTabs(tabGroup.value, {
      t,
      tc,
      record,
      moduleName,
      isRequest: isRequest.value,
      isChangeOrRelease: [Constants.CHANGE, Constants.RELEASE].includes(moduleName),
      canViewTask: canViewTask(moduleName),
      hasSignature: hasSignatureData.value && canViewSignatures.value,
      signatureModuleName: signatureModuleName.value,
      showSettlements:
        tabGroup.value === TAB_GROUP.PURCHASE && SETTLEMENT_STATUSES.includes(purchaseStatus),
      assetTabState: assetTabState.value,
    })
  })

  // The server refuses portal approval data while this flag is off, so the tab would only show an error.
  const visibleOwnTabs = computed(() =>
    isPortalLogin.value && !portalConfig.allowRequesterToAccestTicketApprovalTab.value
      ? ownTabs.value.filter((tab) => tab.id !== 'approval')
      : ownTabs.value
  )

  // Form rules hide ticket tabs on the details screen; only ticket details report them.
  const hiddenTabIds = computed(() =>
    tabGroup.value === TAB_GROUP.TICKET
      ? getRuleHiddenApprovalTabIds(ruleHiddenTabIds.value, parentModuleName.value)
      : []
  )

  const tabs = computed(() =>
    orderApprovalTabs(tabGroup.value, visibleOwnTabs.value, mirroredTabs.value).filter(
      (tab) => !hiddenTabIds.value.includes(tab.id)
    )
  )

  watch(hiddenTabIds, (ids) => {
    if (ids.includes(activeTabKey.value) && tabs.value.length) {
      activeTabKey.value = tabs.value[0].id
    }
  })

  const activeTab = computed(() => tabs.value.find((tab) => tab.id === activeTabKey.value))

  // Ticket and asset details screens have a panel sidebar; the rest have none.
  const sidebarAccess = computed(() => {
    if (tabGroup.value === TAB_GROUP.TICKET) {
      return buildTicketSidebarAccess({
        canMirror: canMirror.value,
        isPortal: isPortalLogin.value,
        isRequest: isRequest.value,
      })
    }
    if (tabGroup.value === TAB_GROUP.ASSET) {
      return buildAssetSidebarAccess({ canMirror: canMirror.value })
    }
    return undefined
  })

  const loadSignatureData = () => {
    if (!canViewSignatures.value) {
      return
    }
    searchResourceDigitalSignaturesApi(
      signatureModuleName.value,
      resource.value.id,
      undefined,
      1,
      0
    )
      .then(({ items }) => {
        hasSignatureData.value = Array.isArray(items) && items.length > 0
      })
      .catch(() => {
        hasSignatureData.value = false
      })
  }

  const loadPortalMirrorConfig = () => {
    catalogLinkSettings.value = {}
    const { serviceCatalogId } = resource.value
    if (isRequest.value && serviceCatalogId) {
      getServiceCatalogApi(serviceCatalogId, { archived: true, skipValidate: true }, true)
        .then((catalog) => {
          catalogLinkSettings.value = catalog || {}
        })
        .catch(() => {})
    }
    loadSignatureData()
  }

  const loadMirrorConfig = () => {
    if (!canMirror.value) {
      return
    }
    if (isPortalLogin.value) {
      loadPortalMirrorConfig()
      return
    }
    if (tabGroup.value === TAB_GROUP.PURCHASE) {
      loadModuleTranslations(purchaseConfig.translationKey)
    }
    // Asset Movement and assets have no Signatures tab.
    if ([TAB_GROUP.ASSET, TAB_GROUP.ASSET_MOVEMENT].includes(tabGroup.value)) {
      return
    }
    loadSignatureData()
  }

  const handleRecordChange = (id) => {
    hasRecordAccess.value = false
    if (!isMirrorable.value || !isScopedRecord.value) {
      loadMirrorConfig()
      return
    }
    checkRecordAccessApi(parentModuleName.value, id, isPortalLogin.value).then((allowed) => {
      if (resource.value.id !== id) {
        return
      }
      hasRecordAccess.value = allowed
      loadMirrorConfig()
    })
  }

  watch(() => resource.value.id, handleRecordChange)

  return { tabs, activeTab, sidebarAccess }
}
