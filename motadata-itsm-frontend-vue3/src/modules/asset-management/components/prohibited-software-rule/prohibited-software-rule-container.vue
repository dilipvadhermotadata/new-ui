<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :searchable="false"
    :selectable="true"
    :fetch-fn="getProhibitedRules"
    :delete-fn="deleteProhibitedRule"
    :create-fn="addProhibitedRule"
    :update-fn="updateProhibitedRule"
    :default-item="defaultItem"
    :columns="tableColumns"
    @pageChange="bulkUpdateErrors = null"
  >
    <template #add-controls="{ create, items }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="!flex justify-end pr-2">
          <ExcludedComputerDrawer />
          <ScanExistingSoftwareBtn
            :disabled="!items.length"
            :handle-scan-existing-software="handleScanExistingSoftware"
          />
          <MButton variant="primary" @click="create">
            {{ t('add_software_rule') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ t('value_software_rule', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template #form-items="{ item: productType }">
      <ProhibitedSoftwareRuleForm :form-data="productType" :support-data="supportData" />
    </template>
    <template #before-list>
      <MRow v-if="bulkUpdateErrors?.length">
        <MCol>
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-2 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(moduleName, bulkUpdateErrors.length),
                })
              }}
            </span>
            <BulkUpdateErrorDrawer :module-name="moduleName" :errors="bulkUpdateErrors">
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="bulkUpdateErrors = null"
              >
                <MIcon name="times" />
              </MButton>
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template #bulk-actions="slotData">
      <BulkActions
        v-bind="slotData"
        :module-name="moduleName"
        @bulk-update-error="handleBulkUpdateErrors"
      />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'create_rule') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template #description="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.description }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template #enabled="{ item, update }">
      <td align="center">
        <MSwitch
          :checked="item.enabled"
          size="small"
          class="mr-2"
          :disabled="!item.canEdit"
          @change="update({ ...item, enabled: $event })"
        />
      </td>
    </template>
    <template #createdBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.createdAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template #actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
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
                item: tc('prohibited_software_rule'),
              })
            "
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ProhibitedSoftwareRuleForm from './prohibited-software-rule-form.vue'
import ScanExistingSoftwareBtn from './scan-existing-software-btn.vue'
import ExcludedComputerDrawer from './excluded-computer-drawer.vue'
import {
  getProhibitedRulesApi,
  deleteProhibitedRuleApi,
  updateProhibitedRuleApi,
  createProhibitedRuleApi,
  getSupportDataApi,
  scanExistingSoftwareApi,
} from '../../api/prohibited-rules-api'
import BulkActions from './bulk-actions.vue'
import BulkUpdateErrorDrawer from './bulk-update-error-drawer.vue'
import datetime from '@/filters/datetime'
import { defaultPlatformActionMap } from '@/modules/asset-management/helpers/os-uninstall-config'

defineOptions({ name: 'ProhibitedSoftwareRuleContainer' })

const { t, tc } = useI18n()

const defaultItem = {
  qualifications: { groups: [], operators: [] },
  platformActionMap: defaultPlatformActionMap(),
}

const supportData = ref([])
const bulkUpdateErrors = ref(null)
const moduleName = 'software_rules'

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  { name: t('enabled'), key: 'enabled', width: '100px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

onMounted(() => {
  getSupportData()
})

function getProhibitedRules(limit, offset) {
  return getProhibitedRulesApi({}, limit, offset)
}

function deleteProhibitedRule({ id }) {
  return deleteProhibitedRuleApi(id)
}

function updateProhibitedRule(data) {
  if (!((data.qualifications || {}).groups || []).length) {
    data.qualifications = { groups: [], operators: [] }
  }
  return updateProhibitedRuleApi(data)
}

function addProhibitedRule(data) {
  if (!((data.qualifications || {}).groups || []).length) {
    data.qualifications = { groups: [], operators: [] }
  }
  const requestData = { ...data, enabled: true }
  return createProhibitedRuleApi(requestData)
}

function getSupportData() {
  getSupportDataApi().then((data) => {
    supportData.value = Object.freeze(data)
  })
}

function handleScanExistingSoftware() {
  return scanExistingSoftwareApi()
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}
</script>
