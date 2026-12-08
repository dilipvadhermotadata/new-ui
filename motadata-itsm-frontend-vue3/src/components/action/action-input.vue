<template>
  <div class="flex">
    <MRow :gutter="16" class="flex-1 pr-2">
      <MCol class="flex-no-grow" :size="actionSize">
        <FlotoFormItem
          id="action-input"
          :model-value="formData.action"
          rules="required"
          :label="showLabels ? tc('action') : ''"
          :validation-label="tc('action')"
          :vid="`${guid}-action`"
        >
          <div class="flex">
            <div
              class="flex"
              :style="
                formData.action && showfieldActionTypeDropdown ? { flex: '1 1 70%' } : { flex: 1 }
              "
            >
              <div class="w-full">
                <FlotoDropdownPicker
                  v-model="formData.action"
                  as-input
                  searchable
                  class="w-full"
                  :placeholder="tc('select')"
                  :options="actionOptions"
                  show-search
                  @select="clearValue"
                />
              </div>
            </div>
            <div
              v-if="showfieldActionTypeDropdown"
              class="flex-grow-0 ml-4"
              :style="{ flex: '1 1 30%' }"
            >
              <FlotoDropdownPicker
                v-model="formData.setFieldActionType"
                as-input
                :allow-clear="false"
                :disabled="(fieldActionTypeOptions || []).length === 1"
                :placeholder="tc('select')"
                :options="fieldActionTypeOptions"
                @update:model-value="clearValue"
              />
            </div>
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="(Object.keys(selectedAction || {}) || []).length"
        class="flex-no-grow"
        :style="isFullWidthAction ? { 'flex-basis': '100%', 'max-width': '100%' } : {}"
        v-bind="isFullWidthAction ? { size: 12 } : { size: valueSize }"
      >
        <EmailActionInput
          v-if="selectedAction.type === 'email'"
          ref="emailActionInputRef"
          v-model="formData"
          :show-labels="showLabels"
          :available-keywords="supportedData.keywords"
          :allowed-keyword="allowedKeyword"
          :module-name="moduleName"
          :sub-module-name="moduleName === constants.ASSET ? subModuleName : undefined"
          keyword-placement="bottomLeft"
          :use-email-content="useEmailContent"
          :take-emails="selectedAction.value === 'send_an_email'"
          :take-technician-group="selectedAction.value === 'send_an_email'"
          :parent-id="parentId"
          :field-action-type-map="fieldActionTypeMap"
          :field-details-map="fieldDetailsMap"
          :use-cc-email="useCcEmail"
        />
        <SmsActionInput
          v-else-if="selectedAction.type === 'sms'"
          v-model="formData"
          :available-keywords="supportedData.keywords"
          :module-name="moduleName"
          :sub-module-name="moduleName === constants.ASSET ? subModuleName : undefined"
          keyword-placement="bottomLeft"
          :use-sms-content="useSmsContent"
          :take-sms="selectedAction.value === 'send_a_sms'"
          :take-technician-group="selectedAction.value === 'send_a_sms'"
        />
        <WatcherActionInput
          v-else-if="selectedAction.type === 'watcher'"
          v-model="formData"
          :field-action-type-map="fieldActionTypeMap"
          :field-details-map="fieldDetailsMap"
        />
        <PluginActionInput
          v-else-if="selectedAction.type === 'plugin'"
          v-model="formData"
          :available-keywords="supportedData.keywords"
          :action-options="actionOptions"
          :allowed-keyword="allowedKeyword"
          :module-name="moduleName"
          :sub-module-name="moduleName === constants.ASSET ? subModuleName : undefined"
        />
        <APIFieldDetails
          v-else-if="selectedAction.type === 'api'"
          v-model="formData"
          is-action-input
          :parent-id="parentId"
          :action-options="actionOptions"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :allowed-keyword="allowedKeyword"
        />
        <CreateTaskActionInput
          v-else-if="selectedAction.type === 'task'"
          v-model="formData"
          :field-action-type-map="fieldActionTypeMap"
          :field-details-map="fieldDetailsMap"
        />
        <AddTaskActionInput
          v-else-if="selectedAction.type === 'addtask'"
          v-model="formData"
          :field-action-type-map="fieldActionTypeMap"
          :field-details-map="fieldDetailsMap"
          :module-name="moduleName"
        />
        <SmartFieldAction
          v-else-if="selectedAction.type === 'smart_field'"
          v-model="formData"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
        />
        <AnnouncementActionInput
          v-else-if="selectedAction.type === 'announcement'"
          v-model="formData"
          :module-name="moduleName"
        />
        <ReplyToRequesterInput
          v-else-if="selectedAction.type === 'reply_to_requester'"
          v-model="formData"
          :module-name="moduleName"
        />
        <PackageDeploymentForm
          v-else-if="selectedAction.type === 'deploye_package'"
          v-model="formData.packageDeploymentFormData"
          :with-submit="false"
          :hidden-columns="['osArchitecture', 'fileType']"
          disable-computer-selection
          :module-name="constants.PACKAGES_REMOTE_DEPLOYMENT"
          :workflow-module="moduleName"
          :available-keywords="supportedData.keywords"
          :allowed-keyword="allowedKeyword"
        />
        <AppActionInput
          v-else-if="selectedAction.type === 'app'"
          v-model="formData"
          :app-action-supported-data="selectedAction.appActionDetails"
          :available-keywords="supportedData.keywords"
          :module-name="moduleName"
          :parent-id="parentId"
          :use-email-content="useEmailContent"
          @updateAppDescription="handleUpdateDescription"
        />
        <CreateTicketActionInput
          v-else-if="selectedAction.type === 'create_ticket'"
          v-model="formData"
        />
        <ConversationActionInput
          v-else-if="selectedAction.type === 'conversation'"
          v-model="formData"
          :action="selectedAction"
          v-bind="{
            'cross-module-action-type': $attrs['cross-module-action-type'],
          }"
        />
        <TicketWorkActionInput
          v-else-if="selectedAction.type === 'ticket_work'"
          v-model="formData"
          :action="selectedAction"
          v-bind="{
            'cross-module-action-type': $attrs['cross-module-action-type'],
          }"
        />
        <CrossModuelActionInput
          v-else-if="selectedAction.type === 'cross_module'"
          v-model="formData"
          :parent-id="parentId"
          :module-name="moduleName"
          :action="selectedAction"
        />
        <NoteActionInput v-else-if="selectedAction.type === 'note'" v-model="formData" />
        <AddRelationInput
          v-else-if="selectedAction.type === 'module_relation'"
          v-model="formData"
          :action-options="actionOptions"
          :module-name="moduleName"
          @updateRelationDescription="handleUpdateDescription"
        />
        <IntegrationPluginActionInput
          v-else-if="selectedAction.type === 'integration_plugin'"
          v-model="formData"
          :available-keywords="supportedData.keywords"
          :action-options="actionOptions"
          :allowed-keyword="allowedKeyword"
          :module-name="moduleName"
          :sub-module-name="moduleName === constants.ASSET ? subModuleName : undefined"
        />
        <template v-else-if="selectedAction.type === 'custom_field'"></template>
        <template v-else-if="selectedAction.type === 'approval'"></template>
        <template v-else-if="selectedAction.type === 'sync_rule'"></template>
        <template v-else-if="selectedAction.type === 'generate_barcode'"></template>
        <template v-else-if="selectedAction.type === 'approval_reminder'"></template>
        <template v-else-if="selectedAction.type === 'relation'"></template>
        <template v-else-if="selectedAction.type === 'priority_matrix'"></template>
        <template v-else-if="selectedAction.type === 'user'"></template>
        <FlotoFormItem
          v-else
          id="value-input"
          :model-value="formData.value"
          :rules="validationRules"
          :label="showLabels ? t('value') : ''"
          :validation-label="t('value')"
          :vid="`${guid}-value`"
        >
          <FlotoDropdownPicker
            v-if="formData.setFieldActionType === 'from'"
            v-model="formData.value"
            as-input
            searchable
            :options="fieldDetailsOptions"
            @selected="itemSelected"
          />
          <FlotoDropdownPicker
            v-else-if="formData.setFieldActionType === 'same_as'"
            v-model="formData.value"
            as-input
            searchable
            :options="associatedFromDetailsOptions"
            @selected="itemSelected"
          />
          <FlotoValueInput
            v-else
            v-model="formData.value"
            :input-type="selectedAction.inputType"
            :value-type="selectedAction.valueType"
            :options="selectedAction.options"
            :additional-options="additionalOption"
            :multiple="multiple"
            v-bind="$attrs"
            :parent-id="parentId"
            :module-name="moduleName"
            @selected="itemSelected"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="(Object.keys(selectedAction || {}) || []).length && useDescription" :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="description"
          rules="required"
          :label="t('description')"
          :vid="`${guid}-description`"
          @change="isDescriptionDirty = true"
        />
      </MCol>
      <MCol v-if="isDefaultAutoAssignment" :size="12">
        <div
          class="flex items-start gap-2 my-2 px-3 py-2 text-xs leading-relaxed rounded border border-primary text-neutral"
        >
          <MIcon name="info-circle" class="text-primary shrink-0" size="xl" />
          <span class="text-sm">{{ t('auto_assignment_via_admin_settings_notice') }}</span>
        </div>
      </MCol>
      <MCol v-if="showExcludedTechnicians" :size="12">
        <MRow :gutter="16">
          <MCol :size="4">
            <FlotoFormItem id="excluded-technicians" :label="tc('excluded_technician', 2)">
              <FlotoTechnicianPicker v-model="excludedTechnicianIds" as-input multiple />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <MRow
      :gutter="16"
      class="justify-end relative"
      :style="showLabels ? { top: '25px', marginTop: '-25px' } : {}"
    >
      <MCol class="flex-no-grow" auto-size>
        <slot name="actions" />
        <MTooltip placement="bottomRight">
          <template v-slot:trigger>
            <MButton
              variant="transparent"
              class="small-icon-button remove-action"
              @click="emit('remove')"
            >
              <MIcon name="times" size="lg" />
            </MButton>
          </template>
          {{ t('remove_action') }}
        </MTooltip>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { convertValueForDescription } from '@utils/value'
