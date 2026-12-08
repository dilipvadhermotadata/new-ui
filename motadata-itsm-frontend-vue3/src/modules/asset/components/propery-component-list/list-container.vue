<template>
  <div class="flex flex-col flex-1 overflow-x-hidden">
    <FlotoCrudContainer
      ref="listRef"
      :scrollable="false"
      :class="{ 'card-view': isCardView }"
      :fetch-fn="fetchData"
      :delete-fn="deleteData"
      :create-fn="createData"
      :update-fn="updateData"
      :show-no-data="true"
      :as-table="isCardView ? false : asTable"
      :skeleton="isCardView ? 'card' : 'table'"
      :columns="tableColumns"
      @items-received="reportItems"
    >
      <!-- The add control lives here while the list is empty; the toolbar /
           section-header "+" only shows once there is something to add to. -->
      <template #no-data>
        <!-- Overridable: the Software overview keeps its details card up even
             when the property record is missing. -->
        <slot name="no-data" :create="showCreateForm">
          <div class="lc-empty flex flex-1 flex-col p-5 bg-[var(--detail-surface)] rounded-[10px]">
            <DetailEmptyState
              :icon="componentIcon(type)"
              :title="t('no_type_yet', { type: __t(type) })"
              :subtitle="t('no_type_yet_subtitle', { type: __t(type) })"
            >
              <template v-if="enableCreateButton([]) && canEdit" #actions>
                <MButton class="w-auto! min-w-max" variant="outline" @click="showCreateForm">
                  <MIcon name="lucide-plus" size="sm" />
                  <span>{{ t('add_type', { type: __t(type) }) }}</span>
                </MButton>
              </template>
            </DetailEmptyState>
          </div>
        </slot>
      </template>
      <template v-slot:add-controls="{ create, refreshList, items }">
        <!-- `headerless`: the Hardware tab draws this row itself in each
             section card's header and reaches create via showCreateForm(). -->
        <div
          v-if="
            !headerless &&
            ((enableCreateButton(items) && items.length) || searchable || hasToolbarActions(items))
          "
          class="flex gap-3 items-center mb-4"
        >
          <MInput
            v-if="searchable"
            v-model="searchTerm"
            class="lc-search search-box flex-1 max-w-[360px]"
            :placeholder="`${t('search')}...`"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="lucide-search" size="md" class="lc-search-icon" />
            </template>
          </MInput>
          <div
            v-if="
              (enableCreateButton(items) && canEdit && items.length) ||
              supportsCardView ||
              hasToolbarActions(items)
            "
            class="flex gap-3 items-center ml-auto"
          >
            <slot name="toolbar-actions" :items="items" />
            <ViewModeToggle
              v-if="supportsCardView"
              v-model="viewMode"
              :storage-key="SOFTWARE_VIEW_MODE_KEY"
              class="lc-view-toggle inline-flex overflow-hidden border border-line rounded"
            />
            <MTooltip v-if="enableCreateButton(items) && canEdit && items.length">
              <template v-slot:trigger>
                <MButton
                  variant="default"
                  shape="circle"
                  :shadow="false"
                  class="!border-transparent !bg-[var(--primary)]"
                  :aria-label="t('add_type', { type: __t(type) })"
                  @click="handleCreate(create)"
                >
                  <MIcon name="lucide-plus" size="md" class="text-inverse" />
                </MButton>
              </template>
              {{ t('add_type', { type: __t(type) }) }}
            </MTooltip>
          </div>
        </div>
        <MRow v-if="type === 'ram_component'" :gutter="16" class="my-5 pr-2 items-center">
          <MCol :size="3" style="padding-right: 1px">
            <BoxNode
              :title="`${__tc('total_slot', 2)}`"
              :shadow="false"
              :count="ramSlotData.totalSlots"
            />
          </MCol>
          <MCol style="padding-right: 1px" :size="3">
            <BoxNode
              :title="`${__tc('free_slot', 2)}`"
              :shadow="false"
              :count="ramSlotData.totalFree"
            />
          </MCol>
          <MCol style="padding-right: 1px" :size="3">
            <BoxNode
              :title="`${__tc('occupied_slot', 2)}`"
              :shadow="false"
              :count="ramSlotData.totalOccupied"
            />
          </MCol>
          <MCol style="padding-right: 1px" :size="3">
            <BoxNode :title="`${__tc('total_ram_size_gb')}`" :shadow="false">
              <template v-slot:box-count>
                <span v-if="ramSlotData.totalSize !== 0">
                  <b>{{ convertBytes(ramSlotData.totalSize, 'gb', false, false) }}</b>
                </span>
                <span v-else>
                  <b>{{ ramSlotData.totalSize }}</b>
                </span>
              </template>
            </BoxNode>
          </MCol>
          <MDivider class="mb-0" />
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{
          item.id
            ? formTitle || t('edit_type', { type: __t(type) })
            : t('add_type', { type: __t(type) })
        }}
      </template>
      <template v-slot:form-items="{ item: data }">
        <PropertyComponentForm
          :field-details="data.id ? editFieldDetails : fieldDetails"
          :type="type"
          :form-data="data"
          :custom-fields="data.id && !formCustomFields ? [] : availableCustomFieldForAssetType"
          :module-name="moduleName"
        />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:softwareName="{ item }">
        <td class="text-ellipsis">
          <component
            :is="canCreate ? 'a' : 'span'"
            :href="getAssetHref(item.softwareAssetId)"
            target="_blank"
          >
            {{ item.softwareName }}
          </component>
        </td>
      </template>
      <template v-slot:appName="{ item }">
        <td class="text-ellipsis">
          <a :href="getAssetHref(item.softwareAssetId)" target="_blank">
            {{ item.appName }}
          </a>
        </td>
      </template>
      <template v-slot:name="{ item }">
        <td class="text-ellipsis">
          <a v-if="item.nutanixModel" :href="getNutanixHref(item)" target="_blank">
            {{ item.name }}
          </a>
          <a v-else :href="getResourceHref(item)" target="_blank">
            {{ moduleName === constants.CMDB ? item.ciName : item.name }}
          </a>
        </td>
      </template>
      <template v-slot:manufacturerId="{ item }">
        <td class="text-ellipsis">
          <ManufacturerPicker
            v-if="item.manufacturerId"
            :key="item.manufacturerId"
            v-model="item.manufacturerId"
            as-input
            disabled
            text-only
          />
          <span v-else></span>
        </td>
      </template>
      <template v-slot:accountType="{ item }">
        <td class="text-ellipsis">
          {{
            item.accountType
              ? (userAccountTypeOptionsList.find((i) => i.key === item.accountType) || {}).text
              : ''
          }}
        </td>
      </template>
      <template v-slot:licenseType="{ item }">
        <td class="text-ellipsis">
          {{
            item.licenseType
              ? (activationStatusOptionsList.find((i) => i.key === item.licenseType) || {}).text
              : ''
          }}
        </td>
      </template>
      <template v-slot:osCompatibility="{ item }">
        <td class="text-ellipsis">
          {{
            item.osCompatibility
              ? (osArchitectureOptionsList.find((i) => i.key === item.osCompatibility) || {}).text
              : ''
          }}
        </td>
      </template>
      <template v-slot:disabled="{ item }">
        <td class="text-ellipsis">
          {{ tc(`asset_enum.${String(item.disabled)}`) }}
        </td>
      </template>
      <template v-slot:installDate="{ item }">
        <td class="text-ellipsis" :title="datetime(item.installDate)">
          {{ datetime(item.installDate, undefined, false) }}
        </td>
      </template>
      <template v-slot:lastLoginDate="{ item }">
        <td class="text-ellipsis" :title="datetime(item.lastLoginDate)">
          {{ datetime(item.lastLoginDate) }}
        </td>
      </template>
      <template v-slot:installedsize="{ item }">
        <td class="text-ellipsis">
          <template v-if="item.installedsize">
            {{
              convertValueForDescription('bytes', item.installedsize, {
                unit: 'mb',
              })
            }}
          </template>
          <template v-else> </template>
        </td>
      </template>
      <template
        v-for="column in customFieldColumns"
        :key="column.key"
        v-slot:[column.key]="{ item }"
      >
        <td :key="column.key" class="text-ellipsis">
          <CustomAsSystemPicker
            v-if="(column || {}).fieldResolutionType === 'system_field'"
            disabled
            text-only
            :as-input="false"
            :model-value="(item.fieldValueDetails || {})[column.key]"
            :module-name="moduleName"
            placeholder="---"
            :field-reference-type="(column || {}).fieldReferenceType"
          />
          <span v-else>
            {{ getCustomFieldValue(column, item) }}
          </span>
        </td>
      </template>
      <template v-slot:actions="{ edit, remove, item }">
        <td>
          <div class="flex items-center">
            <MTooltip v-if="enableEditButton">
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button"
                  :shadow="false"
                  @click="edit(item)"
                >
                  <MIcon name="lucide-square-pen" class="cursor-pointer text-light" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="canDelete"
              only-icon
              size="lg"
              :message="t('confirm_remove_item', { item: __tc(type) })"
              class="ml-1"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
      <template v-if="switchingView" #list-items>
        <FlotoCardSkeleton v-if="viewMode === 'card'" />
        <FlotoTableSkeleton v-else />
      </template>
      <template v-else-if="isCardView" #list-items="{ items, edit, remove }">
        <EntityCardGrid :items="items" #default="{ item }">
          <SoftwareCardItem
            :item="item"
            :field-details="fieldDetails"
            :link="canCreate ? getAssetRoute(item.softwareAssetId) : ''"
            :can-edit="enableEditButton"
            :can-delete="canDelete"
            @edit="edit"
            @remove="remove"
          />
        </EntityCardGrid>
      </template>
      <template v-else v-slot:item="{ item, edit, update, remove }">
        <!-- Overridable: the Overview lays one record out as several cards
             while still editing through this list's form. -->
        <slot
          name="item"
          v-bind="{
            item,
            edit,
            update,
            remove,
            fieldDetails,
            customFields: availableCustomFieldForAssetType,
            canEdit: enableEditButton,
            canDelete,
          }"
        >
          <PropertyComponentItem
            :type="type"
            :field-details="fieldDetails"
            :item="item"
            :can-edit="enableEditButton"
            :can-delete="canDelete"
            :custom-fields="availableCustomFieldForAssetType"
            :module-name="moduleName"
            @edit="edit"
            @remove="remove"
            @update="update"
          />
        </slot>
      </template>

      <template v-slot:memorySize="{ item }">
        <td class="text-ellipsis">
          {{
            convertValueForDescription(
              'bytes',
              (item.NutanixVmPropertyGroup || []).memorySize ||
                (item.NutanixHostPropertyGroup || []).memorySize,
              {
                unit: 'gb',
              }
            )
          }}
        </td>
      </template>
      <template v-slot:UUID="{ item }">
        <td class="text-ellipsis">
          {{
            (item.NutanixVmPropertyGroup || []).UUID ||
            (item.NutanixClusterPropertyGroup || []).UUID ||
            '---'
          }}
        </td>
      </template>
      <template v-slot:powerState="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixVmPropertyGroup || []).powerState || '---' }}
        </td>
      </template>
      <template v-slot:hyperVType="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixVmPropertyGroup || []).hyperVType || '---' }}
        </td>
      </template>
      <template v-slot:hostUUID="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixVmPropertyGroup || []).hostUUID || '---' }}
        </td>
      </template>

      <template v-slot:poolId="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixStoragePoolPropertyGroup || []).poolId || '---' }}
        </td>
      </template>
      <template v-slot:uuid="{ item }">
        <td class="text-ellipsis">
          {{
            (item.NutanixStoragePoolPropertyGroup || []).uuid ||
            (item.NutanixStorageContainerPropertyGroup || []).uuid ||
            '---'
          }}
        </td>
      </template>
      <template v-slot:size="{ item }">
        <td class="text-ellipsis">
          {{
            convertValueForDescription(
              'bytes',
              (item.NutanixStoragePoolPropertyGroup || []).size ||
                (item.NutanixStorageContainerPropertyGroup || []).size,
              {
                unit: 'gb',
              }
            )
          }}
        </td>
      </template>

      <template v-slot:containerId="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixStorageContainerPropertyGroup || []).containerId || '---' }}
        </td>
      </template>

      <template v-slot:state="{ item }">
        <td class="text-ellipsis">
          {{
            (item.NutanixHostPropertyGroup || []).state ||
            (item.NutanixClusterPropertyGroup || []).state ||
            '---'
          }}
        </td>
      </template>
      <template v-slot:numberOfVms="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixHostPropertyGroup || []).numberOfVms || '---' }}
        </td>
      </template>
      <template v-slot:hostType="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixHostPropertyGroup || []).hostType || '---' }}
        </td>
      </template>
      <template v-slot:cvmIP="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixHostPropertyGroup || []).cvmIP || '---' }}
        </td>
      </template>
      <template v-slot:cpuSpeed="{ item }">
        <td class="text-ellipsis">
          {{
            convertValueForDescription('hertz', (item.NutanixHostPropertyGroup || []).cpuSpeed, {
              unit: 'ghz',
            })
          }}
        </td>
      </template>

      <template v-slot:clusterName="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixClusterPropertyGroup || []).clusterName || '---' }}
        </td>
      </template>
      <template v-slot:nutanixClusterVersion="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixClusterPropertyGroup || []).version || '---' }}
        </td>
      </template>
      <template v-slot:internalSubnet="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixClusterPropertyGroup || []).internalSubnet || '---' }}
        </td>
      </template>
      <template v-slot:externalSubnet="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixClusterPropertyGroup || []).externalSubnet || '---' }}
        </td>
      </template>
      <template v-slot:architecture="{ item }">
        <td class="text-ellipsis">
          {{ (item.NutanixClusterPropertyGroup || []).architecture || '---' }}
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoDrawer :open="showSoftwareSelectionDrawer" width="50%" @hide="hideDrawer">
      <template v-slot:title>
        {{ t('add') }}
        {{
          type === 'mobile_application_component'
            ? tc('mobile_application_component')
            : tc('software', 2)
        }}
      </template>
      <AssetSelectionList
        selectable
        :module-name="constants.ASSET_SOFTWARE"
        searchable
        :fetch-fn="getSoftwareComponent"
        @selection-change="setSelectedSoftwares"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="selectedSoftwares.length === 0"
          outline
          :loading="softwareProcessing"
          @click="handleAddSoftwares"
        >
          {{ __t('add_software') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { findValuePathWithItems, flattenRecursive } from '@/data/recursive'
import bytes from '@/filters/bytes'
import datetime from '@/filters/datetime'
import BoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue'
import { customFieldAttributesTypePrefix } from '@/modules/asset/helpers/asset-custom-fields'
import CustomAsSystemPicker from '@/modules/form/components/fields/custom-as-system.vue'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { convertValueForDescription } from '@/utils/value'
import { computed, onMounted, ref, useSlots } from 'vue'
import { useDeferredViewMode } from '@/composables/useDeferredViewMode'
import { useRouter } from 'vue-router'
import { searchAssetPropertiesApi, searchSoftwareComponentApi } from '../../asset-api'
import {
  MOBILE_APPLICATION_COMPONENT,
  propertyComponentFieldMap,
  SOFTWARE_COMPONENT,
} from '../../helpers/asset'
import {
  activationStatusOptions,
  osArchitectureOptions,
  userAccountTypeOptions,
} from '../../helpers/option-map'
import PropertyComponentForm from './property-component-form.vue'
import PropertyComponentItem from './property-component-list-item.vue'
import SoftwareCardItem from './software-card-item.vue'
import EntityCardGrid from '@components/entity-card-grid.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { componentIcon } from './component-icons'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/list-container.vue
// Changes: Converted to Composition API, updated i18n usage, preserved all business logic
// Verified: All CRUD operations and data management preserved

defineOptions({
  name: 'ListContainer',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  searchable: { type: Boolean, default: false },
  type: { type: String, required: true },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  asTable: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: true },
  headerless: { type: Boolean, default: false },
  // Edit-form scope for a caller that draws one record as several cards: the
  // drawer title, which fields it shows, and whether custom fields come along.
  // The record is still saved whole; unlisted fields keep their values.
  formTitle: { type: String, default: '' },
  formFieldFilter: { type: Function, default: null },
  formCustomFields: { type: Boolean, default: true },
})

// Fires with every page the list receives; the Hardware tab's section headers
// hide their own "+" while it is empty.
const emit = defineEmits(['items-change'])

// FlotoCrudContainer reports items only on fetch; adds and deletes land in place,
// so the section's count and "+" would otherwise wait for a refetch.
let knownItems = []
function reportItems(items) {
  knownItems = items
  emit('items-change', items)
}

// Composables
const { t, tc, __t, __tc } = useI18n()
const slots = useSlots()
const router = useRouter()
const modulesStore = useModulesStore()
const { assetForm } = useFormComputed()
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()

const SOFTWARE_VIEW_MODE_KEY = 'asset-software-view-mode'

// Reactive data
const searchTerm = ref('')
const showSoftwareSelectionDrawer = ref(false)
const selectedSoftwares = ref([])
const softwareProcessing = ref(false)
const ramSlotData = ref({})
const listRef = ref(null)
const viewMode = ref(localStorage.getItem(SOFTWARE_VIEW_MODE_KEY) || 'card')
const { renderedMode, switchingView } = useDeferredViewMode(viewMode)

// Static data
const userAccountTypeOptionsList = userAccountTypeOptions()
const activationStatusOptionsList = activationStatusOptions()
const osArchitectureOptionsList = osArchitectureOptions()
// Computed, not a one-off: the module locale can merge after this mounts
// (_base-module.vue), and a frozen map kept raw `asset-module.*` label keys.
const propertyComponentFieldMapData = computed(() => propertyComponentFieldMap())

// Computed properties
const supportsCardView = computed(() => props.asTable && props.type === SOFTWARE_COMPONENT)

const isCardView = computed(() => supportsCardView.value && renderedMode.value === 'card')

const parentModuleName = computed(() => {
  if (props.moduleName === constants.CMDB) {
    return constants.CMDB
  }
  return constants.ASSET
})

const customFields = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  return (
    ((assetForm.value || {}).fields || []).filter(
      (f) =>
        f.attributes.model === parentModuleName.value &&
        (f.attributes[`${typePrefix}PropertyType`] === props.type ||
          f.attributes[`${typePrefix}ComponentType`] === props.type)
    ) || []
  )
})

