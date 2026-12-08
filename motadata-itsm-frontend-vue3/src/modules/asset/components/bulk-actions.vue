<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:update="{ hide }">
      <FlotoAnchorLink :aria-label="t('update')" @click="handleUpdateTrigger(hide)">
        <MIcon name="sync" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('update') }} </span>
      </FlotoAnchorLink>
    </template>
    <template v-slot:restore="{ hide }">
      <Restore :module-name="moduleName" :handle-restore-items="restoreItems" @trigger="hide" />
    </template>
    <template v-slot:delete="{ hide }">
      <Delete :module-name="moduleName" :handle-delete-items="deleteItems" @trigger="hide" />
    </template>
    <template v-slot:archive="{ hide }">
      <Archive :module-name="moduleName" :handle-archive-items="bulkDelete" @trigger="hide" />
    </template>
    <template v-slot:sync_warranty="{ hide }">
      <SyncWarranty
        :module-name="moduleName"
        :handle-sync-warranty="bulkSyncWarranty"
        @trigger="hide"
      />
    </template>
    <template v-slot:moveToStage="{ hide }">
      <MoveToStage
        :module-name="moduleName"
        :handle-move-to-stage="bulkMoveToStage"
        @trigger="hide"
      />
    </template>
    <template v-slot:mark_as_prohibited="{ hide }">
      <MarkAsProhibited
        :module-name="moduleName"
        :handle-prohibited-software="handleProhibitedSoftware"
        @trigger="hide"
      />
    </template>
    <template v-slot:mark_as_managed="{ hide }">
      <MarkAsManaged
        :module-name="moduleName"
        :handle-managed-software="handleManagedSoftware"
        @trigger="hide"
      />
    </template>
    <template v-slot:mark_for_notification="{ hide }">
      <MarkForNotification
        :module-name="moduleName"
        :handle-mark-for-notification="handleMarkForNotification"
        @trigger="hide"
      />
    </template>
    <template v-slot:generate_barcode="{ hide }">
      <GenerateBarcode
        :module-name="moduleName"
        :handle-generate-barcode="handleGenerateBarcode"
        @trigger="hide"
      />
    </template>
    <template v-slot:generate_qrcode="{ hide }">
      <GenerateQrCode
        :module-name="moduleName"
        :handle-generate-qrcode="handleGenerateQrcode"
        @trigger="hide"
      />
    </template>
    <template v-slot:consolidate="{ hide }">
      <FlotoAnchorLink :aria-label="t('consolidate')" @click="handleConsolidateTrigger(hide)">
        <MIcon name="merge" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">
          {{ t('consolidate') }}
        </span>
      </FlotoAnchorLink>
    </template>
    <template v-slot:reconcile="{ hide }">
      <BulkReconcile
        :module-name="moduleName"
        :handle-reconcile-asset="handleReconcileAsset"
        @trigger="hide"
      />
    </template>
    <template v-slot:showOnMap="{ hide }">
      <FlotoAnchorLink :aria-label="t('locate_on_map')" @click="handleLocateOnMapTrigger(hide)">
        <MIcon name="map-marker-alt" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">
          {{ t('locate_on_map') }}
        </span>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
  <!-- drawer components -->
  <Update
    ref="updateRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
  <Consolidate
    ref="consolidateRef"
    :module-name="moduleName"
    :selected-items="selectedItems"
    :show="showConsolidateDrawer"
    @update:show="showConsolidateDrawer = $event"
    @done="handleActionDone"
  />
  <GeolocationDrawer
    :show="showGeolocationDrawer"
    :selected-item-ids="selectedItemIds"
    :items="items"
    get-locations
    allow-asset-detail-view
    @update:show="showGeolocationDrawer = $event"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import { useFormStore } from '@/state/form/formStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useStatusStore } from '@/state/status/statusStore'