import { generateId } from '@utils/id'
import { defaultTaskForWorkflow } from '@data/task'
import { getValidationRulesForEstimatedTime } from '@components/task/utils.js'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import EmailActionInput from './email-action-input.vue'
import SmsActionInput from './sms-action-input.vue'
import WatcherActionInput from './watcher-action-input.vue'
import CreateTaskActionInput from './create-task-action-input.vue'
import PluginActionInput from './plugin-action-input.vue'
import AddRelationInput from './add-relation-input.vue'
import AddTaskActionInput from './add-task-action-input.vue'
import SmartFieldAction from './smart-field-action.vue'
import AnnouncementActionInput from './announcement-action-input.vue'
import ConversationActionInput from './conversation-action-input.vue'
import TicketWorkActionInput from './ticket-work-action-input.vue'
import CrossModuelActionInput from './cross-module-actions/cross-module-action-input.vue'
import ReplyToRequesterInput from './reply-to-requester-action.vue'
import CreateTicketActionInput from './create-ticket-action-input.vue'
import AppActionInput from './app-action-input.vue'
import NoteActionInput from './note-action-input.vue'
import IntegrationPluginActionInput from './integration-plugin-action-input.vue'
import APIFieldDetails from '@modules/form/components/field-properties/api-field-details/api-field-details.vue'
import PackageDeploymentForm from '@modules/remote-deployment/components/form-components/remote-deployment-form.vue'