const selectedAssetTypes = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  if (props.resource[`${typePrefix}TypeId`]) {
    const collection = parentModuleName.value === constants.CMDB ? ciTypes.value : assetTypes.value
    if (!collection || !Array.isArray(collection)) {
      return { list: [] }
    }
    const assetTypeId = props.resource[`${typePrefix}TypeId`]
    const path = findValuePathWithItems(collection, assetTypeId)
    if (!path || !Array.isArray(path)) {
      return { list: [] }
    }
    const rootItem = path[0]
    return {
      list: path,
      ...rootItem,
    }
  }
  return { list: [] }
})

const availableCustomFieldForAssetType = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  if (!props.resource[`${typePrefix}TypeId`]) {
    return []
  }
  const fullPath = selectedAssetTypes.value.list || []
  let assetTypeFields = []
  fullPath.forEach((p) => {
    const c = customFields.value.filter((f) => f.attributes[`${typePrefix}TypeId`] === String(p.id))
    assetTypeFields = assetTypeFields.concat(c)
  })
  return assetTypeFields || []
})

const fieldDetails = computed(() => {
  const details = propertyComponentFieldMapData.value[props.type]
  if (props.moduleName === constants.CMDB && details && details.fields) {
    return {
      ...details,
      fields: details.fields.filter(
        (field) => !['endOfActiveSupportDate', 'endOfLifeDate'].includes(field.paramName)
      ),
    }
  }
  return details
})

