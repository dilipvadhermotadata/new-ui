<template>
  <component
    :is="selectionComponent"
    ref="list"
    :as-table="!isCardView"
    :class="{ 'card-view': isCardView }"
    :scrollable="searchable || scrollable"
    :module-name="moduleName"
    :immediate="!isEnableSearchSelector || !searchable"
    :fetch-fn="fetchTicketFn"
    :update-fn="updateTicketFn"
    :columns="tableColumns"
    item-key-prop="rowKey"
    :selectable="selectable"
    :max-allowed-selection="maxAllowedSelection"
    :default-selected-item-ids="defaultSelectedItemIds"
    v-bind="$attrs"
    default-sort="createdTime"
    :use-padding="false"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable || cardView" v-slot:add-controls="{ refreshList }">
      <slot v-if="searchable" name="search-selector">
        <MRow class="items-center">
          <MCol>
            <h5 class="font-normal inline-block mb-0">
              {{ moduleName === constants.CMDB ? tc('ci', 2) : tc(moduleName, 2) }}
            </h5>
            <FlotoSearchSelector
              v-if="isEnableSearchSelector"
              :value="currentSelectedSearch"
              exclude-archived-spam-qual
              :allow-pin="false"
              :persist-search="false"
              :module-name="moduleName"
              @change="currentSelectedSearch = $event"
            />
          </MCol>
        </MRow>
      </slot>
      <div class="flex items-center gap-3" :class="compactToolbar ? 'mb-4' : 'my-4'">
        <div
          v-if="searchable"
          class="flex-1 min-w-0"
          :class="{
            invisible:
              ((currentSelectedSearch || {}).systemName || '').indexOf('spam') >= 0 ||
              ((currentSelectedSearch || {}).systemName || '').indexOf('archive') >= 0,
          }"
        >
          <FlotoSearchBar
            :value="searchCriteria"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            v-bind="{
              ...searchBarProps,
              ...(isEnableSearchSelector
                ? {
                    defaultValue: currentSelectedSearch ? currentSelectedSearch.qualifications : [],
                  }
                : {}),
              ...(isEnableSearchSelector ? { value: searchCriteria } : {}),
              ...(isEnableSearchSelector
                ? { shouldNotifyOnDefaultChange: notifyOnDefaultChange }
                : {}),
            }"
            @change="applyCriteria($event, refreshList)"
          />
        </div>
        <ViewModeToggle
          v-if="showViewToggle"
          v-model="viewMode"
          :storage-key="viewModeStorageKey"
          class="ml-auto"
        />
      </div>
    </template>
    <template v-if="allowBulkAction" v-slot:bulk-actions="slotData">
      <BulkActions
        v-bind="slotData"
        :resource-id="resourceId"
        :module-name="moduleName"
        mode="license_installation"
        @refresh="$emit('refresh')"
      />
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:displayName="{ item }">
      <td>
        <ResourceListTitle
          v-if="moduleName === constants.CMDB"
          :name="item.ciName"
          :subject="item.ciDisplayName"
          :created-at="0"
          open-in-new-tab
          :link="getCmdbLink(item)"
          :internal-link="linkable"
        />
        <ResourceListTitle
          v-else
          :name="item.name"
          :subject="item.displayName"
          :created-at="0"
          open-in-new-tab
          :link="getAssetLink(item)"
          :internal-link="linkable"
        />
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('assetTypeId') < 0" v-slot:assetTypeId="{ item }">
      <td>
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
          <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled />
        </div>
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('ciTypeId') < 0" v-slot:ciTypeId="{ item }">
      <td>
        <div class="flex">
          <AssetTypeIcon :ci-type-id="item.ciTypeId" size="md" class="mr-2" />
          <FlotoCITypePicker :model-value="item.ciTypeId" disabled />
        </div>
      </td>
    </template>
    <template v-slot:statusId="{ item }">
      <td>
        <FlotoStatusPicker
          v-if="moduleName === constants.CMDB"
          :module-name="constants.CMDB"
          placeholder="---"
          :model-value="item.ciStatusId"
          disabled
        />
        <FlotoStatusPicker
          v-else
          :module-name="constants.ASSET"
          placeholder="---"
          :model-value="item.allocationStatusId || item.statusId"
          disabled
        />
      </td>
    </template>
    <template v-slot:impactId="{ item }">
      <td>
        <FlotoImpactPicker :model-value="item.impactId" disabled placeholder="---" />
      </td>
    </template>
    <template v-slot:ipAddress="{ item }">
      <td>
        {{ item.ipAddress || '---' }}
      </td>
    </template>
    <template v-slot:hostName="{ item }">
      <td>
        {{ item.hostName || '---' }}
      </td>
    </template>
    <template v-slot:managedById="{ item }">
      <td>
        <FlotoTechnicianPicker
          :model-value="item.managedById"
          :group-id="item.managedByGroupId"
          disabled
        />
      </td>
    </template>
    <template v-slot:ignoreVersion="{ item, update }">
      <td align="center">
        <MSwitch
          :model-value="item.ignoreVersion"
          size="small"
          class="mr-2"
          @update:model-value="update(item)"
        />
      </td>
    </template>
    <template v-slot:assignedUserIds="{ item }">
      <td>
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
    <template v-slot:managedByGroupId="{ item }">
      <td>
        <FlotoTechnicianGroupPicker
          :model-value="item.managedByGroupId"
          disabled
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:version="{ item }">
      <td>
        {{ item.version || '---' }}
      </td>
    </template>
    <template v-slot:swTypeId="{ item }">
      <td>
        <SoftwareTypePicker
          :model-value="item.swTypeId"
          placeholder="---"
          as-input
          size="small"
          disabled
        />
      </td>
    </template>
    <template v-slot:swCategoryId="{ item }">
      <td>
        <FlotoCategoryPicker
          :model-value="item.swCategoryId"
          :module-name="constants.ASSET_SOFTWARE"
          class="w-full"
          placeholder="---"
          size="small"
          disabled
        />
      </td>
    </template>
    <template
      v-if="hiddenColumns.indexOf('lastDiscoveredTime') < 0"
      v-slot:lastDiscoveredTime="{ item }"
    >
      <td>
        <span v-if="item.lastDiscoveredTime">
          {{ datetime(item.lastDiscoveredTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:barcodeAndQrcode="{ item }">
      <td>
        <span v-if="item.barCode || tenantPrefrences.qrCodeSupport">
          <BarcodeQrcodeRenderer :asset="item" :module-name="item.model" />
        </span>
        <span v-else>---</span>
      </td>
    </template>

    <template v-slot:createdTime="{ item }">
      <td>
        <span>
          {{ datetime(item.createdAt || item.createdTime) }}
        </span>
      </td>
    </template>
    <template v-slot:locationId="{ item }">
      <td>
        <FlotoLocationPicker
          :model-value="item.locationId"
          placeholder="---"
          :as-input="false"
          disabled
        />
      </td>
    </template>
    <template v-slot:assignedDepartmentId="{ item }">
      <td>
        <FlotoDepartmentPicker
          :model-value="item.assignedDepartmentId"
          :module-name="constants.ASSET"
          disabled
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:categoryId="{ item }">
      <td>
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
    <template v-slot:companyId="{ item }">
      <td>
        <CompanyPicker :model-value="item.companyId" disabled placeholder="---" as-input />
      </td>
    </template>
    <template v-slot:tags="{ item }">
      <td>
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:origin="{ item }">
      <td>
        {{ tc(item.origin) || '---' }}
      </td>
    </template>
    <template v-slot:agentName="{ item }">
      <td>
        {{ item.agentName || '---' }}
      </td>
    </template>
    <template v-slot:barcode="{ item }">
      <td>
        {{ item.barCode || '---' }}
      </td>
    </template>
    <template v-slot:computerUuid="{ item }">
      <td>
        {{ item.computerUuid || '---' }}
      </td>
    </template>
    <template v-slot:domainName="{ item }">
      <td>
        {{ item.domainName || '---' }}
      </td>
    </template>
    <template v-slot:assetGroupId="{ item }">
      <td>
        <AssetGroupPicker
          :model-value="item.assetGroupId"
          placeholder="---"
          :as-input="false"
          size="small"
          disabled
        />
      </td>
    </template>
    <template v-slot:ciGroupId="{ item }">
      <td>
        <AssetGroupPicker
          :model-value="item.ciGroupId"
          :module-name="constants.CMDB"
          placeholder="---"
          :as-input="false"
          size="small"
          disabled
        />
      </td>
    </template>
    <template v-slot:assetCondition="{ item }">
      <td>
        <AssetConditionPicker
          :model-value="item.assetCondition || undefined"
          disabled
          keep-unassigned
          placeholder="---"
          dropdown-size="small"
        />
      </td>
    </template>
    <template v-slot:assignmentTime="{ item }">
      <td>
        <span v-if="item.assignmentTime">
          {{ datetime(item.assignmentTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:acquitionTime="{ item }">
      <td>
        <span v-if="item.acquitionTime">
          {{ datetime(item.acquitionTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:updatedTime="{ item }">
      <td>
        <span v-if="item.updatedAt || item.updatedTime">
          {{ datetime(item.updatedAt || item.updatedTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:updatedById="{ item }">
      <td>
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </td>
    </template>
    <template v-slot:createdById="{ item }">
      <td>
        <FlotoUserDrawer :user-id="item.createdBy" />
      </td>
    </template>
    <template v-slot:lastAgentSyncTime="{ item }">
      <td>
        <span v-if="item.lastAgentSyncTime !== 0">
          {{ datetime(item.lastAgentSyncTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:lastQRAndBarcodeScanDate="{ item }">
      <td>
        <span v-if="item.lastQRAndBarcodeScanDate">
          {{ datetime(item.lastQRAndBarcodeScanDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:lastQRAndBarcodeScanBy="{ item }">
      <td>
        <FlotoRequesterPicker
          :model-value="item.lastQRAndBarcodeScanBy || undefined"
          disabled
          as-tag
          placeholder="---"
          dropdown-size="small"
        />
      </td>
    </template>
    <template v-slot:availableQuantity="{ item }">
      <td>
        {{ item.availableQuantity }}
      </td>
    </template>
    <template v-slot:approvalStatus="{ item }">
      <td>
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:ciApprovalStatus="{ item }">
      <td>
        <span v-if="item.ciApprovalStatus">{{ tc(item.ciApprovalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:checkerApprovalStatus="{ item }">
      <td>
        <span v-if="item.checkerApprovalStatus">{{ tc(item.checkerApprovalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <!-- Hardware Property Group columns -->
    <template v-slot:[`HardwarePropertyGroup.auditDate`]="{ item }">
      <td>
        <span v-if="(item.HardwarePropertyGroup || {}).auditDate">
          {{ datetime((item.HardwarePropertyGroup || {}).auditDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`HardwarePropertyGroup.warrentyExpirationDate`]="{ item }">
      <td>
        <span v-if="(item.HardwarePropertyGroup || {}).warrentyExpirationDate">
          {{ datetime((item.HardwarePropertyGroup || {}).warrentyExpirationDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`HardwarePropertyGroup.warrantyStartDate`]="{ item }">
      <td>
        <span v-if="(item.HardwarePropertyGroup || {}).warrantyStartDate">
          {{ datetime((item.HardwarePropertyGroup || {}).warrantyStartDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`HardwarePropertyGroup.warrantySyncLastDate`]="{ item }">
      <td>
        <span v-if="(item.HardwarePropertyGroup || {}).warrantySyncLastDate">
          {{ datetime((item.HardwarePropertyGroup || {}).warrantySyncLastDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`HardwarePropertyGroup.serialNumber`]="{ item }">
      <td>
        {{ (item.HardwarePropertyGroup || {}).serialNumber || '---' }}
      </td>
    </template>
    <template v-slot:[`HardwarePropertyGroup.manufacturerId`]="{ item }">
      <td>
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
    <!-- Computer Property Group columns -->
    <template v-slot:[`ComputerPropertyGroup.osVersion`]="{ item }">
      <td>
        {{ (item.ComputerPropertyGroup || {}).osVersion || '---' }}
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.osArchitecture`]="{ item }">
      <td>
        <span v-if="(item.ComputerPropertyGroup || {}).osArchitecture">
          {{ tc((item.ComputerPropertyGroup || {}).osArchitecture) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.osManufacturer`]="{ item }">
      <td>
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
    <template v-slot:[`ComputerPropertyGroup.memorySize`]="{ item }">
      <td>
        <span v-if="(item.ComputerPropertyGroup || {}).memorySize">
          {{ formatBytes((item.ComputerPropertyGroup || {}).memorySize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.diskSize`]="{ item }">
      <td>
        <span v-if="(item.ComputerPropertyGroup || {}).diskSize">
          {{ formatBytes((item.ComputerPropertyGroup || {}).diskSize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.cpuSpeed`]="{ item }">
      <td>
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
    <template v-slot:[`ComputerPropertyGroup.cpuCoreCount`]="{ item }">
      <td>
        {{ (item.ComputerPropertyGroup || {}).cpuCoreCount || '---' }}
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.lastRebootTime`]="{ item }">
      <td>
        <span v-if="(item.ComputerPropertyGroup || {}).lastRebootTime">
          {{ datetime((item.ComputerPropertyGroup || {}).lastRebootTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`ComputerPropertyGroup.lastLoggedInUser`]="{ item }">
      <td>
        {{ (item.ComputerPropertyGroup || {}).lastLoggedInUser || '---' }}
      </td>
    </template>
    <!-- Motherboard Component columns -->
    <template v-slot:[`MotherboardComponent.manufacturerId`]="{ item }">
      <td>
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
    <template v-slot:[`MotherboardComponent.serialNumber`]="{ item }">
      <td>
        {{ (item.MotherboardComponent || {}).serialNumber || '---' }}
      </td>
    </template>
    <template v-slot:[`MotherboardComponent.version`]="{ item }">
      <td>
        {{ (item.MotherboardComponent || {}).version || '---' }}
      </td>
    </template>
    <!-- RAM Property Group -->
    <template v-slot:[`RamPropertyGroup.totalSize`]="{ item }">
      <td>
        <span v-if="(item.RamPropertyGroup || {}).totalSize">
          {{ formatBytes((item.RamPropertyGroup || {}).totalSize, 'gb', false, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <!-- Computer System Component columns -->
    <template v-slot:[`ComputerSystemComponent.manufacturerId`]="{ item }">
      <td>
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
    <template v-slot:[`ComputerSystemComponent.modelName`]="{ item }">
      <td>
        {{ (item.ComputerSystemComponent || {}).modelName || '---' }}
      </td>
    </template>
    <template v-slot:[`ComputerSystemComponent.systemFamily`]="{ item }">
      <td>
        {{ (item.ComputerSystemComponent || {}).systemFamily || '---' }}
      </td>
    </template>
    <!-- Non-IT Property Group columns -->
    <template v-slot:[`NonITPropertyGroup.auditDate`]="{ item }">
      <td>
        <span v-if="(item.NonITPropertyGroup || {}).auditDate">
          {{ datetime((item.NonITPropertyGroup || {}).auditDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`NonITPropertyGroup.warrentyExpirationDate`]="{ item }">
      <td>
        <span v-if="(item.NonITPropertyGroup || {}).warrentyExpirationDate">
          {{ datetime((item.NonITPropertyGroup || {}).warrentyExpirationDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`NonITPropertyGroup.warrantyStartDate`]="{ item }">
      <td>
        <span v-if="(item.NonITPropertyGroup || {}).warrantyStartDate">
          {{ datetime((item.NonITPropertyGroup || {}).warrantyStartDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`NonITPropertyGroup.serialNumber`]="{ item }">
      <td>
        {{ (item.NonITPropertyGroup || {}).serialNumber || '---' }}
      </td>
    </template>
    <!-- EOSL Property Group columns -->
    <template v-slot:[`EoslPropertyGroup.eoslStatus`]="{ item }">
      <td>
        <span v-if="item.EoslPropertyGroup?.eoslStatus">
          {{ tc(item.EoslPropertyGroup.eoslStatus) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`EoslPropertyGroup.releaseDate`]="{ item }">
      <td>
        <span v-if="(item.EoslPropertyGroup || {}).releaseDate">
          {{ datetime((item.EoslPropertyGroup || {}).releaseDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`EoslPropertyGroup.endOfActiveSupportDate`]="{ item }">
      <td>
        <span v-if="(item.EoslPropertyGroup || {}).endOfActiveSupportDate">
          {{ datetime((item.EoslPropertyGroup || {}).endOfActiveSupportDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`EoslPropertyGroup.endOfLifeDate`]="{ item }">
      <td>
        <span v-if="(item.EoslPropertyGroup || {}).endOfLifeDate">
          {{ datetime((item.EoslPropertyGroup || {}).endOfLifeDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:[`EoslPropertyGroup.endOfExtendedSupportDate`]="{ item }">
      <td>
        <span v-if="(item.EoslPropertyGroup || {}).endOfExtendedSupportDate">
          {{ datetime((item.EoslPropertyGroup || {}).endOfExtendedSupportDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-for="col in customFieldColumns" :key="col.key" v-slot:[col.key]="{ item }">
      <td>
        <ListTableCustomFieldValue :module-name="moduleName" :column="col" :item="item" />
      </td>
    </template>
    <template v-slot:actions="{ item, remove }">
      <td
        :class="{
          'sticky-action': actionSticked.includes(item.id),
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <div class="flex justify-left items-center"></div>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :disabled="disabled"
            :message="
              t('confirm_delete_item', {
                item: `${tc('asset')}`,
              })
            "
            @confirm="remove"
          />
        </slot>
      </td>
    </template>
    <template v-if="switchingView" #list-items>
      <FlotoCardSkeleton v-if="viewMode === 'card'" />
      <FlotoTableSkeleton v-else />
    </template>
    <template
      v-else-if="isCardView"
      #list-items="{ items, remove, selectedItemIds, toggleSelectItem }"
    >
      <EntityCardGrid :items="items" #default="{ item }">
        <!-- Selection reaches the cards too, so bulk actions work in either view. -->
        <AssetCardItem
          :item="item"
          :columns="cardColumns"
          :module-name="moduleName"
          :link="linkable ? resolveCardLink(item) : ''"
          :selectable="selectable"
          :is-selected="selectedItemIds.indexOf(item.id) >= 0"
          @toggle-select="() => toggleSelectItem(item)"
        >
          <template v-if="hasActions" v-slot:actions>
            <slot
              name="action"
              :item="item"
              :stick-action="() => stickActionFor(item)"
              :unstick-action="() => unStickActionFor(item)"
            >
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :disabled="disabled"
                :message="t('confirm_delete_item', { item: `${tc('asset')}` })"
                @confirm="() => remove(item)"
              />
            </slot>
          </template>
        </AssetCardItem>
      </EntityCardGrid>
    </template>
    <!-- Forwarded only when supplied, so pickers keep the container's default. -->
    <template v-if="slots['no-data']" #no-data>
      <slot name="no-data" />
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData || {}"></slot>
    </template>
  </component>
</template>

<script setup>
import { ref, computed, onMounted, useSlots, watch } from 'vue'
import { useDeferredViewMode } from '@/composables/useDeferredViewMode'
import cloneDeep from 'lodash/cloneDeep'
import uniq from 'lodash/uniq'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import AssetGroupPicker from '@/components/data-picker/asset-group-picker.vue'
import AssetConditionPicker from '@/components/data-picker/asset-condition-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import HertzPicker from '@/components/data-picker/hertz-picker.vue'
import PaginatedCrud from '@/components/paginated-crud.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import AssetCardItem from './asset-card-item.vue'
import EntityCardGrid from '@components/entity-card-grid.vue'
import BulkActions from './bulk-action/bulk-actions.vue'
import BarcodeQrcodeRenderer from '@/modules/asset/components/barcode-qrcode-renderer.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@data/search'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { flattenAssetItems } from '@/data/asset-flatten'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import formatBytes from '@/filters/bytes'
import { useItemSelectionList } from '@/composables/useItemSelectionList'
import { getAvailableColumnsForTable } from '@/modules/asset/helpers/table-columns'
import { flattenFields } from '@data/form'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '@/modules/asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { findValueObject } from '@data/recursive'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useAssetTypeComputed, useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useStatusMethods } from '@/state/status/helpers'

defineOptions({
  name: 'AssetList',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, default: undefined },
  serviceCatalogId: { type: Number, default: undefined },
  fetchFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  showBarcodeAndQrcode: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  excludeArchivedSpamQual: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hideSearchSelector: { type: Boolean, default: false },
  hideSearchBar: { type: Boolean, default: false },
  showIgnoreVersion: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  hiddenColumns: { type: Array, default: () => [] },
  /**
   * Column keys the CARD view drops while the table keeps them — the reference's
   * cards carry fewer facts than the table does. Use `hiddenColumns` to drop a
   * column from both views.
   */
  cardHiddenColumns: { type: Array, default: () => [] },
  /**
   * Drops the search/view-toggle row's TOP margin. Set it where this list is the
   * first thing in an already-padded container (the asset detail tabs), so the
   * two spacings don't stack. Leave it off wherever the row follows the heading
   * and saved-search block, which it needs separating from.
   */
  compactToolbar: { type: Boolean, default: false },
  excludeItemsById: { type: Array, default: () => [] },
  ids: { type: Array, default: undefined },
  hoverableActions: { type: Boolean, default: false },
  linkable: { type: Boolean, default: true },
  defaultSelectedItemIds: { type: Array, default: () => [] },
  maxAllowedSelection: { type: Number, default: 0 },
  clientSidePagination: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  searchBarProps: { type: Object, default: () => ({}) },
  sortable: { type: Boolean, default: false },
  notifyOnDefaultChange: { type: Boolean, default: false },
  skipInit: { type: Boolean, default: false },
  useDynamicColumns: { type: Boolean, default: true },
  // Opt in to the card/list switch; `viewModeStorageKey` remembers the choice per list.
  cardView: { type: Boolean, default: false },
  viewModeStorageKey: { type: String, default: '' },
  /**
   * Controlled mode: the caller renders its own ViewModeToggle (the reference
   * puts it in the tab's title row, not beside the search) and passes the
   * choice down; the built-in toggle then stays hidden.
   */
  viewMode: { type: String, default: undefined },
})

// Emits
defineEmits(['selection-change', 'refresh'])

// Composables
const { t, tc } = useI18n()
const { tenantPrefrences, defaultListingColumns } = usePreferenceComputed()
const { fetchPreferences } = usePreferenceMethods()
const { allowRequesterToViewBarcodeAndQRCode } = useSupportPortalConfigComputed()
const slots = useSlots()
const { getModuleRoute } = useModulesStore()
const { initModule } = useItemSelectionList()
const { assetForm } = useFormComputed()
const { fetchAssetForm } = useFormMethods()
const { assetTypeOptions } = useAssetTypeComputed()
const { initAssetTypes } = useAssetTypeMethods()
const { fetchAssetStatus, fetchCmdbStatus } = useStatusMethods()
// Refs
const list = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const tableColumns = ref([])
const localViewMode = ref('list')
const viewMode = computed({
  get: () => props.viewMode ?? localViewMode.value,
  set: (mode) => {
    localViewMode.value = mode
  },
})
const showViewToggle = computed(() => props.cardView && props.viewMode === undefined)
const { renderedMode, switchingView } = useDeferredViewMode(viewMode)

const isCardView = computed(() => props.cardView && renderedMode.value === 'card')

const cardColumns = computed(() =>
  props.cardHiddenColumns.length
    ? (tableColumns.value || []).filter((c) => !props.cardHiddenColumns.includes(c.key))
    : tableColumns.value
)

const isEnableSearchSelector = computed(
  () => !slots['search-selector'] && !props.hideSearchSelector
)
const parentModuleName = computed(() => {
  return [
    constants.ASSET_HARDWARE,
    constants.ASSET_SOFTWARE,
    constants.ASSET_NON_IT,
    constants.ASSET_CONSUMABLE,
  ].includes(props.moduleName)
    ? constants.ASSET
    : props.moduleName
})
const selectionComponent = computed(() =>
  props.clientSidePagination ? PaginatedCrud : 'FlotoCrudContainer'
)
const customFieldColumns = computed(() =>
  (tableColumns.value || []).filter((c) => /^\d+$/.test(c.key))
)

// Methods
const applyCriteria = (criteria, refreshList) => {
  searchCriteria.value = criteria
  refreshList()
}

const updateTicketFn = async (item) => {
  await props.updateFn(item)
  refresh()
}

const getPreferenceColumns = () => {
  // Get the column keys the user has selected for this module's list page
  const selectedColumnKeys = defaultListingColumns.value(props.moduleName)
  if (!selectedColumnKeys || selectedColumnKeys.length === 0) {
    return []
  }

  // Build all available columns (default + custom fields) — same as main list page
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

  // Only return columns that the user has selected in preferences (maintain preference order)
  return selectedColumnKeys.map((key) => allAvailable.find((c) => c.key === key)).filter(Boolean)
}

const generateTableColumns = () => {
  const staticColumns = [
    {
      name: `${t('name')}`,
      key: 'displayName',
      width: '220px',
      minWidth: '220px',
      widthClass: 'xl:w-6/12 lg:w-5/12 md:w-4/12',
      sortable: props.sortable,
    },
    ...(props.moduleName === constants.CMDB
      ? [
          {
            name: `${tc('ci_type')}`,
            key: 'ciTypeId',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : [
          {
            name: `${tc('asset_type')}`,
            key: 'assetTypeId',
            width: '160px',
            minWidth: '160px',
          },
        ]),
    ...(props.hiddenColumns.indexOf('statusId') < 0
      ? [
          {
            name: `${t('status')}`,
            key: 'statusId',
            width: '160px',
            minWidth: '160px',
            sortable: props.sortable,
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('impactId') < 0 &&
    [constants.ASSET_NON_IT, constants.ASSET_CONSUMABLE].includes(props.moduleName)
      ? [
          {
            name: `${t('impact')}`,
            key: 'impactId',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('version') < 0 && props.moduleName === constants.ASSET_SOFTWARE
      ? [
          {
            name: `${tc('version')}`,
            key: 'version',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('swTypeId') < 0 && props.moduleName === constants.ASSET_SOFTWARE
      ? [
          {
            name: `${t('software_type')}`,
            key: 'swTypeId',
            width: '160px',
            minWidth: '160px',
            sortable: props.sortable,
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('hostName') < 0 &&
    [constants.ASSET_HARDWARE, constants.ASSET, constants.CMDB].includes(props.moduleName)
      ? [
          {
            name: t('host_name'),
            key: 'hostName',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('ipAddress') < 0 &&
    [constants.ASSET_HARDWARE, constants.ASSET, constants.CMDB].includes(props.moduleName)
      ? [
          {
            name: t('ip_address'),
            key: 'ipAddress',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('assignedUserIds') < 0 &&
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
      constants.ASSET,
    ].includes(props.moduleName)
      ? [
          {
            name: `${t('used_by')}`,
            key: 'assignedUserIds',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('managedByGroupId') < 0 &&
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].includes(props.moduleName)
      ? [
          {
            name: `${t('managed_by_group')}`,
            key: 'managedByGroupId',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('managedById') < 0 &&
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].includes(props.moduleName)
      ? [
          {
            name: `${t('managed_by')}`,
            key: 'managedById',
            width: '160px',
            minWidth: '160px',
          },
        ]
      : []),
    ...(props.showIgnoreVersion
      ? [
          {
            name: `${tc('ignore_version')}`,
            key: 'ignoreVersion',
            width: '120px',
            minWidth: '120px',
          },
        ]
      : []),
    ...(props.showBarcodeAndQrcode &&
    allowRequesterToViewBarcodeAndQRCode.value &&
    props.moduleName !== constants.CMDB
      ? [
          {
            name: tc('barcode_and_qr_code'),
            key: 'barcodeAndQrcode',
            width: '80px',
            minWidth: '80px',
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('createdTime') < 0
      ? [
          {
            name: `${t('created_date')}`,
            key: 'createdTime',
            width: '160px',
            minWidth: '160px',
            sortable: props.sortable,
          },
        ]
      : []),
  ]

  const preferenceColumns = props.useDynamicColumns ? getPreferenceColumns() : []
  const excludeKeys = new Set(['name', 'ciName', 'ciDisplayName', 'ciStatusId'])
  const staticKeys = new Set(staticColumns.map((c) => c.key))
  // hiddenColumns has to reach the preference columns too: a host that hides a
  // static column would otherwise see the user's saved preference put it back.
  const additionalColumns = preferenceColumns
    .filter(
      (c) =>
        !staticKeys.has(c.key) && !excludeKeys.has(c.key) && !props.hiddenColumns.includes(c.key)
    )
    .map((c) => ({
      ...c,
      minWidth: c.minWidth || '100px',
    }))

  const allColumns = [...staticColumns, ...additionalColumns]

  // Actions column always goes last
  if (props.hasActions) {
    allColumns.push({
      name: tc('action', 2),
      key: 'actions',
      width: '80px',
      minWidth: '80px',
    })
  }

  return allColumns
}

const getAssetLink = (item) => {
  if (String(item.id).includes(':')) {
    return getModuleRoute('asset', 'view', {
      params: {
        id: String(item.id).split(':')[0],
        assetType: String(item.id).split(':')[1],
      },
    })
  }
  return getModuleRoute('asset', 'view', {
    params: { id: item.id, assetType: props.moduleName },
  })
}

const getCmdbLink = (item) => {
  if (String(item.id).includes(':')) {
    return getModuleRoute('cmdb', 'view', {
      params: {
        id: String(item.id).split(':')[0],
        ciType: constants.CMDB,
      },
    })
  }
  return getModuleRoute('cmdb', 'view', {
    params: { id: item.id, ciType: constants.CMDB },
  })
}

// EntityCardItem resolves a route-location object itself; the table gets its
// href from ResourceListTitle instead.
const resolveCardLink = (item) => {
  try {
    return props.moduleName === constants.CMDB ? getCmdbLink(item) : getAssetLink(item)
  } catch (e) {
    return ''
  }
}

const fetchTicketFn = (limit, offset, sortedColumn) => {
  const criterias = cloneDeep(searchCriteria.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  if (props.ids) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'in' },
      paramName: 'id',
      value: props.ids,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  const promise = props.fetchFn
    ? props.fetchFn(props.moduleName, criterias, limit, offset, sortedColumn)
    : searchAssetsApi(props.moduleName, criterias, limit, offset)
  return Promise.resolve(promise).then((result) => {
    // Some fetchFn implementations (e.g. client-side-pagination callers) resolve
    // to a plain items array instead of { items, total } - handle both shapes.
    const rawItems = Array.isArray(result) ? result : result?.items
    if (!Array.isArray(rawItems)) return result
    const stampedItems = flattenAssetItems(rawItems).map((item) => ({
      ...item,
      // Consumable rows: one per allocation, same asset id repeated - key rows uniquely.
      rowKey: item.allocationId ? `${item.id}-${item.allocationId}` : undefined,
    }))
    return Array.isArray(result) ? stampedItems : { ...result, items: stampedItems }
  })
}

const refresh = () => {
  if (list.value && typeof list.value.refresh === 'function') {
    list.value.refresh()
  }
}

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

// Expose methods to parent components
defineExpose({
  refresh,
})

onMounted(() => {
  tableColumns.value = generateTableColumns()
  if (!props.skipInit) {
    initModule(props.moduleName)
  }
  // Ensure asset preferences, form, and types are loaded so dynamic columns
  // render correctly even when this drawer is opened from non-asset modules
  // (e.g. ticket module) where these aren't fetched at module init.
  fetchPreferences({ force: true })
  fetchAssetForm(props.serviceCatalogId ? { serviceCatalogId: props.serviceCatalogId } : undefined)
  initAssetTypes()
  // Status picker maps its id to a label from the status store; ensure it's loaded
  // even when this list opens from non-asset modules (e.g. purchase relation tab).
  if (props.moduleName === constants.CMDB) {
    fetchCmdbStatus()
  } else {
    fetchAssetStatus()
  }
})

// Re-generate columns when form data, asset types, or user preferences load (they arrive async)
watch([assetForm, assetTypeOptions, defaultListingColumns], () => {
  tableColumns.value = generateTableColumns()
})

watch(
  () => currentSelectedSearch.value,
  (newSearch, oldSearch) => {
    if (!isEnableSearchSelector.value) return
    // Skip if search is undefined/null or if it's the same search
    if (!newSearch || (oldSearch && newSearch.id === oldSearch.id)) return
    const quals = newSearch.qualifications || []
    searchCriteria.value = transformSearchCriteriasForServer(props.moduleName, quals)
    refresh()
  }
)
</script>