import { useLocationStore } from '@/state/location/locationStore'
import { fetchSoftwareTypeApi } from '@/state/software-type/api'
import { generateBarcodeZip } from '@utils/barcode'
import { gotToPrint } from '@utils/qrcode'
import { useDepartmentStore } from '@/state/department/departmentStore'
import {
  bulkUpdateApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
  markForNotificationSoftwareApi,
  generateAssociateBarcodeApi,
  reconcileAssetApi,
  bulkSyncWarrantyApi,
} from '../asset-api'
import Update from './action-menu-items/update.vue'
import Archive from './action-menu-items/archive.vue'
import Restore from './action-menu-items/restore.vue'
import Delete from './action-menu-items/delete.vue'
import MoveToStage from './action-menu-items/move-to-stage.vue'
import MarkAsProhibited from './action-menu-items/mark-as-prohibited.vue'
import MarkAsManaged from './action-menu-items/mark-as-managed.vue'
import MarkForNotification from './action-menu-items/mark-for-notification.vue'
import GenerateBarcode from './action-menu-items/generate-barcode.vue'
import GenerateQrCode from './action-menu-items/generate-qrcode.vue'
import Consolidate from './action-menu-items/consolidate/consolidate.vue'
import BulkReconcile from './action-menu-items/bulk-reconcile.vue'
import GeolocationDrawer from '@/components/geolocation-drawer.vue'
import { getAssetTypeRestFromModule } from '../helpers/asset-type'
import { getGeolocationPreferencesApi } from '@modules/asset-management/api/geolocation-api'
import SyncWarranty from './action-menu-items/sync-warranty.vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: {
    type: Array,
    default() {
      return []
    },
  },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  isHardwareCiType: { type: Boolean, default: false },
})

const emit = defineEmits(['bulk-update-error'])

const { t, tc } = useI18n()

// Store instances
const statusStore = useStatusStore()
const preferenceStore = usePreferenceStore()
const locationStore = useLocationStore()
const departmentStore = useDepartmentStore()
const formStore = useFormStore()

const loadedSoftwareType = ref([])
const updateRef = ref(null)
const consolidateRef = ref(null)
const enableGeoLocation = ref(false)
const showGeolocationDrawer = ref(false)
const showConsolidateDrawer = ref(false)

// Computed properties from stores
const tenantPrefrences = computed(() => preferenceStore.tenantPrefrences)
const assetForm = computed(() => formStore.assetForm)

const { myAllowedModules } = usePreferenceComputed()
const selectedItems = computed(() => {
  return props.selectedItemIds.map((id) =>
    (props.selectedItemFullDetails || []).find((i) => i.id === id)
  )
})

const actions = computed(() => {
  let actions = ['update']
  if (props.moduleName === Constants.ASSET_CONSUMABLE) {
    actions = []
  }
  if (props.moduleName === Constants.ASSET_SOFTWARE) {
    actions = actions.concat([
      'mark_as_prohibited',
      'mark_as_managed',
      'mark_for_notification',
      'consolidate',
      // 'update_eosl_data',
    ])
  }
  if (props.moduleName !== Constants.ASSET_CONSUMABLE && props.moduleName !== Constants.CMDB) {
    actions = actions.concat(['generate_barcode'])
  }
  if (
    tenantPrefrences.value.qrCodeSupport &&
    props.moduleName !== Constants.ASSET_CONSUMABLE &&
    props.moduleName !== Constants.CMDB
  ) {
    actions = actions.concat(['generate_qrcode'])
  }
  if (props.moduleName === Constants.ASSET_HARDWARE || props.moduleName === Constants.CMDB) {
    actions = actions.concat(['moveToStage'])
    if (props.selectedItemIds.length === 2 && props.moduleName !== Constants.CMDB) {
      actions = actions.concat(['reconcile'])
    }
  }
  if (
    (props.moduleName === Constants.ASSET_HARDWARE ||
      (props.moduleName === Constants.CMDB && props.isHardwareCiType)) &&
    props.selectedItemIds.length > 0
  ) {
    actions = actions.concat(['sync_warranty'])
  }
  if (
    enableGeoLocation.value &&
    myAllowedModules.value?.indexOf('asset.can_view_geo_location') >= 0
  ) {
    actions = actions.concat(['showOnMap'])
  }
  actions = actions.concat('archive')
  if (props.mode === 'archive') {
    actions = ['restore', 'delete']
  }
  return actions
})

