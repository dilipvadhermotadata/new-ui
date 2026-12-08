<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getAllocations"
    :delete-fn="deleteAllocation"
    :create-fn="addAllocation"
    :update-fn="updateAllocation"
    :columns="tableColumns"
    :default-item="{}"
    :scrollable="false"
    :show-no-data="true"
  >
    <!-- The quantity/allocation tab renders these controls in its own toolbar
         and drives the create form through the exposed `create`. -->
    <template v-slot:add-controls="{ create }">
      <MRow v-if="!hideControls" class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <span class="mx-1">
            {{ t('available_quantity') }}:
            {{ resource.availableQuantity }}
          </span>
          <MButton
            v-if="!disabled"
            variant="primary"
            :disabled="resource.availableQuantity <= 0"
            @click="create"
          >
            {{ tc('allocate') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #no-data>
      <DetailEmptyState
        icon="consumable-asset"
        :title="t('no_allocations_yet')"
        :subtitle="t('no_allocations_yet_subtitle')"
      />
    </template>
    <template v-slot:form-header>
      {{ t('allocate_quantity') }}
    </template>
    <template v-slot:form-items="{ item: allocation }">
      <AllocationForm :form-data="allocation" :resource="resource" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ tc(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ tc('cancel') }}
      </MButton>
    </template>
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ (assetStatus.find((o) => o.id === item.statusId) || {}).text || '---' }}
      </td>
    </template>
    <template v-slot:issuedDate="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.issuedDate) }}
      </td>
    </template>
    <template v-slot:quantity="{ item }">
      <td class="text-ellipsis">
        {{ item.quantity }}
      </td>
    </template>
    <template v-slot:allocatedUserId="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer v-if="item.allocatedUserId" :user-id="item.allocatedUserId" />
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:locationId="{ item }">
      <td class="text-ellipsis">
        <FlotoLocationPicker placeholder="---" text-only :model-value="item.locationId" disabled />
      </td>
    </template>
    <template v-slot:departmentId="{ item }">
      <td class="text-ellipsis">
        <FlotoDepartmentPicker
          placeholder="---"
          text-only
          :model-value="item.departmentId"
          disabled
        />
      </td>
    </template>
    <template v-slot:targetType="{ item }">
      <td class="text-ellipsis">
        {{
          {
            [Constants.ASSET_HARDWARE]: tc('asset_hardware'),
            [Constants.ASSET_NON_IT]: tc('asset_non_it'),
          }[item.targetType] || '---'
        }}
      </td>
    </template>
    <template v-slot:assetId="{ item }">
      <td class="text-ellipsis">
        <AssetPickerDrawer
          clickable
          :module-name="item.targetType"
          placeholder="---"
          :model-value="item.assetId"
          disabled
        />
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                class="small-icon-button"
                :aria-label="t('edit')"
                :disabled="disabled"
                @click="edit"
              >
                <MIcon name="pencil" class="cursor-pointer text-primary" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>

          <FlotoDeleteBtn
            only-icon
            class="mx-2"
            :disabled="disabled"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('quantity') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { computed, ref } from 'vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import AllocationForm from './allocation-form.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import {
  getAllocationsApi,
  bulkDeleteApi,
  updateAllocationApi,
  createAllocationApi,
} from '../../api/allocation-api'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import datetime from '@/filters/datetime'

const { t, tc } = useI18n()

defineOptions({ name: 'AllocationList' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  hideControls: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])

const listRef = ref(null)

defineExpose({ create: () => listRef.value?.showCreateForm() })

const { assetStatus } = useStatusComputed()

const tableColumns = computed(() => [
  { name: `${tc('issued_date')}`, key: 'issuedDate' },
  { name: `${tc('status')}`, key: 'status', width: '100px' },
  { name: `${tc('quantity')}`, key: 'quantity', width: '50px' },
  { name: `${t('allocate_to')}`, key: 'allocatedUserId' },
  { name: `${tc('location')}`, key: 'locationId' },
  { name: `${tc('department')}`, key: 'departmentId' },
  { name: `${tc('target_type')}`, key: 'targetType', width: '120px' },
  { name: `${tc('asset')}`, key: 'assetId' },
  { name: `${tc('description')}`, key: 'description' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
])

function getAllocations(limit, offset) {
  return getAllocationsApi(props.resourceId, limit, offset)
}

function deleteAllocation({ id }) {
  return bulkDeleteApi(props.resourceId, [id]).then((data) => {
    emitRefresh()
    return data
  })
}

function bulkDelete(ids) {
  return bulkDeleteApi(props.resourceId, ids).then((data) => {
    emitRefresh()
    return data
  })
}

function updateAllocation(data) {
  return updateAllocationApi(props.resourceId, data).then((data) => {
    emitRefresh()
    return data
  })
}

function addAllocation(data) {
  const requestData = { ...data }
  return createAllocationApi(props.resourceId, requestData).then((data) => {
    emitRefresh()
    return data
  })
}

function emitRefresh() {
  emit('refresh', ['consumable_property'])
}
</script>
