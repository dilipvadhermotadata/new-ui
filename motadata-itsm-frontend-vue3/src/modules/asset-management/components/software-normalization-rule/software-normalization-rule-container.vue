<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    sortable
    :searchable="false"
    :bulk-update-fn="bulkUpdateSoftwareNormalizationRule"
    :fetch-fn="getSoftwareNormalizationRules"
    :delete-fn="deleteSoftwareNormalizationRule"
    :create-fn="addSoftwareNormalizationRule"
    :update-fn="updateSoftwareNormalizationRule"
    :default-item="defaultItem"
    :columns="tableColumns"
    form-width="65%"
  >
    <template #add-controls="{ create, refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="5">
          <h5 class="mb-0">
            {{ t('job_role', { role: schedule.jobStatus ? t(schedule.jobStatus) : t('idle') }) }}
          </h5>
          <div v-if="schedule.lastRunTime" class="text-neutral md-text-xs">
            {{
              t('last_execution_with_time', {
                time: datetime(schedule.lastRunTime),
                ago: timeago(schedule.lastRunTime),
              })
            }}
          </div>
        </MCol>
        <MCol :size="7" class="!flex justify-end pr-2">
          <NormalizationScheduleDrawer />
          <RunNowBtn :handle-run-now="handleRunNow" />
          <MButton variant="primary" @click="create">
            {{ t('add_software_normalization_rule') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow :gutter="0" class="items-center">
        <MCol :size="12" class="flex items-center mb-4">
          <div class="flex-1">
            <FlotoSearchBar
              ref="searchBarRef"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="Constants.SOFTWARE_NORMALIZATION"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{
        t('value_software_normalization_rule', {
          value: t(item.id ? 'edit' : 'add'),
        })
      }}
    </template>
    <template #form-items="{ item: rule, resetForm }">
      <SoftwareNormalizationRuleForm :form-data="rule" :reset-form="resetForm" />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item, edit, index }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit"> {{ index + 1 }}. {{ item.name }} </FlotoAnchorLink>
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
    <template #ruleType="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.ruleType) }}
      </td>
    </template>
    <template #createdAt="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.createdAt, undefined, true) }}
      </td>
    </template>
    <template #actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MButton
            variant="transparent"
            :shadow="false"
            class="small-icon-button cursor-move drag-handle"
          >
            <MIcon name="arrows" size="lg" />
          </MButton>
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
            :class="{ invisible: !item.canDelete }"
            only-icon
            size="lg"
            :message="
              t('confirm_delete_item', {
                item: tc('software_normalization_rule'),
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
import Constants from '@/constants'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import SoftwareNormalizationRuleForm from './software-normalization-rule-form.vue'
import NormalizationScheduleDrawer from './normalization-schedule.vue'
import RunNowBtn from './run-now-btn.vue'
import {
  getSoftwareNormalizationRulesApi,
  deleteSoftwareNormalizationRuleApi,
  updateSoftwareNormalizationRuleApi,
  createSoftwareNormalizationRuleApi,
  runNowApi,
  bulkUpdateSoftwareNormalizationRuleApi,
  getScheduleApi,
} from '../../api/software-normalization-rule-api'

defineOptions({ name: 'SoftwareNormalizationRuleContainer' })

const { t, tc } = useI18n()

const defaultItem = {
  qualifications: { groups: [], operators: [] },
  actions: [],
  ruleType: 'field_assignment',
}

const searchCriterias = ref({ quals: [] })
const schedule = ref({})

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('rule_type'), key: 'ruleType' },
  { name: t('description'), key: 'description' },
  { name: t('created_time'), key: 'createdAt' },
  { name: t('enabled'), key: 'enabled', width: '100px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

onMounted(() => {
  getScheduleApi().then((data) => {
    schedule.value = data
  })
})

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function getSoftwareNormalizationRules(limit, offset) {
  return getSoftwareNormalizationRulesApi({}, searchCriterias.value, limit, offset)
}

function deleteSoftwareNormalizationRule({ id }) {
  return deleteSoftwareNormalizationRuleApi(id)
}

function updateSoftwareNormalizationRule(data) {
  return updateSoftwareNormalizationRuleApi(data)
}

function addSoftwareNormalizationRule(data) {
  return createSoftwareNormalizationRuleApi(data)
}

function handleRunNow() {
  return runNowApi()
}

function bulkUpdateSoftwareNormalizationRule(items) {
  return bulkUpdateSoftwareNormalizationRuleApi(items)
}
</script>