defineOptions({ name: 'ActionInput' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  useDescription: { type: Boolean, required: true },
  showLabels: { type: Boolean, required: true },
  actionSize: { type: Number, default: 4 },
  valueSize: { type: Number, default: 4 },
  useEmailContent: { type: Boolean, required: true },
  useSmsContent: { type: Boolean, required: true },
  parentId: { type: Number, default: undefined },
  useCcEmail: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'remove'])

const actionMap = {
  add_solution: 'solution',
  add_diagnosis: 'diagnosis',
}
const guid = generateId()

const ACTIONS_SUPPORTING_EXCLUSION = [
  'set_auto_assignment_round_robin',
  'set_auto_assignment_round_robin_login_technicians',
  'set_auto_assignment_smart_balance',
  'set_auto_assignment_smart_balance_login_technicians',
]

const isDescriptionDirty = ref(false)
const description = ref(props.modelValue.description)
const formData = ref({ ...props.modelValue })
const supportedData = ref({})

const showExcludedTechnicians = computed(() =>
  ACTIONS_SUPPORTING_EXCLUSION.includes(formData.value.action)
)

const excludedTechnicianIds = computed({
  get() {
    return formData.value.excludedTechnicianIds || []
  },
  set(value) {
    formData.value.excludedTechnicianIds = Array.isArray(value) ? value : []
  },
})