const editFieldDetails = computed(() => {
  if (!props.formFieldFilter || !fieldDetails.value) return fieldDetails.value
  return {
    ...fieldDetails.value,
    fields: (fieldDetails.value.fields || []).filter(props.formFieldFilter),
  }
})

const enableEditButton = computed(() => {
  if ('canEdit' in fieldDetails.value && fieldDetails.value.canEdit === false) {
    return false
  }
  return props.canEdit
})

const customFieldColumns = computed(() => {
  const cols = (availableCustomFieldForAssetType.value || [])
    .map((c) => ({
      name: c?.title ?? '',
      key: String(c?.id ?? ''),
      fieldType: c?.inputType,
      attributes: c?.attributes,
      ...(c?.inputType === 'dependent' ? { tree: c?.tree } : {}),
      fieldReferenceType: c?.fieldReferenceType,
      fieldResolutionType: c?.fieldResolutionType,
    }))
    .filter((c) => c.key && c.name)
  return cols
})

const tableColumns = computed(() => {
  const fields = (fieldDetails.value?.fields || [])
    .map((field) => ({
      name: field?.name,
      key: field?.columnKey ? field.columnKey : field?.paramName,
    }))
    .filter((f) => f.key && f.name)
  const actions = props.hasActions
    ? [{ name: tc('action', 2), key: 'actions', width: '120px' }]
    : []
  return [...fields, ...customFieldColumns.value, ...actions]
})

