<template>
  <component
    :is="parentModule ? 'div' : 'AdminPage'"
    :class="{ 'flex-1 min-w-0': parentModule }"
    :remove-scroll="!parentModule"
  >
    <FlotoCrudContainer
      v-if="!loading"
      sortable
      selectable
      as-table
      descending-sorting
      prepend-new-item
      :scrollable="false"
      :bulk-update-fn="bulkUpdateFormRule"
      :fetch-fn="getFormRules"
      :delete-fn="deleteFormRule"
      :create-fn="createFormRule"
      :update-fn="updateFormRule"
      :columns="tableColumns"
      :default-item="defaultItem"
      :per-page="1000"
      form-width="65%"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
      class="h-full"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow :gutter="0" class="px-4 !flex !items-stretch">
          <MCol :size="6">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              prevent-supported-api
              :module-name="Constants.FORM_RULES"
              :exclude-search-params="
                [Constants.REQUEST, Constants.TASK, Constants.SERVICE_CATALOG].indexOf(
                  moduleName
                ) >= 0
                  ? []
                  : ['formRuleUserType']
              "
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="2">
            <AutomationFilterPicker
              class="!h-full"
              :model-value="filterType"
              @change="($event) => handleFilteTypeChange($event, refreshList)"
            />
          </MCol>
          <MCol :size="4" class="m-align-button">
            <MButton class="!h-full" variant="primary" @click="create">
              {{ t('create_value_form_rule', { value: tc(moduleName) }) }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{
          t(item.id ? 'edit_value_form_rule' : 'create_value_form_rule', {
            value: tc(moduleName),
          })
        }}
      </template>
      <template v-slot:form-items="{ item: rule, resetForm }">
        <FormRulesForm
          :form-data="rule"
          :reset-form="resetForm"
          :module-name="moduleName"
          :custom-fields="serviceCatalogCustomFields"
          :supported-data="supportedData"
          :parent-resource-id="parentResourceId"
        />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions v-bind="slotData" :module-name="moduleName" />
      </template>
      <template v-slot:name="{ item, edit, index }">
        <td class="resource-link cursor-pointer" @click="edit">{{ index + 1 }}. {{ item.name }}</td>
      </template>
      <template v-slot:formRuleExecutionOn="{ item }">
        <td class="text-ellipsis">
          {{ item.formRuleExecutionOn ? tc(item.formRuleExecutionOn) : '' }}
        </td>
      </template>
      <template v-slot:formRuleUserType="{ item }">
        <td class="text-ellipsis">
          {{ item.formRuleUserType ? tc(item.formRuleUserType) : '' }}
        </td>
      </template>
      <template v-slot:formRuleEvent="{ item }">
        <td class="text-ellipsis">
          {{ item.formRuleEvent ? tc(item.formRuleEvent) : '' }}
        </td>
      </template>
      <template v-slot:createdAt="{ item }">
        <MTooltip placement="topLeft">
          <template v-slot:trigger>
            <td class="text-ellipsis">
              {{ formatDateTimeValue(item.createdAt) }}
            </td>
          </template>
          {{ formatDateTimeValue(item.createdAt) }}
        </MTooltip>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            @change="($event) => toggleRule({ ...item, enabled: $event }, update)"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, edit, remove, create }">
        <td>
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button drag-handle cursor-move"
                >
                  <MIcon name="arrows" size="lg" />
                </MButton>
              </template>
              {{ t('move') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
                  @click="
                    create({
                      ...item,
                      id: undefined,
                      canEdit: true,
                      canDelete: true,
                      name: `${t('copy_of')} ${item.name}`,
                    })
                  "
                >
                  <MIcon name="copy" size="lg" />
                </MButton>
              </template>
              {{ t('duplicate') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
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
              :message="t('confirm_delete_item', { item: tc('form_rule') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoTableSkeleton v-else />
  </component>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useFormMethods } from '@/state/form/helpers'
import datetime from '@/filters/datetime'
import { getFormApi } from '@modules/form/form-api'
import {
  getFormRulesApi,
  deleteFormRuleApi,
  bulkUpdateFormRuleApi,
  getSupportDataApi,
  createFormRuleApi,
  updateFormRuleApi,
} from '../form-rules-api'
import FormRulesForm from '../components/form-rules-form.vue'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import CloneDeep from 'lodash/cloneDeep'
import BulkActions from '../components/action-menu-items/bulk-actions.vue'

defineOptions({ name: 'FormRulesList' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const route = useRoute()
const { t, tc } = useI18n()
const { fetchForm } = useFormMethods()

const loading = ref(true)
const isDragging = ref(false)
const filterType = ref(null)
const reverseActionFilter = ref(null)
const supportedData = ref({})
const serviceCatalogCustomFields = ref(undefined)
const searchTerm = ref('')
const searchCriterias = ref({
  quals: [],
})

const defaultItem = {
  qualifications: { groups: [], operators: [] },
  actions: [],
  tags: [],
  formRuleExecutionOn: 'on_create_and_update',
  formRuleUserType: 'all_users',
  formRuleEvent: 'on_form_load',
}

const moduleName = computed(
  () => props.parentModule || route.params.moduleName || Constants.REQUEST
)

const formatDateTimeValue = (value) => {
  return datetime(value)
}

const tableColumns = computed(() => [
  { name: tc('name'), key: 'name' },
  {
    name: tc('rule_execution_on'),
    key: 'formRuleExecutionOn',
  },
  ...([Constants.CHANGE, Constants.ASSET].indexOf(moduleName.value) === -1
    ? [
        {
          name: tc('rule_applicable_for'),
          key: 'formRuleUserType',
        },
      ]
    : []),
  { name: tc('rule_event'), key: 'formRuleEvent' },
  {
    name: tc('created_time'),
    key: 'createdAt',
    width: '250px',
  },
  { name: tc('enabled'), key: 'enabled', width: '80px' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
])

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const handleFilteTypeChange = (value, refreshListFn) => {
  filterType.value = value
  refreshListFn()
}

const handleReverseActionFilterChange = (value, refreshListFn) => {
  reverseActionFilter.value = value
  refreshListFn()
}

const getSupportedData = () => {
  const promises = [
    getSupportDataApi(moduleName.value, props.parentResourceId),
    // Only fetch form from store for non-catalog modules (catalog needs parentResourceId)
    ...(props.parentResourceId ? [] : [fetchForm(moduleName.value)]),
  ]
  Promise.all(promises).then(([data]) => {
    supportedData.value = data
    if (props.parentResourceId) {
      getFormApi(moduleName.value, props.parentResourceId)
        .then((form) => {
          serviceCatalogCustomFields.value = form.fields
        })
        .finally(() => {
          loading.value = false
        })
    } else {
      loading.value = false
    }
  })
}

const getFormRules = (limit, offset) => {
  const criterias = CloneDeep(searchCriterias.value)
  return getFormRulesApi(
    {
      moduleName: moduleName.value,
      name: searchTerm.value,
      parentId: props.parentResourceId,
      filterType: filterType.value,
      reversibleAction: reverseActionFilter.value,
      ...criterias,
    },
    limit,
    offset
  )
}

const deleteFormRule = (item) => {
  return deleteFormRuleApi(item.id)
}

const createFormRule = (data) => {
  const requestData = {
    ...data,
    enabled: true,
    parentId: props.parentResourceId,
  }
  return createFormRuleApi(moduleName.value, requestData)
}

const updateFormRule = (data) => {
  return updateFormRuleApi(data)
}

const toggleRule = (item, updateFn) => {
  updateFn(item)
}

const bulkUpdateFormRule = (items) => {
  return bulkUpdateFormRuleApi(moduleName.value, items)
}

// created() logic
getSupportedData()
</script>