const isDefaultAutoAssignment = computed(() => formData.value.action === 'set_auto_assignment')
const emailActionInputRef = ref(null)

const multiple = computed(() => {
  if (selectedAction.value.value === 'assignedUserIds') return true
  if (selectedAction.value.customFieldType === 'multiSelectDropdown') return true
  return selectedAction.value.multiple
})

const allowedKeyword = computed(() => {
  return props.moduleName !== constants.ADMIN
})

const additionalOption = computed(() => {
  let option = []
  if (
    [
      'location',
      'category',
      'swCategory',
      'dependent',
      'department',
      'softwareType',
      'company',
    ].indexOf(selectedAction.value.inputType) >= 0
  ) {
    option = [
      {
        id: 0,
        value: 0,
        key: 0,
        label: t('none'),
        name: t('none'),
        text: t('none'),
      },
    ]
  }
  if (
    ['requester'].indexOf(selectedAction.value.inputType) >= 0 &&
    selectedAction.value.value !== 'assignedUserIds'
  ) {
    option = [{ key: 0, id: 0, label: tc('unassigned'), email: tc('unassigned') }]
  }
  if (
    selectedAction.value.customFieldType === 'dropdown' &&
    selectedAction.value.inputType === 'dropdown'
  ) {
    option = [
      {
        text: t('none'),
        label: t('none'),
        name: t('none'),
        key: '',
        id: '',
        value: '',
      },
    ]
  }
  return option
})

const validationRules = computed(() => {
  if (formData.value.setFieldActionType === 'same_as') {
    return { required: true }
  }
  let rules = { required: true }
  if (
    [
      'technician',
      'technicianGroup',
      'location',
      'category',
      'swCategory',
      'dependent',
      'department',
      'softwareType',
      'assetGroup',
      'requester',
      'company',
    ].indexOf(selectedAction.value.inputType) === -1
  ) {
    rules.nonzero = true
  }
  if (['number'].indexOf(selectedAction.value.inputType) >= 0) {
    rules.min_value = true
    rules.max_value = true
  }
  if (selectedAction.value.customFieldType === 'dropdown') {
    rules.required = false
    rules.none_value = true
  }
  if (selectedAction.value.inputType === 'notifyBeforeHours') {
    rules = {
      ...rules,
      ...getValidationRulesForEstimatedTime(formData.value.value.timeUnit),
    }
  }
  return rules
})

const selectedAction = computed(() => {
  const action = props.actionOptions.find((t) => t.value === props.modelValue.action) || {}
  if (action) {
    return {
      ...action,
      inputType: action.value === 'swCategoryId' ? 'swCategory' : action.inputType,
    }
  }
  return undefined
})

const fullWidthActionTypes = [
  'watcher',
  'email',
  'plugin',
  'api',
  'sms',
  'task',
  'addtask',
  'reply_to_requester',
  'announcement',
  'deploye_package',
  'app',
  'create_ticket',
  'conversation',
  'ticket_work',
  'cross_module',
  'note',
  'sync_rule',
  'generate_barcode',
  'module_relation',
  'integration_plugin',
]

const isFullWidthAction = computed(() => {
  return (
    fullWidthActionTypes.includes(selectedAction.value?.type) ||
    selectedAction.value?.inputType === 'richtextarea'
  )
})

const fieldActionTypeOptions = computed(() => {
  if (selectedAction.value) return selectedAction.value.fieldActionTypeOptions || []
  return []
})

const showfieldActionTypeDropdown = computed(() => {
  return fieldActionTypeOptions.value.length
})

const fieldDetailsOptions = computed(() => {
  if (selectedAction.value) return selectedAction.value.fieldDetailsOptions || []
  return []
})

const associatedFromDetailsOptions = computed(() => {
  if (selectedAction.value) return selectedAction.value.associatedFromDetailsOptions || []
  return []
})

const fieldActionTypeMap = computed(() => {
  if (selectedAction.value) return selectedAction.value.fieldActionTypeMap || {}
  return {}
})

const fieldDetailsMap = computed(() => {
  if (selectedAction.value) return selectedAction.value.fieldDetailsMap || {}
  return {}
})

watch(
  formData,
  () => {
    emit('change', formData.value)
  },
  { deep: true }
)

