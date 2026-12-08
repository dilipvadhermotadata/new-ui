<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getCostCenters"
      :delete-fn="deleteCostCenter"
      :create-fn="createCostCenter"
      :update-fn="updateCostCenter"
      :columns="tableColumns"
      class="px-4"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton id="create-cost-center" variant="primary" @click="create">
              {{ t('create_cost_center') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_cost_center', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template #form-items="{ item }">
        <FlotoFormItem
          id="name-input"
          v-model="item.name"
          auto-focus
          :placeholder="tc('name')"
          rules="required|short_text"
          :label="tc('name')"
        />
        <FlotoFormItem
          id="cost-center-code-id"
          v-model="item.costCenterCode"
          :placeholder="t('cost_center_code')"
          rules="required|short_text"
          :label="t('cost_center_code')"
        />
        <FlotoFormItem
          id="owner-picker"
          :model-value="item.technicianId"
          rules="required|nonzero"
          :label="t('owner')"
        >
          <FlotoTechnicianPicker
            v-model="item.technicianId"
            :keep-unassigned="false"
            mandatory-selection
            as-input
          />
        </FlotoFormItem>
        <FlotoFormItem
          id="department-picker"
          :model-value="item.departmentId"
          rules="required|nonzero"
          :label="tc('department')"
        >
          <FlotoDepartmentPicker v-model="item.departmentId" mandatory-selection as-input />
        </FlotoFormItem>
        <FlotoFormItem v-if="enableMsp" id="company-picker" :label="tc('company')">
          <CompanyPicker v-model="item.companyId" as-input />
        </FlotoFormItem>
        <FlotoFormItem
          id="description-input"
          v-model="item.description"
          type="textarea"
          :placeholder="tc('description')"
          :rows="6"
          rules="description"
          :label="tc('description')"
        />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink v-if="item.canEdit" @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
          <span v-else>{{ item.name }}</span>
        </td>
      </template>
      <template #technicianId="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer :user-id="item.technicianId" />
        </td>
      </template>
      <template #departmentId="{ item }">
        <td class="text-ellipsis">
          <FlotoDepartmentPicker :model-value="item.departmentId" disabled text-only />
        </td>
      </template>
      <template #companyId="{ item }">
        <td class="text-ellipsis">
          <CompanyPicker :model-value="item.companyId" disabled text-only placeholder="---" />
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td class="text-right">
          <div class="flex flex-1 justify-end">
            <MTooltip :class="{ invisible: !item.canEdit }">
              <template #trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
                  @click="edit"
                >
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="
                t('confirm_delete_item', {
                  item: tc('cost_center'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useDepartmentMethods } from '@/state/department/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import {
  getCostCentersApi,
  deleteCostCenterApi,
  updateCostCenterApi,
  createCostCenterApi,
} from '../api/cost-center-api'

defineOptions({ name: 'CostCenterList' })

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { fetchDepartments } = useDepartmentMethods()
const { fetchTechnicians } = useTechnicianMethods()

// Load departments and technicians for the pickers
fetchDepartments()
fetchTechnicians()

const searchTerm = ref('')

const tableColumns = computed(() => [
  {
    name: t('name'),
    key: 'name',
  },
  {
    name: t('cost_center_code'),
    key: 'costCenterCode',
  },
  {
    name: t('owner'),
    key: 'technicianId',
  },
  {
    name: tc('department'),
    key: 'departmentId',
  },
  ...(enableMsp.value
    ? [
        {
          name: tc('company'),
          key: 'companyId',
        },
      ]
    : []),
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    resizable: false,
    width: '100px',
    align: 'right',
  },
])

function getCostCenters(limit, offset, sort) {
  return getCostCentersApi({ name: searchTerm.value }, limit, offset, sort)
}

function deleteCostCenter({ id }) {
  return deleteCostCenterApi(id)
}

function updateCostCenter(data) {
  return updateCostCenterApi(data)
}

function createCostCenter(data) {
  return createCostCenterApi(data)
}
</script>
