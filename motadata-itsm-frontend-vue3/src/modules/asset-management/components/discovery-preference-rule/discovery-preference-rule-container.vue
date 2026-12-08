<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :searchable="false"
    :selectable="false"
    :fetch-fn="getDiscoveryPreferenceRules"
    :delete-fn="deleteDiscoveryPreferenceRule"
    :create-fn="addDiscoveryPreferenceRule"
    :update-fn="updateDiscoveryPreferenceRule"
    :default-item="defaultItem"
    :columns="tableColumns"
    :use-padding="false"
    @pageChange="bulkUpdateErrors = null"
  >
    <template #add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="3" class="flex justify-start">
          <MRadioGroup
            v-model="formData.assetCiCreationPreference"
            as-button
            :options="assetCiCreationPreferenceOptions"
            @change="handleShowModal"
          />
        </MCol>
        <MCol :size="9" class="!flex justify-end">
          <MButton variant="primary" @click="create">
            {{ t('add_discovery_preference_rule') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{
        t('value_discovery_preference_rule', {
          value: t(item.id ? 'edit' : 'add'),
        })
      }}
    </template>
    <template #form-items="{ item: rule }">
      <DiscoveryPreferenceRuleForm
        :form-data="rule"
        :creation-preference-options="assetCiCreationPreferenceOptions"
      />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLinks @click="edit">
          {{ item.name }}
        </FlotoAnchorLinks>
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
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <FlotoAssetTypePicker disabled :model-value="item.assetTypeId" />
      </td>
    </template>
    <template #ciTypeId="{ item }">
      <td class="text-ellipsis">
        <FlotoCITypePicker disabled :model-value="item.ciTypeId" />
      </td>
    </template>
    <template #preference="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.preference) }}
      </td>
    </template>
    <template #actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="flex flex-1">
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
            size="lg"
            only-icon
            :class="{ invisible: !item.canDelete }"
            :message="
              t('confirm_delete_item', {
                item: tc('discovery_preference_rule'),
              })
            "
            @confirm="remove"
          />
        </div>
      </td>
    </template>
    <FlotoConfirmModal
      :open="showConfirmModal"
      @cancel="showConfirmModal = false"
      @confirm="handleUpdate"
    >
      <template #icon>
        <MIcon name="exclamation-triangle" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        <span v-if="formData.assetCiCreationPreference === 'asset'">
          {{ t('confirm_creation_asset_preference') }}
        </span>
        <span v-else>
          {{ t('confirm_creation_ci_preference') }}
        </span>
      </template>
      <template #actions>
        <MButton id="yes-btn" :loading="confirmProcessing" @click="handleUpdate">{{
          t('yes')
        }}</MButton>
        <MButton id="no-btn" variant="default" @click="handleCancel">
          {{ t('no') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { usePreferenceMethods } from '@/state/preference/helpers'
import datetime from '@/filters/datetime'
import {
  getDiscoveryPreferenceRulesApi,
  deleteDiscoveryPreferenceRuleApi,
  updateDiscoveryPreferenceRuleApi,
  createDiscoveryPreferenceRuleApi,
} from '../../api/discovery-preference-rules-api.js'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@/modules/organization/tenant-prefrences-api.js'
import DiscoveryPreferenceRuleForm from './discovery-preference-rule-form.vue'

defineOptions({ name: 'DiscoveryPreferenceRuleContainer' })

const { t, tc } = useI18n()
const { fetchPreferences: fetchPreference } = usePreferenceMethods()

const listRef = ref(null)
const defaultItem = {}
const bulkUpdateErrors = ref(null)
const showConfirmModal = ref(false)
const confirmProcessing = ref(false)

const formData = ref({
  assetCiCreationPreference: 'asset',
})

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  {
    name: `${tc('asset_type')}`,
    key: 'assetTypeId',
  },
  {
    name: `${tc('ci_type')}`,
    key: 'ciTypeId',
  },
  {
    name: `${tc('creation_preference')}`,
    key: 'preference',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
])

const assetCiCreationPreferenceOptions = computed(() => [
  {
    text: tc(Constants.ASSET),
    value: Constants.ASSET,
  },
  {
    text: tc('ci'),
    value: Constants.CMDB,
  },
])

const refresh = () => {
  listRef.value?.refresh()
}

const getTenantPreference = () => {
  return getTenantPrefrencesApi().then((data) => {
    formData.value = { ...data }
  })
}

const getDiscoveryPreferenceRules = (limit, offset) => {
  return getDiscoveryPreferenceRulesApi({}, limit, offset)
}

const deleteDiscoveryPreferenceRule = ({ id }) => {
  return deleteDiscoveryPreferenceRuleApi(id)
}

const updateDiscoveryPreferenceRule = (data) => {
  if (!((data.qualifications || {}).groups || []).length) {
    data.qualifications = { groups: [], operators: [] }
  }
  return updateDiscoveryPreferenceRuleApi(data)
}

const addDiscoveryPreferenceRule = (data) => {
  if (!((data.qualifications || {}).groups || []).length) {
    data.qualifications = { groups: [], operators: [] }
  }
  const requestData = { ...data, enabled: true }
  return createDiscoveryPreferenceRuleApi(requestData)
}

const handleUpdate = () => {
  confirmProcessing.value = true
  updateTenantPrefrencesApi(formData.value, 'discovery_preference_rule_preference')
    .then((data) => {
      formData.value = { ...data }
      fetchPreference()
    })
    .finally(() => {
      showConfirmModal.value = false
      confirmProcessing.value = false
      refresh()
    })
}

const handleShowModal = () => {
  showConfirmModal.value = true
}

const handleCancel = () => {
  showConfirmModal.value = false
  getTenantPreference()
}

onMounted(() => {
  getTenantPreference()
})
</script>