onMounted(async () => {
  getGeolocationPreferences()
  if (props.moduleName === Constants.ASSET_SOFTWARE) {
    const data = await fetchSoftwareTypeApi({})
    loadedSoftwareType.value = data.map((t) => ({ ...t, key: t.id }))
  }
})

function getGeolocationPreferences() {
  if (
    props.moduleName === Constants.ASSET_HARDWARE ||
    (props.moduleName === Constants.CMDB && props.isHardwareCiType)
  ) {
    return getGeolocationPreferencesApi().then((data) => {
      enableGeoLocation.value = data.enableGeoLocation
    })
  }
}

const openUpdateDrawer = () => {
  updateRef.value?.open?.()
}

const handleUpdateTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openUpdateDrawer()
  }, 400)
}

const handleConsolidateTrigger = (hide) => {
  hide()
  setTimeout(() => {
    showConsolidateDrawer.value = true
  }, 400)
}

const handleLocateOnMapTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    showGeolocationDrawer.value = true
  }, 400)
}

function unselectAll() {
  props.toggleSelectAll()
}

function handleActionDone() {
  props.refreshList()
}

function restoreItems() {
  return bulkUnarchiveApi(props.moduleName, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function deleteItems() {
  return bulkPermanentDeleteApi(props.moduleName, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function bulkUpdate(data) {
  return bulkUpdateApi(props.moduleName, props.selectedItemIds, data).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function bulkMoveToStage(data) {
  return bulkUpdateApi(
    props.moduleName,
    props.selectedItemIds,
    data,
    props.moduleName === Constants.CMDB ? 'ci' : undefined
  ).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: props.moduleName === Constants.CMDB ? i.ciDisplayName : i.displayName,
          name: props.moduleName === Constants.CMDB ? i.ciName : i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}

function bulkDelete(data) {
  return bulkDeleteApi(props.moduleName, props.selectedItemIds, {
    archiveAgent: data,
  }).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function handleProhibitedSoftware() {
  const prohibitedId = loadedSoftwareType.value.find((l) => l.systemName === 'Prohibited').id
  return bulkUpdate({
    swTypeId: prohibitedId,
    type: getAssetTypeRestFromModule[props.moduleName],
  }).then(() => props.refreshList())
}

function handleManagedSoftware() {
  const managedId = loadedSoftwareType.value.find((l) => l.systemName === 'Managed').id
  return bulkUpdate({
    swTypeId: managedId,
    type: getAssetTypeRestFromModule[props.moduleName],
  }).then(() => props.refreshList())
}

function handleMarkForNotification() {
  return markForNotificationSoftwareApi(props.selectedItemIds).then(() => props.refreshList())
}

function handleGenerateBarcode() {
  return generateAssociateBarcodeApi(props.moduleName, props.selectedItemIds).then((data) => {
    generateZip(data.items)
  })
}

function handleGenerateQrcode(templateId) {
  gotToPrint({
    assetIds: props.selectedItemIds,
    moduleName: props.moduleName,
    templateId,
  })
  props.refreshList()
  return Promise.resolve()
}

function generateZip(assets) {
  generateBarcodeZip(assets).then(() => {
    props.refreshList()
  })
}

function handleReconcileAsset() {
  return reconcileAssetApi(props.moduleName, props.selectedItemIds).then(() => props.refreshList())
}

function bulkSyncWarranty(warrantySyncId) {
  return bulkSyncWarrantyApi(warrantySyncId, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}
</script>