// Methods
const getAllcoatedSlotData = () => {
  return searchAssetPropertiesApi(props.moduleName, props.resourceId, 'ram_property_group').then(
    (data) => {
      ramSlotData.value = data.items[0]
    }
  )
}

// The slot itself is always truthy once a caller passes it, but its content is row-gated, so
// without the count check an empty tab would render a blank toolbar row.
const hasToolbarActions = (items) => Boolean(slots['toolbar-actions']) && (items || []).length > 0

const enableCreateButton = (items) => {
  if (props.canCreate && !fieldDetails.value.maxCreation && fieldDetails.value.canCreate) {
    return true
  } else if (
    props.canCreate &&
    fieldDetails.value.canCreate &&
    fieldDetails.value.maxCreation &&
    (!items.length || fieldDetails.value.maxCreation > items.length)
  ) {
    return true
  } else {
    return false
  }
}

const handleCreate = (createCallBack) => {
  if ([SOFTWARE_COMPONENT, MOBILE_APPLICATION_COMPONENT].indexOf(props.type) >= 0) {
    return (showSoftwareSelectionDrawer.value = true)
  }
  return createCallBack()
}

const handleAddSoftwares = () => {
  return createData(selectedSoftwares.value.map((i) => i.id))
    .then(() => refresh())
    .finally(() => {
      hideDrawer()
    })
}