watch(
  () => formData.value.action,
  (newValue) => {
    if (props.useDescription) {
      description.value = `${selectedAction.value.label} ${tc(formData.value.setFieldActionType)}`
    }
    const updatedObj = {
      action: newValue,
      isCustomField: selectedAction.value.isCustomField,
      actionType: selectedAction.value.type,
      valueType: selectedAction.value.valueType,
      setFieldActionType: ((fieldActionTypeOptions.value || [])[0] || {}).key,
    }
    if (selectedAction.value.inputType === 'notifyBeforeHours') {
      updatedObj.value = { value: 0, timeUnit: 'hours' }
    }
    if (selectedAction.value.inputType === 'boolean') {
      updatedObj.value = false
    }
    formData.value = {
      ...(selectedAction.value.type === 'addtask' || selectedAction.value.type === 'task'
        ? { ...defaultTaskForWorkflow }
        : {}),
      ...(selectedAction.value.type === 'api'
        ? { requestType: 'get', apiActionCredentialType: 'no_auth' }
        : {}),
      ...(selectedAction.value.type === 'announcement' ? { durationUnit: 'hours' } : {}),
      ...(selectedAction.value.type === 'deploye_package'
        ? {
            packageDeploymentFormData: {
              configType: 'packages',
              action: 'install',
            },
          }
        : {}),
      ...(selectedAction.value.type === 'conversation' ? { conversationType: 'note' } : {}),
      ...(selectedAction.value.type === 'ticket_work'
        ? { conversationType: actionMap[selectedAction.value.value] }
        : {}),
      ...(selectedAction.value.type === 'email'
        ? {
            technicianGroups: [],
            emails: [],
            ccEmails: [],
            subject: '',
            content: '',
          }
        : {}),
      ...updatedObj,
    }
    setTimeout(() => {
      if (emailActionInputRef.value) {
        emailActionInputRef.value.reRenderRichEditor()
      }
    })
    isDescriptionDirty.value = false
  }
)

watch(
  () => formData.value.setFieldActionType,
  (newValue) => {
    if (!isDescriptionDirty.value && props.useDescription) {
      description.value = `${selectedAction.value.label} ${tc(formData.value.setFieldActionType)}`
    }
    if (newValue === 'to') {
      formData.value = {
        ...formData.value,
        valueType: selectedAction.value.valueType,
      }
    }
  }
)

watch(
  () => formData.value.value,
  (newValue) => {
    if (!isDescriptionDirty.value && props.useDescription) {
      if (
        [
          'dateTime',
          'date',
          'emailAsText',
          'number',
          'estimatedTime',
          'duration',
          'tags',
          'multiStringValue',
          'emails',
          'text',
          'boolean',
          'notifyBeforeHours',
        ].indexOf(selectedAction.value.inputType) >= 0
      ) {
        const value = convertValueForDescription(selectedAction.value.inputType, newValue)
        const desc = `${selectedAction.value.label} ${t(formData.value.operator)} ${tc(
          formData.value.setFieldActionType
        )} ${value || (selectedAction.value.customFieldType === 'dropdown' ? tc('none') : '')}`
        description.value = desc
      }
    }
  },
  { deep: true }
)

// created() equivalent
if (props.useDescription) {
  watch(description, (newValue) => {
    emit('change', { ...formData.value, description: newValue })
  })
}

if (props.moduleName === constants.SERVICE_CATALOG && props.parentId) {
  getServiceCatalogKeywordsApi(props.parentId).then((data) => {
    supportedData.value = data
  })
}

function itemSelected(valueOption) {
  if (!valueOption || isDescriptionDirty.value || !props.useDescription) return
  let text
  if (Array.isArray(valueOption)) {
    text = valueOption.map((v) => v.text || v.name || v.label).join(', ')
  } else {
    text = valueOption.text || valueOption.name || valueOption.label
  }
  description.value = `${selectedAction.value.label} ${tc(formData.value.setFieldActionType)} ${text}`
}

function clearValue() {
  formData.value = { ...formData.value, value: undefined }
}

function handleUpdateDescription(desc) {
  if (isDescriptionDirty.value) return
  if (
    desc &&
    (selectedAction.value.type === 'app' || selectedAction.value.type === 'module_relation')
  ) {
    description.value = desc
    formData.value = { ...formData.value, description: desc }
  }
}
</script>
