<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :scrollable="scrollable"
    :selectable="selectable"
    :fetch-fn="getAssetsTab"
    :delete-fn="deleteAssetsFn"
    :columns="tableColumns"
    :show-no-data="showNoData"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable && moduleName" #add-controls="{ refreshList }">
      <MRow class="my-4 !mx-2">
        <MCol>
          <FlotoSearchBar
            :allow-save-search="false"
            :persist-criteria="false"
            :allow-keywords="false"
            :module-name="moduleName"
            :addition-search-params="additionSearchParams"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.name"
          open-in-new-tab
          :internal-link="canOpenAsset"
          :link="
            assetModuleRoute('view', {
              params: { id: item.id, assetType: item.model },
            })
          "
        />
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled :as-input="false" />
      </td>
    </template>
    <template #statusId="{ item }">
      <td class="text-ellipsis">
        <FlotoStatusPicker :model-value="item.statusId" disabled :module-name="Constants.ASSET" />
      </td>
    </template>
    <template #barcode="{ item }">
      <td class="text-ellipsis">
        {{ item.barCode ? item.barCode : '---' }}
      </td>
    </template>
    <template #remarks="{ item }">
      <td class="text-ellipsis">
        <MTooltip placement="topRight">
          <template #trigger>
            {{ item.remarks ? item.remarks : '---' }}
          </template>
          {{ item.remarks }}
        </MTooltip>
      </td>
    </template>
    <template #assetCondition="{ item }">
      <td class="text-ellipsis">
        <AssetConditionPicker :model-value="item.assetCondition" placeholder="---" disabled />
      </td>
    </template>
    <template #movementDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.movementDate">
          {{ datetime(item.movementDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #inWarranty="{ item }">
      <td class="text-ellipsis">
        {{ item.inWarranty === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template #warrantyCovered="{ item }">
      <td class="text-ellipsis">
        {{ item.warrantyCovered === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template #replaced="{ item }">
      <td class="text-ellipsis">
        {{ item.replaced === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template #replaceBy="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.replaceBy === 0">---</span>
        <span v-else>
          <AssetPickerDrawer
            v-if="item.replaceBy"
            :model-value="item.replaceBy"
            disabled
            placeholder="---"
            :as-input="false"
            :module-name="item.model"
            :fetch-fn="fetchAssetData"
          />
        </span>
      </td>
    </template>
    <template #repairType="{ item }">
      <td class="text-ellipsis">
        <!-- {{ item.repairType ? item.repairType : '---' }} -->
        <AssetMovementRepairTypePicker :model-value="item.repairType" placeholder="---" disabled />
      </td>
    </template>
    <template #barCode="{ item }">
      <td class="text-ellipsis">
        {{ item.barCode ? item.barCode : '---' }}
      </td>
    </template>
    <template #expectedDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.expectedDate"> {{ datetime(item.expectedDate) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #referenceNumber="{ item }">
      <td class="text-ellipsis">
        {{ item.referenceNumber ? item.referenceNumber : '---' }}
      </td>
    </template>
    <!-- Preference-based column slots -->
    <template #createdById="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </td>
    </template>
    <template #impactId="{ item }">
      <td class="text-ellipsis">
        <FlotoImpactPicker :model-value="item.impactId" disabled placeholder="---" />
      </td>
    </template>
    <template #managedById="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker
          :model-value="item.managedById"
          :group-id="item.managedByGroupId"
          disabled
        />
      </td>
    </template>
    <template #assignedUserIds="{ item }">
      <td class="text-ellipsis">
        <FlotoRequesterPicker
          multiple
          as-tag
          :model-value="item.assignedUserIds || undefined"
          disabled
          placeholder="---"
          dropdown-size="small"
        />
      </td>
    </template>
    <template #managedByGroupId="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianGroupPicker
          :model-value="item.managedByGroupId"
          disabled
          :as-input="false"
        />
      </td>
    </template>
    <template #locationId="{ item }">
      <td class="text-ellipsis">
        <FlotoLocationPicker
          :model-value="item.locationId"
          placeholder="---"
          :as-input="false"
          disabled
        />
      </td>
    </template>
    <template #assignedDepartmentId="{ item }">
      <td class="text-ellipsis">
        <FlotoDepartmentPicker
          :model-value="item.assignedDepartmentId"
          :module-name="Constants.ASSET"
          disabled
          :as-input="false"
        />
      </td>
    </template>
    <template #categoryId="{ item }">
      <td class="text-ellipsis">
        <FlotoCategoryPicker
          :model-value="item.categoryId"
          :as-input="false"
          :module-name="parentModuleName"
          placeholder="---"
          size="small"
          disabled
        />
      </td>
    </template>
    <template #companyId="{ item }">
      <td class="text-ellipsis">
        <CompanyPicker :model-value="item.companyId" disabled placeholder="---" as-input />
      </td>
    </template>
    <template #tags="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #origin="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.origin) || '---' }}
      </td>
    </template>
    <template #agentName="{ item }">
      <td class="text-ellipsis">
        {{ item.agentName || '---' }}
      </td>
    </template>
    <template #ipAddress="{ item }">
      <td class="text-ellipsis">
        {{ item.ipAddress || '---' }}
      </td>
    </template>
    <template #hostName="{ item }">
      <td class="text-ellipsis">
        {{ item.hostName || '---' }}
      </td>
    </template>
    <template #computerUuid="{ item }">
      <td class="text-ellipsis">
        {{ item.computerUuid || '---' }}
      </td>
    </template>
    <template #domainName="{ item }">
      <td class="text-ellipsis">
        {{ item.domainName || '---' }}
      </td>
    </template>
    <template #version="{ item }">
      <td class="text-ellipsis">
        {{ item.version || '---' }}
      </td>
    </template>
    <template #swTypeId="{ item }">
      <td class="text-ellipsis">
        <FlotoDropdownPicker :model-value="item.swTypeId" placeholder="---" disabled />
      </td>
    </template>
    <template #swCategoryId="{ item }">
      <td class="text-ellipsis">
        <FlotoCategoryPicker
          :model-value="item.swCategoryId"
          :module-name="Constants.ASSET_SOFTWARE"
          placeholder="---"
          size="small"
          disabled
        />
      </td>
    </template>
    <template #assetGroupId="{ item }">
      <td class="text-ellipsis">
        <AssetGroupPicker
          :model-value="item.assetGroupId"
          placeholder="---"
          :as-input="false"
          size="small"
          disabled
        />
      </td>
    </template>
    <template #ciGroupId="{ item }">
      <td class="text-ellipsis">
        <AssetGroupPicker
          :model-value="item.ciGroupId"
          :module-name="Constants.CMDB"
          placeholder="---"
          :as-input="false"
          size="small"
          disabled
        />
      </td>
    </template>
    <template #assignmentTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.assignmentTime">{{ datetime(item.assignmentTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #acquitionTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.acquitionTime">{{ datetime(item.acquitionTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #createdTime="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.createdAt || item.createdTime) }}
      </td>
    </template>
    <template #updatedTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.updatedAt || item.updatedTime">
          {{ datetime(item.updatedAt || item.updatedTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #updatedById="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </td>
    </template>
    <template #lastAgentSyncTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.lastAgentSyncTime !== 0">{{ datetime(item.lastAgentSyncTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #lastQRAndBarcodeScanDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.lastQRAndBarcodeScanDate">{{
          datetime(item.lastQRAndBarcodeScanDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #lastQRAndBarcodeScanBy="{ item }">
      <td class="text-ellipsis">
        <FlotoRequesterPicker
          :model-value="item.lastQRAndBarcodeScanBy || undefined"
          disabled
          as-tag
          placeholder="---"
          dropdown-size="small"
        />
      </td>
    </template>
    <template #availableQuantity="{ item }">
      <td class="text-ellipsis">
        {{ item.availableQuantity }}
      </td>
    </template>
    <template #approvalStatus="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #ciApprovalStatus="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.ciApprovalStatus">{{ tc(item.ciApprovalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #checkerApprovalStatus="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.checkerApprovalStatus">{{ tc(item.checkerApprovalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <!-- Hardware Property Group -->
    <template #[`HardwarePropertyGroup.auditDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.HardwarePropertyGroup || {}).auditDate">{{
          datetime((item.HardwarePropertyGroup || {}).auditDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`HardwarePropertyGroup.warrentyExpirationDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.HardwarePropertyGroup || {}).warrentyExpirationDate">{{
          datetime((item.HardwarePropertyGroup || {}).warrentyExpirationDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`HardwarePropertyGroup.warrantyStartDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.HardwarePropertyGroup || {}).warrantyStartDate">{{
          datetime((item.HardwarePropertyGroup || {}).warrantyStartDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`HardwarePropertyGroup.warrantySyncLastDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.HardwarePropertyGroup || {}).warrantySyncLastDate">{{
          datetime((item.HardwarePropertyGroup || {}).warrantySyncLastDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`HardwarePropertyGroup.serialNumber`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.HardwarePropertyGroup || {}).serialNumber || '---' }}
      </td>
    </template>
    <template #[`HardwarePropertyGroup.manufacturerId`]="{ item }">
      <td class="text-ellipsis">
        <ManufacturerPicker
          v-if="(item.HardwarePropertyGroup || {}).manufacturerId"
          :model-value="item.HardwarePropertyGroup.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </td>
    </template>
    <!-- Computer Property Group -->
    <template #[`ComputerPropertyGroup.osVersion`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.ComputerPropertyGroup || {}).osVersion || '---' }}
      </td>
    </template>
    <template #[`ComputerPropertyGroup.osArchitecture`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.ComputerPropertyGroup || {}).osArchitecture">{{
          tc((item.ComputerPropertyGroup || {}).osArchitecture)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.osManufacturer`]="{ item }">
      <td class="text-ellipsis">
        <ManufacturerPicker
          v-if="(item.ComputerPropertyGroup || {}).osManufacturer"
          :model-value="item.ComputerPropertyGroup.osManufacturer"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.memorySize`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.ComputerPropertyGroup || {}).memorySize">{{
          formatBytes((item.ComputerPropertyGroup || {}).memorySize, 'gb', false, false)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.diskSize`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.ComputerPropertyGroup || {}).diskSize">{{
          formatBytes((item.ComputerPropertyGroup || {}).diskSize, 'gb', false, false)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.cpuSpeed`]="{ item }">
      <td class="text-ellipsis">
        <HertzPicker
          v-if="(item.ComputerPropertyGroup || {}).cpuSpeed"
          :model-value="item.ComputerPropertyGroup.cpuSpeed"
          unit="ghz"
          text-only
          disabled
        />
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.cpuCoreCount`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.ComputerPropertyGroup || {}).cpuCoreCount || '---' }}
      </td>
    </template>
    <template #[`ComputerPropertyGroup.lastRebootTime`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.ComputerPropertyGroup || {}).lastRebootTime">{{
          datetime((item.ComputerPropertyGroup || {}).lastRebootTime)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerPropertyGroup.lastLoggedInUser`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.ComputerPropertyGroup || {}).lastLoggedInUser || '---' }}
      </td>
    </template>
    <!-- Motherboard / RAM / Computer System -->
    <template #[`MotherboardComponent.manufacturerId`]="{ item }">
      <td class="text-ellipsis">
        <ManufacturerPicker
          v-if="(item.MotherboardComponent || {}).manufacturerId"
          :model-value="item.MotherboardComponent.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </td>
    </template>
    <template #[`MotherboardComponent.serialNumber`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.MotherboardComponent || {}).serialNumber || '---' }}
      </td>
    </template>
    <template #[`MotherboardComponent.version`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.MotherboardComponent || {}).version || '---' }}
      </td>
    </template>
    <template #[`RamPropertyGroup.totalSize`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.RamPropertyGroup || {}).totalSize">{{
          formatBytes((item.RamPropertyGroup || {}).totalSize, 'gb', false, false)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerSystemComponent.manufacturerId`]="{ item }">
      <td class="text-ellipsis">
        <ManufacturerPicker
          v-if="(item.ComputerSystemComponent || {}).manufacturerId"
          :model-value="item.ComputerSystemComponent.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </td>
    </template>
    <template #[`ComputerSystemComponent.modelName`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.ComputerSystemComponent || {}).modelName || '---' }}
      </td>
    </template>
    <template #[`ComputerSystemComponent.systemFamily`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.ComputerSystemComponent || {}).systemFamily || '---' }}
      </td>
    </template>
    <!-- Non-IT Property Group -->
    <template #[`NonITPropertyGroup.auditDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.NonITPropertyGroup || {}).auditDate">{{
          datetime((item.NonITPropertyGroup || {}).auditDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`NonITPropertyGroup.warrentyExpirationDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.NonITPropertyGroup || {}).warrentyExpirationDate">{{
          datetime((item.NonITPropertyGroup || {}).warrentyExpirationDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`NonITPropertyGroup.warrantyStartDate`]="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.NonITPropertyGroup || {}).warrantyStartDate">{{
          datetime((item.NonITPropertyGroup || {}).warrantyStartDate)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #[`NonITPropertyGroup.serialNumber`]="{ item }">
      <td class="text-ellipsis">
        {{ (item.NonITPropertyGroup || {}).serialNumber || '---' }}
      </td>
    </template>
    <template v-for="col in customFieldColumns" :key="col.key" v-slot:[col.key]="{ item }">
      <td class="text-ellipsis">
        <ListTableCustomFieldValue :module-name="moduleName" :column="col" :item="item" />
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <div class="flex justify-left items-center">
            <AssetEditDrawer
              v-if="showEdit"
              :default-value="item"
              :update="handleUpdate"
              :movement-type="resource.movementType"
              :disabled="resource.status === 'cancelled' || resource.status === 'completed'"
            />
            <FlotoDeleteBtn
              only-icon
              :message="
                t('confirm_delete_item', {
                  item: `${tc('asset')}`,
                })
              "
              :disabled="
                resource.status === 'cancelled' ||
                resource.status === 'completed' ||
                resource.approvalStatus === 'approved' ||
                resource.approvalStatus === 'pre_approved'
              "
              @confirm="remove"
            />
          </div>
        </slot>
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import AssetPickerDrawer from '@/components/data-picker/asset-picker-drawer.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import AssetMovementRepairTypePicker from '@/components/data-picker/asset-movement-repair-type-picker.vue'
import AssetConditionPicker from '@/components/data-picker/asset-condition-picker.vue'
import { getAssetsApi, updateAssetsApi } from '@/modules/asset-management/api/asset-movement-api.js'
import { transformSearchCriteriasForServer } from '@/data/search'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { assetMovementAssetSelectionFixedSearchParams } from '@/components/search/sources'
import AssetEditDrawer from './asset-edit-drawer.vue'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { getAvailableColumnsForTable } from '@/modules/asset/helpers/table-columns'
import { flattenFields } from '@data/form'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '@/modules/asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { findValueObject } from '@data/recursive'
import formatBytes from '@/filters/bytes'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import HertzPicker from '@/components/data-picker/hertz-picker.vue'
import AssetGroupPicker from '@/components/data-picker/asset-group-picker.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import { flattenAssetItems } from '@/data/asset-flatten'

defineOptions({
  name: 'AssetsList',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  searchable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  resourceId: { type: Number, default: undefined },
  resource: { type: Object, default: undefined },
  movement: { type: Object, default: undefined },
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  hoverableActions: { type: Boolean, default: false },
  showEdit: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  excludedIds: {
    type: Array,
    default() {
      return []
    },
  },
  ids: {
    type: Array,
    default: undefined,
  },
  hiddenColumns: {
    type: Array,
    default() {
      return ['actions']
    },
  },
  deleteFn: { type: Function, default: undefined },
  isApproval: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

// Composables
const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const { isPortalLogin } = useAuthComputed()
const { defaultListingColumns } = usePreferenceComputed()
const { assetForm } = useFormComputed()
const { assetTypeOptions } = useAssetTypeComputed()

const parentModuleName = computed(() => {
  return [
    Constants.ASSET_HARDWARE,
    Constants.ASSET_SOFTWARE,
    Constants.ASSET_NON_IT,
    Constants.ASSET_CONSUMABLE,
  ].includes(props.moduleName)
    ? Constants.ASSET
    : props.moduleName
})

const getPreferenceColumns = () => {
  if (!props.moduleName) return []
  const selectedColumnKeys = defaultListingColumns.value(props.moduleName)
  if (!selectedColumnKeys || selectedColumnKeys.length === 0) return []

  const form = assetForm.value
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  const allTypefields = customFieldsForAllAssetType(filteredFields, props.moduleName)
  const assetType = findValueObject(
    assetTypeOptions.value,
    getAssetTypeSystemName[props.moduleName],
    'children',
    'systemName'
  )
  const assetTypeId = (assetType || {}).id
  const assetTypeFields = customFieldForAssetType(props.moduleName, filteredFields, [assetTypeId])
  const customFields = [...allTypefields, ...assetTypeFields]
  const allAvailable = getAvailableColumnsForTable(props.moduleName, customFields)

  return selectedColumnKeys.map((key) => allAvailable.find((c) => c.key === key)).filter(Boolean)
}

// Reactive state
const list = ref(null)
const actionSticked = ref([])
const searchCriteria = ref(
  props.moduleName ? transformSearchCriteriasForServer(props.moduleName, []) : {}
)

// Computed properties
const assetModuleRoute = computed(() => {
  return (routeName, options) => {
    return modulesStore.getModuleRoute('asset', routeName, options)
  }
})

// Gated on portal login, not on `isApproval`: technician approvers can open the
// asset record, portal requesters have no technician asset page to open.
const canOpenAsset = computed(() => !isPortalLogin.value)

const additionSearchParams = computed(() => {
  return assetMovementAssetSelectionFixedSearchParams().filter((source) => {
    return source.supportedIn.indexOf(props.resource.movementType) >= 0
  })
})

// Table columns
const tableColumns = computed(() => {
  const staticColumns = [
    {
      name: `${t('id')}`,
      key: 'name',
      minWidth: '100px',
    },
    {
      name: `${tc('name')}`,
      key: 'displayName',
      width: '150px',
      minWidth: '150px',
    },
    ...(props.hiddenColumns.indexOf('assetTypeId') < 0
      ? [
          {
            name: `${tc('asset_type')}`,
            key: 'assetTypeId',
            width: '150px',
            minWidth: '150px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('statusId') < 0
      ? [
          {
            name: `${tc('status')}`,
            key: 'statusId',
            minWidth: '100px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('barCode') < 0
      ? [
          {
            name: `${tc('barcode')}`,
            key: 'barCode',
            width: '150px',
            minWidth: '150px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('assetCondition') < 0
      ? [
          {
            name: `${t('asset_condition')}`,
            key: 'assetCondition',
            width: '150px',
            minWidth: '150px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('inWarranty') < 0
      ? [
          {
            name: `${tc('in_warranty')}`,
            key: 'inWarranty',
            width: '100px',
            minWidth: '100px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('remarks') < 0
      ? [
          {
            name: `${tc('remark', 2)}`,
            key: 'remarks',
            width: '150px',
            minWidth: '150px',
          },
        ]
      : []),
    ...(props.resource && props.resource.movementType === 'return_from_repair'
      ? [
          {
            name: `${tc('sent_date')}`,
            key: 'movementDate',
            width: '200px',
            minWidth: '200px',
          },
        ]
      : []),
    ...(props.resource &&
    props.resource.movementType === 'return_from_repair' &&
    props.hiddenColumns.indexOf('repairType') < 0
      ? [
          {
            name: `${tc('repair_type')}`,
            key: 'repairType',
            width: '150px',
            minWidth: '150px',
          },
        ]
      : []),
    ...(props.resource &&
    props.resource.movementType === 'return_from_repair' &&
    props.hiddenColumns.indexOf('warrantyCovered') < 0
      ? [
          {
            name: `${tc('warranty_covered')}`,
            key: 'warrantyCovered',
            width: '100px',
            minWidth: '100px',
          },
        ]
      : []),
    ...(props.resource &&
    props.resource.movementType === 'return_from_repair' &&
    props.hiddenColumns.indexOf('replaced') < 0
      ? [
          {
            name: `${tc('replaced')}`,
            key: 'replaced',
            width: '100px',
            minWidth: '100px',
          },
        ]
      : []),
    ...(props.resource &&
    props.resource.movementType === 'return_from_repair' &&
    props.hiddenColumns.indexOf('replaceBy') < 0
      ? [
          {
            name: `${tc('replaced_by')}`,
            key: 'replaceBy',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('referenceNumber') < 0
      ? [
          {
            name: `${t('reference_number')}`,
            key: 'referenceNumber',
            width: '100px',
            minWidth: '100px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('expectedDate') < 0
      ? [
          {
            name: `${tc('expected_return_date')}`,
            key: 'expectedDate',
            width: '180px',
            minWidth: '180px',
          },
        ]
      : []),
  ]

  // Append user-selected preference columns (deduplicated against static keys)
  // Exclude ID columns (name/ciName) — already shown as static ID column
  // hiddenColumns only applies to static columns above, NOT to preference columns
  // (preference columns are user-selected from the main list page and should always show)
  const preferenceColumns = getPreferenceColumns()
  // Keys are compared lowercased: the two sources disagree on casing for the same
  // column (static 'barCode' vs preference 'barcode'), so an exact-match dedup
  // lets the alias through and renders the column twice.
  const excludeKeys = new Set(['name', 'ciname'])
  const staticKeys = new Set(staticColumns.map((c) => String(c.key).toLowerCase()))
  const additionalColumns = preferenceColumns
    .filter((c) => {
      const key = String(c.key).toLowerCase()
      return !staticKeys.has(key) && !excludeKeys.has(key)
    })
    .map((c) => ({
      ...c,
      minWidth: c.minWidth || '100px',
    }))

  const allColumns = [...staticColumns, ...additionalColumns]

  // Actions column always goes last
  if (props.hasActions) {
    allColumns.push({
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '120px',
    })
  }

  return allColumns
})

const customFieldColumns = computed(() =>
  (tableColumns.value || []).filter((c) => /^\d+$/.test(c.key))
)

// Methods
const applyCriteria = (criteria, refreshList) => {
  searchCriteria.value = criteria
  refreshList()
}

const refresh = () => {
  list.value?.refresh()
}

const handleUpdate = (item) => {
  return updateAssetsApi(props.resource.id, item.id, item).then((data) => {
    refresh()
    return data
  })
}

const getAssetsTab = (limit, offset) => {
  const criterias = CloneDeep(searchCriteria.value)
  let filters = {}
  if (props.excludedIds.length) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  const promise = props.fetchFn
    ? props.fetchFn(filters, criterias, limit, offset)
    : getAssetsApi(props.resourceId, props.isApproval)
  return Promise.resolve(promise).then((result) => {
    if (!result || !Array.isArray(result.items)) return result
    return {
      ...result,
      items: flattenAssetItems(result.items),
    }
  })
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

const deleteAssetsFn = (item) => {
  if (props.deleteFn) {
    return props.deleteFn(item)
  } else {
    return Promise.resolve({})
  }
}

const fetchAssetData = (moduleName, searchCriterias, limit, offset) => {
  return searchAssetsApi(moduleName, searchCriterias, limit, offset)
}

// Expose methods for parent component access
defineExpose({
  refresh,
})
</script>
