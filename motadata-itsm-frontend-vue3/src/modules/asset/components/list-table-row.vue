<template>
  <tr
    :key="item.rowKey || item.id"
    :data-index="index"
    :class="{
      'active-cursor': index === currentCursorPosition,
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td v-if="selectable" class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        external-link
        internal-link
        :open-in-new-tab="openInNewTab"
        :link="
          !authComputed.isPortalLogin.value
            ? modulesStore.getModuleRoute('asset', 'view', {
                params: { id: item.id, assetType: moduleName },
              })
            : ''
        "
      />
      <ResourceListTitle
        v-else-if="column.key === 'ciName'"
        :name="item.ciName"
        external-link
        internal-link
        :open-in-new-tab="openInNewTab"
        :link="
          !authComputed.isPortalLogin.value
            ? modulesStore.getModuleRoute('cmdb', 'view', {
                params: { id: item.id, ciType: Constants.CMDB },
              })
            : ''
        "
      />
      <!-- <ResourceListTitle
        v-if="column.key === 'displayName'"
        :name="item.name"
        :subject="item.displayName"
        external-link
        internal-link
        :link="
          item.archived === false
            ? modulesStore.getModuleRoute('asset', 'view', {
                params: { id: item.id, assetType: moduleName },
              })
            : undefined
        "
      /> -->
      <template v-else-if="column.key === 'barcodeAndQrcode'">
        <span v-if="item.barCode || hasBarcodeSupport">
          <BarcodeQrcodeRenderer :asset="item" :module-name="item.model" />
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'displayName'">
        <FlotoDot v-if="showAgentStatus" :bg="agentStatus" class="cursor-pointer mr-1" :size="12" />
        {{ item.displayName }}
      </template>
      <template v-else-if="column.key === 'ciDisplayName'">
        <FlotoDot v-if="showAgentStatus" :bg="agentStatus" class="cursor-pointer mr-1" :size="12" />
        {{ item.ciDisplayName }}
      </template>
      <template v-else-if="column.key === 'assetTypeId'">
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="sm" class="mr-2" />
          <FlotoAssetTypePicker
            :model-value="item.assetTypeId"
            :disabled="isFieldDisabled"
            :available-asset-type="getAssetTypeSystemName[item.model]"
            @update:model-value="update({ id: item.id, assetTypeId: $event })"
          />
        </div>
      </template>
      <template v-else-if="column.key === 'ciTypeId'">
        <div class="flex">
          <AssetTypeIcon :ci-type-id="item.ciTypeId" size="md" class="mr-2" />
          <FlotoCITypePicker
            :model-value="item.ciTypeId"
            :disabled="isFieldDisabled"
            :available-asset-type="getAssetTypeSystemName[item.model]"
            @update:model-value="update({ id: item.id, ciTypeId: $event })"
          />
        </div>
      </template>
      <template v-else-if="column.key === 'statusId'">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="Constants.ASSET"
          :disabled="
            item.archived ||
            moduleName === Constants.CHANGE ||
            authComputed.isPortalLogin.value ||
            disabled
          "
          @update:model-value="
            update({
              id: item.id,
              statusId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'ciStatusId'">
        <FlotoStatusPicker
          :model-value="item.ciStatusId"
          :module-name="Constants.CMDB"
          :disabled="isFieldDisabled"
          @update:model-value="
            update({
              id: item.id,
              ciStatusId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'impactId'">
        <FlotoImpactPicker
          :model-value="item.impactId"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, impactId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'managedById'">
        <FlotoTechnicianPicker
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.managedById"
          :group-id="item.managedByGroupId"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, managedById: $event })"
        />
      </template>
      <template v-else-if="column.key === 'assignedUserIds'">
        <UsedByPicker
          :model-value="item.assignedUserIds || undefined"
          :confirm="requiresUsedByConfirm"
          :disabled="isFieldDisabled"
          as-tag
          placeholder="---"
          dropdown-size="small"
          @update:model-value="update({ id: item.id, assignedUserIds: $event })"
        />
      </template>
      <template v-else-if="column.key === 'lastQRAndBarcodeScanBy'">
        <FlotoRequesterPicker
          :model-value="item.lastQRAndBarcodeScanBy || undefined"
          disabled
          as-tag
          placeholder="---"
          dropdown-size="small"
          @update:model-value="update({ id: item.id, assignedUserIds: $event })"
        />
      </template>
      <template v-else-if="column.key === 'lastQRAndBarcodeScanDate'">
        <span v-if="item.lastQRAndBarcodeScanDate">
          {{ formatDateTime(item.lastQRAndBarcodeScanDate) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'assetCondition'">
        <AssetConditionPicker
          :model-value="item.assetCondition || undefined"
          :disabled="isFieldDisabled"
          keep-unassigned
          placeholder="---"
          dropdown-size="small"
          @update:model-value="update({ id: item.id, assetCondition: $event })"
        />
      </template>
      <template v-else-if="column.key === 'managedByGroupId'">
        <FlotoTechnicianGroupPicker
          :model-value="item.managedByGroupId"
          :disabled="isFieldDisabled"
          :as-input="false"
          @update:model-value="update({ id: item.id, managedByGroupId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'locationId'">
        <FlotoLocationPicker
          :model-value="item.locationId"
          placeholder="---"
          :as-input="false"
          :module-name="moduleName"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, locationId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'assignedDepartmentId'">
        <FlotoDepartmentPicker
          :model-value="item.assignedDepartmentId"
          :module-name="Constants.ASSET"
          :disabled="isFieldDisabled"
          :as-input="false"
          @update:model-value="update({ id: item.id, assignedDepartmentId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'allocationStatusId'">
        <FlotoStatusPicker
          :model-value="item.allocationStatusId || item.statusId"
          :module-name="Constants.ASSET"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'allocationLocationId'">
        <FlotoLocationPicker
          :model-value="item.allocationLocationId || item.locationId"
          placeholder="---"
          :as-input="false"
          :module-name="moduleName"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'allocationDepartmentId'">
        <FlotoDepartmentPicker
          :model-value="item.allocationDepartmentId || item.assignedDepartmentId"
          placeholder="---"
          :module-name="Constants.ASSET"
          :as-input="false"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'allocatedQuantityForUser'">
        {{ item.allocatedQuantityForUser }}
      </template>
      <template v-else-if="column.key === 'allocatedOn'">
        <span v-if="item.allocatedOn">{{ formatDateTime(item.allocatedOn) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'companyId'">
        <CompanyPicker
          :model-value="item.companyId"
          :disabled="isFieldDisabled"
          placeholder="---"
          as-input
          @update:model-value="update({ id: item.id, companyId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'version'">
        {{ item.version || '---' }}
      </template>
      <template v-else-if="column.key === 'barcode'">
        {{ item.barCode || '---' }}
      </template>
      <template v-else-if="column.key === 'assignmentTime'">
        <span v-if="item.assignmentTime">
          {{ formatDateTime(item.assignmentTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'acquitionTime'">
        <span v-if="item.acquitionTime">
          {{ formatDateTime(item.acquitionTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ipAddress'">
        {{ item.ipAddress || '---' }}
      </template>
      <template v-else-if="column.key === 'hostName'">
        {{ item.hostName || '---' }}
      </template>
      <template v-else-if="column.key === 'computerUuid'">
        {{ item.computerUuid || '---' }}
      </template>
      <template v-else-if="column.key === 'domainName'">
        {{ item.domainName || '---' }}
      </template>
      <template v-else-if="column.key === 'origin'">
        {{ tc(item.origin) || '---' }}
      </template>
      <template v-else-if="column.key === 'agentName'">
        {{ item.agentName || '---' }}
      </template>
      <template v-else-if="column.key === 'assetGroupId'">
        <AssetGroupPicker
          :model-value="item.assetGroupId"
          placeholder="---"
          :as-input="false"
          size="small"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, assetGroupId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'vendorId'">
        <VendorPicker
          :model-value="item.vendorId"
          placeholder="---"
          :as-input="false"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, vendorId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'ciGroupId'">
        <AssetGroupPicker
          :model-value="item.ciGroupId"
          :module-name="Constants.CMDB"
          placeholder="---"
          :as-input="false"
          size="small"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, ciGroupId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'swTypeId'">
        <SoftwareTypePicker
          :model-value="item.swTypeId"
          placeholder="---"
          :as-input="false"
          :disabled="
            Boolean(item.archived || item.softwareLicenseId || authComputed.isPortalLogin.value)
          "
          @update:model-value="update({ id: item.id, swTypeId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'swCategoryId'">
        <FlotoCategoryPicker
          :model-value="item.swCategoryId"
          :module-name="moduleName"
          placeholder="---"
          :as-input="false"
          size="small"
          :disabled="isFieldDisabled"
          @update:model-value="update({ id: item.id, swCategoryId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'categoryId'">
        <FlotoCategoryPicker
          :model-value="item.categoryId"
          :as-input="false"
          :module-name="parentModuleName"
          placeholder="---"
          :disabled="isFieldDisabled"
          size="small"
          @update:model-value="update({ id: item.id, categoryId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.auditDate'">
        <span v-if="(item.HardwarePropertyGroup || {}).auditDate">
          {{ formatDateTime((item.HardwarePropertyGroup || {}).auditDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.warrentyExpirationDate'">
        <span v-if="(item.HardwarePropertyGroup || {}).warrentyExpirationDate">
          {{
            formatDateTime(
              (item.HardwarePropertyGroup || {}).warrentyExpirationDate,
              undefined,
              false
            )
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.serialNumber'">
        <span v-if="(item.HardwarePropertyGroup || {}).serialNumber">
          {{ (item.HardwarePropertyGroup || {}).serialNumber }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.warrantyStartDate'">
        <span v-if="(item.HardwarePropertyGroup || {}).warrantyStartDate">
          {{
            formatDateTime((item.HardwarePropertyGroup || {}).warrantyStartDate, undefined, false)
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.warrantySyncLastDate'">
        <span v-if="(item.HardwarePropertyGroup || {}).warrantySyncLastDate">
          {{
            formatDateTime(
              (item.HardwarePropertyGroup || {}).warrantySyncLastDate,
              undefined,
              false
            )
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'HardwarePropertyGroup.manufacturerId'">
        <ManufacturerPicker
          v-if="(item.HardwarePropertyGroup || {}).manufacturerId"
          :model-value="item.HardwarePropertyGroup.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.osVersion'">
        <span v-if="(item.ComputerPropertyGroup || {}).osVersion">
          {{ (item.ComputerPropertyGroup || {}).osVersion }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.lastRebootTime'">
        <span v-if="(item.ComputerPropertyGroup || {}).lastRebootTime">
          {{ formatDateTime((item.ComputerPropertyGroup || {}).lastRebootTime) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.osManufacturer'">
        <ManufacturerPicker
          v-if="(item.ComputerPropertyGroup || {}).osManufacturer"
          :model-value="item.ComputerPropertyGroup.osManufacturer"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.memorySize'">
        <span v-if="(item.ComputerPropertyGroup || {}).memorySize">
          {{ formatBytes((item.ComputerPropertyGroup || {}).memorySize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.lastLoggedInUser'">
        <span v-if="(item.ComputerPropertyGroup || {}).lastLoggedInUser">
          {{ (item.ComputerPropertyGroup || {}).lastLoggedInUser }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.diskSize'">
        <span v-if="(item.ComputerPropertyGroup || {}).diskSize">
          {{ formatBytes((item.ComputerPropertyGroup || {}).diskSize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.cpuSpeed'">
        <!-- <span v-if="(item.ComputerPropertyGroup || {}).cpuSpeed"> -->
        <HertzPicker
          v-if="(item.ComputerPropertyGroup || {}).cpuSpeed"
          :model-value="item.ComputerPropertyGroup.cpuSpeed"
          auto-focus
          unit="ghz"
          text-only
          disabled
        />
        <!-- {{ (item.ComputerPropertyGroup || {}).cpuSpeed | hertz('ghz') }} -->
        <!-- </span> -->
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.cpuCoreCount'">
        <span v-if="(item.ComputerPropertyGroup || {}).cpuCoreCount">
          {{ (item.ComputerPropertyGroup || {}).cpuCoreCount }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'MotherboardComponent.manufacturerId'">
        <ManufacturerPicker
          v-if="(item.MotherboardComponent || {}).manufacturerId"
          :model-value="item.MotherboardComponent.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'MotherboardComponent.serialNumber'">
        <span v-if="(item.MotherboardComponent || {}).serialNumber">
          {{ (item.MotherboardComponent || {}).serialNumber }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'MotherboardComponent.version'">
        <span v-if="(item.MotherboardComponent || {}).version">
          {{ (item.MotherboardComponent || {}).version }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'RamPropertyGroup.totalSize'">
        <span v-if="(item.RamPropertyGroup || {}).totalSize">
          {{ formatBytes((item.RamPropertyGroup || {}).totalSize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerSystemComponent.manufacturerId'">
        <ManufacturerPicker
          v-if="(item.ComputerSystemComponent || {}).manufacturerId"
          :model-value="item.ComputerSystemComponent.manufacturerId"
          as-input
          disabled
          text-only
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerSystemComponent.modelName'">
        <span v-if="(item.ComputerSystemComponent || {}).modelName">
          {{ (item.ComputerSystemComponent || {}).modelName }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerSystemComponent.systemFamily'">
        <span v-if="(item.ComputerSystemComponent || {}).systemFamily">
          {{ (item.ComputerSystemComponent || {}).systemFamily }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ComputerPropertyGroup.osArchitecture'">
        <span v-if="(item.ComputerPropertyGroup || {}).osArchitecture">
          {{ tc((item.ComputerPropertyGroup || {}).osArchitecture) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'NonITPropertyGroup.auditDate'">
        <span v-if="(item.NonITPropertyGroup || {}).auditDate">
          {{ formatDateTime((item.NonITPropertyGroup || {}).auditDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'NonITPropertyGroup.warrentyExpirationDate'">
        <span v-if="(item.NonITPropertyGroup || {}).warrentyExpirationDate">
          {{
            formatDateTime((item.NonITPropertyGroup || {}).warrentyExpirationDate, undefined, false)
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'NonITPropertyGroup.warrantyStartDate'">
        <span v-if="(item.NonITPropertyGroup || {}).warrantyStartDate">
          {{ formatDateTime((item.NonITPropertyGroup || {}).warrantyStartDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>

      <template v-else-if="column.key === 'NonITPropertyGroup.serialNumber'">
        <span v-if="(item.NonITPropertyGroup || {}).serialNumber">
          {{ (item.NonITPropertyGroup || {}).serialNumber }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'EoslPropertyGroup.releaseDate'">
        <span v-if="(item.EoslPropertyGroup || {}).releaseDate">
          {{ formatDateTime((item.EoslPropertyGroup || {}).releaseDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'EoslPropertyGroup.endOfActiveSupportDate'">
        <span v-if="(item.EoslPropertyGroup || {}).endOfActiveSupportDate">
          {{
            formatDateTime((item.EoslPropertyGroup || {}).endOfActiveSupportDate, undefined, false)
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'EoslPropertyGroup.endOfLifeDate'">
        <span v-if="(item.EoslPropertyGroup || {}).endOfLifeDate">
          {{ formatDateTime((item.EoslPropertyGroup || {}).endOfLifeDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'EoslPropertyGroup.endOfExtendedSupportDate'">
        <span v-if="(item.EoslPropertyGroup || {}).endOfExtendedSupportDate">
          {{
            formatDateTime(
              (item.EoslPropertyGroup || {}).endOfExtendedSupportDate,
              undefined,
              false
            )
          }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'EoslPropertyGroup.eoslStatus'">
        <span v-if="item.EoslPropertyGroup?.eoslStatus">
          {{ tc(item.EoslPropertyGroup.eoslStatus) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'createdTime'">
        {{ formatDateTime(item.createdAt) }}
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        {{ formatDateTime(item.updatedAt) }}
      </template>
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>
      <template v-else-if="column.key === 'lastAgentSyncTime'">
        <span v-if="item.lastAgentSyncTime !== 0">
          {{ formatDateTime(item.lastAgentSyncTime) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'availableQuantity'">
        {{ item.availableQuantity }}
      </template>
      <template v-else-if="column.key === 'totalQuantity'">
        {{ item.totalQuantity }}
      </template>
      <template v-else-if="column.key === 'allocatedQuantity'">
        {{ item.allocatedQuantity }}
      </template>
      <template v-else-if="column.key === 'minQuantity'">
        {{ item.minQuantity }}
      </template>
      <template v-else-if="column.key === 'minQuantityType'">
        <span v-if="item.minQuantityType">{{ tc(item.minQuantityType) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'approvalStatus'">
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ciApprovalStatus'">
        <span v-if="item.ciApprovalStatus">{{ tc(item.ciApprovalStatus) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'checkerApprovalStatus'">
        <span v-if="item.checkerApprovalStatus">{{ tc(item.checkerApprovalStatus) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else-if="column.key === 'createdById'">
        <template v-if="authComputed.isPortalLogin.value">
          <FlotoRequesterPicker
            :placeholder="item.createdBy === systemUserId ? `${tc('system')}` : '---'"
            :model-value="item.createdBy"
            max-width="100%"
            disabled
          />
        </template>
        <template v-else>
          <FlotoUserDrawer :user-id="item.createdBy" />
        </template>
      </template>
      <template v-else> Column Slot Missing! </template>
      <!-- custom field slots -->
    </td>
  </tr>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import formatDateTime from '@/filters/datetime'
import formatBytes from '@/filters/bytes'
import formatHertz from '@/filters/hertz'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import AssetGroupPicker from '@/components/data-picker/asset-group-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import AssetConditionPicker from '@/components/data-picker/asset-condition-picker.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import {
  getAssetTypeSystemName,
  requiresUsedByConfirm as requiresUsedByConfirmFor,
} from '@/modules/asset/helpers/asset-type'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import BarcodeQrcodeRenderer from '@/modules/asset/components/barcode-qrcode-renderer.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import HertzPicker from '@/components/data-picker/hertz-picker.vue'
import UsedByPicker from '@/modules/asset/components/used-by-picker.vue'

// Component options
defineOptions({
  name: 'TableListRow',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  currentCursorPosition: { type: Number, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  selectable: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  openInNewTab: { type: Boolean, default: false },
  showAgentStatus: { type: Boolean, default: true },
})

// Composables
const { tc } = useI18n()
const modulesStore = useModulesStore()
const authComputed = useAuthComputed()
const preferenceComputed = usePreferenceComputed()

// Injected dependencies
const activeTechniciansContext = inject('activeTechniciansContext')

// Constants
const systemUserId = -93102

// Computed properties
const parentModuleName = computed(() => {
  return [
    Constants.ASSET_HARDWARE,
    Constants.ASSET_SOFTWARE,
    Constants.ASSET_NON_IT,
    Constants.ASSET_CONSUMABLE,
  ].indexOf(props.moduleName) >= 0
    ? Constants.ASSET
    : props.moduleName
})

const requiresUsedByConfirm = computed(() => requiresUsedByConfirmFor(props.moduleName))

const isFieldDisabled = computed(() => {
  return props.item.archived || authComputed.isPortalLogin.value || props.disabled
})

const hasBarcodeSupport = computed(() => {
  return Boolean(preferenceComputed.tenantPrefrences.value?.qrCodeSupport)
})

const agentStatus = computed(() => {
  if (props.item.agentActiveStatus) {
    if (props.item.agentActiveStatus === 'active') {
      return '#6bda7b'
    }
    if (props.item.agentActiveStatus === 'not_active') {
      return '#ffe000'
    }
    if (props.item.agentActiveStatus === 'not_applicable') {
      return ''
    }
  }
  return ''
})
</script>