const setSelectedSoftwares = (softwares) => {
  selectedSoftwares.value = softwares
}

const hideDrawer = () => {
  selectedSoftwares.value = []
  showSoftwareSelectionDrawer.value = false
}

const fetchData = (limit, offset) => {
  if (props.fetchFn) {
    return props.fetchFn({ name: searchTerm.value }, limit, offset)
  } else {
    throw new Error('fetch function is missing')
  }
}

const deleteData = ({ id }) => {
  if (props.deleteFn) {
    return props.deleteFn(id).then((response) => {
      reportItems(knownItems.filter((item) => item.id !== id))
      if (props.type === 'ram_component') {
        getAllcoatedSlotData()
      }
      return response
    })
  } else {
    if (props.canDelete) {
      throw new Error('delete function is missing')
    }
  }
}

const updateData = (data) => {
  if (props.updateFn) {
    return props.updateFn(data).then((response) => {
      if (props.type === 'ram_component') {
        getAllcoatedSlotData()
      }
      return response
    })
  } else {
    if (props.canEdit) {
      throw new Error('update function is missing')
    }
  }
}

const createData = (data) => {
  if (props.createFn) {
    return props.createFn(data).then((response) => {
      if (response) reportItems([...knownItems, response])
      if (props.type === 'ram_component') {
        getAllcoatedSlotData()
      }
      return response
    })
  } else {
    if (props.canCreate) {
      throw new Error('create function is missing')
    }
  }
}

const getCustomFieldValue = (column, item) => {
  if (column.fieldType === 'dependent') {
    return getDependentFieldValue(column, item)
  }
  const value = convertValueForDescription(
    column.fieldType,
    (item.fieldValueDetails || {})[column.key],
    { attributes: column.attributes }
  )
  if (value) {
    return value
  }
  return '---'
}

const getDependentFieldValue = (column, item) => {
  const flattenedTree = flattenRecursive(column.tree)
  return (
    (flattenedTree.find((o) => o.id === (item.fieldValueDetails || {})[column.key]) || {}).name ||
    '---'
  )
}

const refresh = () => {
  listRef.value?.refresh()
}

const getSoftwareComponent = (_, criterias, limit, offset) => {
  return searchSoftwareComponentApi(props.resourceId, criterias, limit, offset)
}

// Utility functions
const convertBytes = (value, unit, showUnit, precision) => {
  return bytes(value, unit, showUnit, precision)
}

// Lifecycle
onMounted(() => {
  if (props.type === 'ram_component') {
    getAllcoatedSlotData()
  }
})

// Routing helpers
function getAssetRoute(id) {
  return modulesStore.getModuleRoute('asset', 'view', {
    params: { id, assetType: constants.ASSET_SOFTWARE },
  })
}

function getAssetHref(id) {
  try {
    return router.resolve(getAssetRoute(id)).href
  } catch (e) {
    return '#'
  }
}

function getNutanixHref(item) {
  try {
    const route =
      item.nutanixModel === constants.CMDB
        ? modulesStore.getModuleRoute('cmdb', 'view', {
            params: { id: item.id, ciType: constants.CMDB },
          })
        : modulesStore.getModuleRoute('asset', 'view', {
            params: { id: item.id, assetType: constants.ASSET_HARDWARE },
          })
    return router.resolve(route).href
  } catch (e) {
    return '#'
  }
}

function getResourceHref(item) {
  try {
    const route =
      props.moduleName === constants.CMDB
        ? modulesStore.getModuleRoute('cmdb', 'view', {
            params: { id: item.id, ciType: constants.CMDB },
          })
        : modulesStore.getModuleRoute('asset', 'view', {
            params: { id: item.id, assetType: constants.ASSET_HARDWARE },
          })
    return router.resolve(route).href
  } catch (e) {
    return '#'
  }
}

// Software/mobile-app pick from a drawer rather than the inline form, so the
// empty state and the Hardware tab's section "+" both go through handleCreate.
const showCreateForm = () => handleCreate(() => listRef.value?.showCreateForm())

defineExpose({ showCreateForm })
</script>
