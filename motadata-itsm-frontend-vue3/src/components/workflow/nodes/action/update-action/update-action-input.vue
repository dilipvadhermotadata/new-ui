<template>
  <div class="flex flex-col relative action-input-container">
    <!-- <label
      class="block mb-1 text-sm page-secondary-text-color field-lable-required flex items-center gap-1"
    >
      {{ t('select_attribute') }}
    </label> -->
    <!-- Attribute | Value joined into ONE continuous pill (Figma): cells sit flush
         (gutter:0) and share a single hairline border; outer ends rounded 8px. The
         description / type-specific fields render on the 2nd row below. -->
    <MRow
      :gutter="0"
      class="flex-1 items-stretch action-cond-box"
      :class="[isTallValue ? 'flex-wrap is-tall' : 'flex-no-wrap']"
    >
      <MCol class="flex-no-grow action-cell min-w-0" :size="isTallValue ? 12 : actionSize">
        <FlotoFormItem
          id="action-input"
          rules="required"
          :validation-label="tc('attribute')"
          :vid="`${guid}-action`"
          :model-value="formData.action"
        >
          <div class="flex action-input">
            <div
              class="flex !w-full"
              :style="
                formData.action && showfieldActionTypeDropdown ? { flex: '1 1 100%' } : { flex: 1 }
              "
            >
              <div class="w-full" id="action-attribute">
                <FlotoDropdownPicker
                  v-model="formData.action"
                  as-input
                  searchable
                  class="!w-full"
                  :placeholder="t('select_attribute')"
                  input-classes="!w-full"
                  :options="actionOptions"
                  :disabled="selectedAction && selectedAction.mandatory && !isUpdateNode"
                  show-search
                  @select="clearValue"
                />
              </div>
            </div>
            <div v-if="showfieldActionTypeDropdown" class="grow-0" :style="{ flex: '1 1 30%' }">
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
        class="flex-no-grow action-cell min-w-0"
        :size="isTallValue ? 12 : valueSize"
      >
        <template v-if="NOOP_ACTION_TYPES.includes(selectedAction.type)"></template>
        <template v-else-if="selectedAction.value === 'add_as_watcher'"></template>
        <FlotoFormItem
          v-else
          id="value-input"
          :rules="validationRules"
          :validation-label="t('value')"
          :vid="`${guid}-value`"
          class="flex-1"
          :model-value="formData.value"
        >
          <SelectorCombo
            :key="`action-value-${formData.action}`"
            v-model="formData.value"
            :hidden-types="hideExpression ? ['expression'] : []"
            :value-origin-type="formData.valueOriginType"
            :class="['w-full', { 'sc-vertical': isTallValue }]"
            @update:valueOriginType="(v) => (formData.valueOriginType = v)"
          >
            <template v-slot:direct>
              <!-- Only `boolean` (an MSwitch) still needs this wrapper. The tag types
                   render FlotoTagsInput, which brings its own box —
                   .tag-input-container pins a 30px-high flex row that fights the chips. -->
              <!-- Only `boolean` (an MSwitch) still needs this wrapper. The tag types
                   render FlotoTagsInput, which brings its own box —
                   .tag-input-container pins a 30px-high flex row that fights the chips. -->
              <div
                class="grow"
                :class="{ 'tag-input-container': selectedAction.inputType === 'boolean' }"
              >
                <FlotoValueInput
                  :key="valueInputKey"
                  v-model="formData.value"
                  :input-type="selectedAction.inputType"
                  :value-type="selectedAction.valueType"
                  :options="selectedAction.options"
                  :additional-options="additionalOption"
                  :module-name="
                    node?.attributes?.nodeActionPropKey === 'add_task'
                      ? constants.TASK
                      : resolveParentModule(moduleName)
                  "
                  :multiple="multiple"
                  :placeholder="isTagValue ? '' : tc('value')"
                  v-bind="computedAttrs"
                  :parent-id="parentId"
                  :disabled="formData.isClearValue"
                  @selected="itemSelected"
                  @error="onTagError"
                />
              </div>
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="formData.value"
                :placeholder="tc('select')"
                :param-name="selectedAction.value"
                :input-type="selectedAction.inputType"
                :is-array="Boolean(selectedAction.collectionField)"
                :value-type="selectedAction.valueType"
                :drawer-title="t('select_attribute')"
                :field="selectedAction"
                @add-array-reference="handleAddArrayReference"
                @description="handleCustomDescription"
              />
            </template>
            <template v-slot:expression>
              <ExpressionBuilder
                v-model="formData.value"
                :placeholder="tc('value')"
                :is-array="Boolean(selectedAction.collectionField)"
                @add-array-reference="handleAddArrayReference"
                @update:model-value="itemSelected"
              />
            </template>
          </SelectorCombo>
        </FlotoFormItem>
      </MCol>
    </MRow>

    <div v-if="tagError" class="action-value-error">{{ tagError }}</div>
    <p v-else-if="isTagValue && !formData.isClearValue" class="action-value-hint">
      {{ t('press_enter_or_return_to_add') }}
    </p>
    <!-- Line 2: value-related extras (append CC / clear value) and the type-specific
         description / content fields — all sit below the Attribute | Value pill. Rendered
         only when there's actually content, else the card's flex `gap` reserves an empty
         band below the field row. -->
    <MRow v-if="hasValueExtras">
      <MCol :size="12">
        <div v-if="showAppendCcEmails">
          <MCheckbox v-model:checked="formData.appendCcEmailSet">
            <span class="ml-1 !text-neutral-darker">{{ tc('append_to_existing_cc_emails') }}</span>
          </MCheckbox>
        </div>
        <div v-if="showClearValue">
          <MCheckbox
            v-model:checked="formData.isClearValue"
            @update:model-value="handleCheckboxChange"
          >
            <span class="ml-1 !text-neutral-darker">{{ tc('clear_value') }}</span>
          </MCheckbox>
        </div>
        <template v-if="selectedAction.value === 'add_as_watcher'">
          <WatcherActionInput
            v-model="formData"
            :field-action-type-map="fieldActionTypeMap"
            :field-details-map="fieldDetailsMap"
          />
        </template>
        <template v-else-if="selectedAction.type === 'reply_to_requester'">
          <ReplyToRequesterInput v-model="formData" :module-name="moduleName" v-bind="$attrs" />
        </template>
        <template v-else-if="selectedAction.type === 'note'">
          <NoteActionInput v-model="formData" :module-name="moduleName" />
        </template>
        <template v-else-if="selectedAction.type === 'conversation'">
          <ConversationActionInput v-model="formData" :module-name="moduleName" v-bind="$attrs" />
        </template>
        <template v-else-if="selectedAction.type === 'ticket_work'">
          <TicketWorkActionInput v-model="formData" :module-name="moduleName" />
        </template>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, useAttrs, onMounted } from 'vue'
import { inferValueOriginType as inferOriginType } from '../../../helpers/value-origin'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { getValidationRulesForEstimatedTime } from '@components/task/utils.js'
import { resolveParentModule } from '@components/workflow/helpers/asset-modules'
import WatcherActionInput from '@components/workflow/nodes/action/watcher-action/watcher-action-input.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import { defaultTaskForWorkflow } from '@data/task'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import { generateId } from '@utils/id'
import { convertValueForDescription } from '@utils/value'
import ExpressionBuilder from '../../expression-builder/expressionBuilder.vue'
import {
  formatReferenceForDescription,
  removeArrayIndexingForDisplay,
} from '../../helpers/description-format'
import ConversationActionInput from './conversation-action-input.vue'
import NoteActionInput from './note-action-input.vue'
import ReplyToRequesterInput from './reply-to-requester-action.vue'
import TicketWorkActionInput from './ticket-work-action-input.vue'

defineOptions({ name: 'UpdateActionInput' })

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

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const canvasContext = inject('canvasContext')
const $attrs = useAttrs()

const actionMap = {
  add_solution: 'solution',
  add_diagnosis: 'diagnosis',
}
// Action types whose value input renders nothing (no-op branches).
const NOOP_ACTION_TYPES = [
  'approval',
  'sync_rule',
  'generate_barcode',
  'update_eosl_data',
  'approval_reminder',
  'relation',
  'priority_matrix',
  'custom_field',
  'user',
  'reply_to_requester',
  'note',
  'conversation',
  'ticket_work',
]
const guid = generateId()

const isDescriptionDirty = ref(false)
const description = ref(props.modelValue.description || '')
// Label of the last option picked, captured from @selected — pickers store ids, so the
// value alone can't be described. Consumed once, so a later typed value can't reuse it.
const displayValueText = ref(undefined)
const customReferenceDescription = ref(null)
const formData = ref({
  ...props.modelValue,
  isClearValue: false,
  valueOriginType: props.modelValue.valueOriginType || inferOriginType(props.modelValue.value),
})
const supportedData = ref({})

const node = computed(() => canvasContext?.selectedNode)

// Update nodes never lock a field: the attribute stays editable/removable even
// when the backend marks it mandatory (mandatory-locking is a create-node concept).
const isUpdateNode = computed(() =>
  ['update_incident', 'update_entry', 'update_service_request'].includes(
    node.value?.attributes?.nodeActionPropKey
  )
)

const showClearValue = computed(() => {
  return (
    ['assignedUserIds'].indexOf(selectedAction.value?.value) >= 0 &&
    (selectedAction.value?.supportedGroupTypes?.includes('update_entry') ||
      selectedAction.value?.propKey === 'update_entry')
  )
})

const showAppendCcEmails = computed(() => {
  return (
    selectedAction.value?.inputType === 'emails' &&
    (selectedAction.value?.supportedGroupTypes?.includes('update_entry') ||
      selectedAction.value?.propKey === 'update_entry')
  )
})

const computedAttrs = computed(() => {
  const attrs = { ...$attrs }

  if (formData.value.action === 'estimatedTime') {
    attrs['show-estimated-time-with-unit'] = true
  }

  attrs['is-workflow-module'] = true

  attrs['use-new-tags-input'] = true

  return attrs
})

// Wide / tall value inputs (rich text, and multi-entry tag/email pickers) read
// poorly squeezed into the narrow horizontal cell beside the "Direct" selector,
// so stack them full-width BELOW the Direct chip. This ONLY applies to a Direct
// value — Reference/Expression render a compact string selector that fits inline.
// Tag-picker validation (duplicate / too long) surfaced from FlotoTagsInput so it can
// render BELOW the pill instead of trapped inside the value's clipped border.
const tagError = ref('')
function onTagError(msg) {
  tagError.value = msg || ''
}

const isTallValue = computed(
  () =>
    // Default (unset) origin type IS "direct" — SelectorCombo defaults to Direct
    // but doesn't emit it on mount, so treat falsy as direct (else the stacked
    // layout only kicks in after toggling Reference → Direct).
    (formData.value.valueOriginType || 'direct') === 'direct' &&
    // Description-like / rich-text fields stack the value below the type chip, and so
    // does the whole tag family: they all render FlotoTagsInput now (see
    // _base-value-input.vue), whose always-visible chip box is far too wide inline.
    ([
      'richtextarea',
      'richtext',
      'description',
      'bigtext',
      'html',
      'tags',
      'multiStringValue',
      'emails',
      'ccemail',
    ].includes(selectedAction.value?.inputType) ||
      ['ticket_work', 'note', 'conversation', 'reply_to_requester'].includes(
        selectedAction.value.type
      ))
)

const valueInputKey = computed(() => {
  const { action, value } = formData.value
  const inputType = selectedAction.value?.inputType
  const isUnlabelledId =
    typeof value === 'number' &&
    value > 0 &&
    inputType !== 'number' &&
    String(getValueForDescription(inputType, value) ?? '') === String(value)

  return `action-value-${action}${isUnlabelledId ? `-${value}` : ''}`
})

const isTagValue = computed(
  () =>
    (formData.value.valueOriginType || 'direct') === 'direct' &&
    ['tags', 'multiStringValue', 'emails', 'ccemail'].includes(selectedAction.value?.inputType)
)

const hideExpression = computed(() => {
  const validValueTypes = ['string', 'integer', 'listString', 'listInteger']
  const allowedInputTypes = [
    'description',
    'datetime',
    'dateTime',
    'date',
    'notifyBeforeHours',
    'estimatedTime',
    'number',
    'duration',
    'richtextarea',
  ]

  const valueType = props.modelValue?.valueType
  const inputType = selectedAction.value?.inputType

  if (!valueType && !inputType) return true

  const isValueTypeValid = validValueTypes.includes(valueType)
  const isInputTypeAllowed = allowedInputTypes.includes(inputType)
  const isCollectionField = selectedAction.value?.collectionField

  if (valueType === 'list' && inputType === 'dateTime') {
    return false
  }

  if (valueType === 'long' && inputType === 'requester' && isCollectionField) {
    return false
  }

  return !(isValueTypeValid || isInputTypeAllowed)
})

const multiple = computed(() => {
  if (selectedAction.value?.value === 'assignedUserIds') {
    return true
  }
  if (selectedAction.value?.customFieldType === 'multiSelectDropdown') {
    return true
  }

  if (
    ['user', 'technician', 'requester'].indexOf(props.moduleName) >= 0 &&
    ['supportLevel', 'groups'].includes(formData.value.action)
  ) {
    return true
  }

  if (['accessScopes', 'user_groups', 'roles'].indexOf(formData.value.action) >= 0) {
    return true
  }

  return selectedAction.value?.multiple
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
    ].indexOf(selectedAction.value?.inputType) >= 0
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
    ['requester'].indexOf(selectedAction.value?.inputType) >= 0 &&
    selectedAction.value?.value !== 'assignedUserIds'
  ) {
    option = [
      {
        key: 0,
        id: 0,
        label: tc('unassigned'),
        email: tc('unassigned'),
      },
    ]
  }
  if (
    selectedAction.value?.customFieldType === 'dropdown' &&
    selectedAction.value?.inputType === 'dropdown'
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
  if (showClearValue.value && formData.value.isClearValue) {
    return {
      required: false,
    }
  }
  if (formData.value.valueOriginType === 'direct') {
    if (formData.value.setFieldActionType === 'same_as') {
      return {
        required: true,
      }
    }
    let rules = {
      required: true,
    }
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
      ].indexOf(selectedAction.value?.inputType) === -1
    ) {
      rules.nonzero = true
    }
    if (['number'].indexOf(selectedAction.value?.inputType) >= 0) {
      rules.min_value = true
      rules.max_value = true
    }
    if (selectedAction.value?.customFieldType === 'dropdown') {
      rules.required = false
      rules.none_value = true
    }
    if (
      selectedAction.value?.inputType === 'notifyBeforeHours' ||
      selectedAction.value?.inputType === 'estimatedTime'
    ) {
      rules = {
        ...rules,
        ...getValidationRulesForEstimatedTime(formData.value.value?.timeUnit),
      }
    }
    return rules
  }

  return {
    required: true,
  }
})

const hasCustomFieldNoneSupport = computed(() => {
  if (selectedAction.value?.customFieldType === 'dropdown') {
    return true
  }
  return false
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

// Whether the second card row has anything to show (checkboxes or a type-specific
// sub-input). When false the row is dropped entirely so the card's flex `gap` doesn't
// reserve an empty band under the Attribute | Value pill.
const hasValueExtras = computed(
  () =>
    showAppendCcEmails.value ||
    showClearValue.value ||
    selectedAction.value?.value === 'add_as_watcher' ||
    ['reply_to_requester', 'note', 'conversation', 'ticket_work'].includes(
      selectedAction.value?.type
    )
)

const fieldActionTypeOptions = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldActionTypeOptions || []
  }
  return []
})

const showfieldActionTypeDropdown = computed(() => {
  return false // this.fieldActionTypeOptions.length
})

const fieldActionTypeMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldActionTypeMap || {}
  }
  return {}
})

const fieldDetailsMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldDetailsMap || {}
  }
  return {}
})

// On-demand picker data loading: fetch store data when inputType changes
watch(
  () => selectedAction.value?.inputType,
  (newInputType) => {
    const moduleName = node?.value?.attributes?.nodeActionPropKey
    if (newInputType && canvasContext?.ensurePickerData) {
      canvasContext.ensurePickerData(
        [newInputType],
        moduleName === 'add_task' ? constants.TASK : props.moduleName
      )
    }
  },
  { immediate: true }
)

// Watch formData deep
watch(
  formData,
  () => {
    emit('update:modelValue', {
      ...formData.value,
      description: description.value,
    })
  },
  { deep: true }
)

// Watch description
watch(description, (newValue) => {
  emit('update:modelValue', { ...formData.value, description: newValue })
})

// Watch formData.action
// Enrich an action item with the defaults a manual selection sets (action, actionType,
// valueType, isCustomField, setFieldActionType, appendCcEmailSet + per-type fields).
// Reused by the action watch (on change) AND onMounted, so MANDATORY fields — which are
// auto-seeded as { guid, action } and never fire the watch — get the same full payload.
function handleActionChange(newValue) {
  if (!newValue) return
  if (!isDescriptionDirty.value && selectedAction.value) {
    description.value = selectedAction.value.label
  }
  const updatedObj = {
    action: newValue,
    isCustomField: selectedAction.value?.isCustomField,
    // Resolve from the freshly-picked value: selectedAction lags props.modelValue during selection.
    childModel: (props.actionOptions.find((o) => o.value === newValue) || {}).childModel ?? null,
    actionType: selectedAction.value?.type,
    valueType: selectedAction.value?.valueType,
    setFieldActionType: ((fieldActionTypeOptions.value || [])[0] || {}).key,
    appendCcEmailSet: false,
  }
  if (
    selectedAction.value?.inputType === 'notifyBeforeHours' ||
    selectedAction.value?.inputType === 'estimatedTime'
  ) {
    updatedObj.value = {
      value: 0,
      timeUnit: 'hours',
    }
  }
  if (selectedAction.value?.inputType === 'boolean') {
    updatedObj.value = false
  }
  formData.value = {
    ...(selectedAction.value?.type === 'addtask' || selectedAction.value?.type === 'task'
      ? {
          ...defaultTaskForWorkflow,
        }
      : {}),
    ...(selectedAction.value?.type === 'api'
      ? {
          requestType: 'get',
          apiActionCredentialType: 'no_auth',
        }
      : {}),
    ...(selectedAction.value?.type === 'announcement' ? { durationUnit: 'hours' } : {}),
    ...(selectedAction.value?.type === 'deploye_package'
      ? {
          packageDeploymentFormData: {
            configType: 'packages',
            action: 'install',
          },
        }
      : {}),
    ...(selectedAction.value?.type === 'conversation'
      ? {
          conversationType: 'note',
          conversationFileAttachments: [],
          conversationCopyFromParent: false,
          conversationConsiderAsFirstResponse: false,
          conversationDetails: '',
        }
      : {}),
    ...(selectedAction.value?.type === 'ticket_work'
      ? {
          conversationType: actionMap[selectedAction.value?.value],
          conversationFileAttachments: [],
          conversationCopyFromParent: false,
          conversationDetails: '',
        }
      : {}),
    ...(selectedAction.value?.type === 'email'
      ? {
          technicianGroups: [],
          emails: [],
          ccEmails: [],
          subject: '',
          content: '',
        }
      : {}),
    ...(selectedAction.value?.type === 'reply_to_requester'
      ? {
          content: '',
          description: '',
          fileAttachments: [],
        }
      : {}),
    ...(selectedAction.value?.type === 'note'
      ? {
          noteName: '',
          noteDescription: '',
        }
      : {}),
    ...updatedObj,
  }
  isDescriptionDirty.value = false
}

watch(
  () => formData.value.action,
  (newValue) => handleActionChange(newValue)
)

// Watch formData.setFieldActionType
watch(
  () => formData.value.setFieldActionType,
  (newValue) => {
    if (!isDescriptionDirty.value) {
      description.value = t('action_operator', {
        action: selectedAction.value?.label,
        operator: tc(formData.value.setFieldActionType),
      })
    }
    if (newValue === 'to') {
      formData.value = {
        ...formData.value,
        valueType: selectedAction.value?.valueType,
      }
    }
  }
)

// Watch formData.operator
watch(
  () => formData.value.operator,
  () => {
    if (!isDescriptionDirty.value && selectedAction.value) {
      const value = convertValueForDescription(
        selectedAction.value?.inputType === 'estimatedTime'
          ? 'notifyBeforeHours'
          : selectedAction.value?.inputType,
        formData.value.value
      )
      description.value = t('action_operator_value', {
        action: selectedAction.value?.label,
        operator: t(formData.value.operator || 'to'),
        actionType: tc(formData.value.setFieldActionType || 'to'),
        value: value || (hasCustomFieldNoneSupport.value ? tc('none') : ''),
      })
    }
  }
)

// Watch formData.value deep
watch(
  () => formData.value.value,
  (newValue) => {
    const picked = isEmptyValue(newValue) ? undefined : displayValueText.value
    displayValueText.value = undefined

    if (!isDescriptionDirty.value) {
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
          'textarea',
          'richtextarea',
          'string',
          'boolean',
          'notifyBeforeHours',
          'location',
          'user',
          'dropdown',
          'category',
          'department',
          'company',
          'multiSelectDropdown',
          'checkbox',
          'radio',
        ].indexOf(selectedAction.value?.inputType) >= 0 ||
        (typeof newValue === 'string' && newValue.includes('$.')) ||
        (typeof newValue === 'object' && newValue !== null && newValue.expression) ||
        (newValue !== null &&
          newValue !== undefined &&
          newValue !== '' &&
          !selectedAction.value?.inputType?.includes('picker'))
      ) {
        try {
          description.value = buildDescription(
            picked || getValueForDescription(selectedAction.value?.inputType, newValue)
          )
        } catch (error) {
          // ignore
        }
      }
    }
  },
  { deep: true }
)

// Initialize on created
if (props.moduleName === constants.SERVICE_CATALOG && props.parentId) {
  getServiceCatalogKeywordsApi(props.parentId).then((data) => {
    supportedData.value = data
  })
}
handleCheckIsClearValue()
handleCheckAppendCcEmailSet()

function handleCheckboxChange(value) {
  if (value) {
    formData.value.value = []
  }
}

function handleAddArrayReference(value) {
  formData.value = {
    ...formData.value,
    isArrayReference: value,
  }
}

function isEmptyValue(v) {
  return Array.isArray(v) ? v.length === 0 : !v
}

function handleCheckIsClearValue() {
  if (!showClearValue.value) {
    formData.value.isClearValue = false
    return
  }
  formData.value.isClearValue =
    formData.value.isClearValue || (node.value.isConfigured && isEmptyValue(formData.value.value))
}

function handleCheckAppendCcEmailSet() {
  formData.value.appendCcEmailSet = !showAppendCcEmails.value
    ? false
    : formData.value.appendCcEmailSet || false
}

function handleCustomDescription(customDescription) {
  customReferenceDescription.value = customDescription
}

function buildDescription(valueText) {
  const operatorText = t(formData.value.operator || 'to')
  const actionTypeText = tc(formData.value.setFieldActionType || 'to')
  const combinedOperator =
    operatorText === actionTypeText ? operatorText : `${operatorText} ${actionTypeText}`
  const finalText =
    String(valueText ?? '').trim() || (hasCustomFieldNoneSupport.value ? tc('none') : '')

  return `${(
    selectedAction.value?.label || ''
  ).trim()} ${combinedOperator.trim()} ${finalText}`.trim()
}

function itemSelected(valueOption) {
  if (!valueOption || isDescriptionDirty.value) {
    return
  }

  try {
    let text = ''

    if (typeof valueOption === 'object' && valueOption !== null && valueOption.expression) {
      text = tc('expression')
    } else if (typeof valueOption === 'string' && valueOption.includes('$.')) {
      text = doFormatReferenceForDescription(valueOption)
    } else if (Array.isArray(valueOption)) {
      text = valueOption
        .map((v) => v?.text || v?.name || v?.label || String(v))
        .filter(Boolean)
        .join(', ')
    } else if (typeof valueOption === 'object' && valueOption !== null) {
      text = valueOption.text || valueOption.name || valueOption.label || ''
    } else {
      if (typeof valueOption === 'string' || typeof valueOption === 'number') {
        text = String(valueOption)
      } else {
        text = getValueForDescription(selectedAction.value?.inputType, valueOption)
      }
    }

    displayValueText.value = text || undefined
    description.value = buildDescription(text)
  } catch (error) {
    description.value = t('action_to', { action: selectedAction.value?.label || '' })
  }
}

function clearValue() {
  formData.value = {
    ...formData.value,
    value: undefined,
  }
}

function doFormatReferenceForDescription(referenceValue) {
  if (!referenceValue) {
    return tc('reference')
  }

  try {
    let rawValue = referenceValue
    if (typeof referenceValue === 'string') {
      if (referenceValue.includes('$.ReferenceValueRest.{{')) {
        const match = referenceValue.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
        rawValue = match ? match[1] : referenceValue
      }
    } else if (Array.isArray(referenceValue) && referenceValue.length > 0) {
      const firstElement = referenceValue[0]
      if (typeof firstElement === 'string') {
        const match = firstElement.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
        rawValue = match ? match[1] : firstElement
      }
    } else {
      return tc('reference')
    }

    const cleanValue = removeArrayIndexingForDisplay(rawValue)
    const parts = cleanValue.split('.')
    if (parts.length === 0 || !parts[0]) {
      return tc('reference')
    }

    const allNodes = canvasContext?.allNodes || []
    if (!Array.isArray(allNodes)) {
      return tc('reference')
    }

    const nodeIdentifier = parts[0]
    const selectedNode = allNodes.find((n) => n && n.nodeIdentifier === nodeIdentifier)
    const displayParts = [...parts]

    if (selectedNode?.title) {
      displayParts[0] = selectedNode.title
    }

    const referencePath = displayParts.join(' > ')
    return t('reference_with_path', { path: referencePath })
  } catch (error) {
    return tc('reference')
  }
}

function resolveOptionLabel(value) {
  const options = [
    ...(selectedAction.value?.options || []),
    ...(selectedAction.value?.fieldDetailsOptions || []),
    ...(additionalOption.value || []),
  ]
  const labelOf = (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') {
      return undefined
    }
    const option = options.find((o) => o.key === v || o.id === v || o.value === v)
    return option && (option.text || option.label || option.name)
  }
  if (!Array.isArray(value)) {
    return labelOf(value)
  }
  const labels = value.map(labelOf)
  return labels.length && labels.every(Boolean) ? labels.join(', ') : undefined
}

function getValueForDescription(inputType, value) {
  try {
    if (typeof value === 'object' && value !== null && value.expression) {
      return tc('expression')
    }

    // Array-wrapped single reference (array attribute ← single field) — unwrap
    // so the reference branch below resolves it to a readable path.
    if (
      Array.isArray(value) &&
      value.length === 1 &&
      typeof value[0] === 'string' &&
      value[0].includes('$.')
    ) {
      value = value[0]
    }

    if (typeof value === 'string' && value.includes('$.')) {
      if (customReferenceDescription.value) {
        return t('reference_with_path', { path: customReferenceDescription.value })
      }

      return formatReferenceForDescription(value, {
        allNodes: canvasContext?.allNodes || [],
        label: tc('reference'),
      })
    }

    const optionLabel = resolveOptionLabel(value)
    if (optionLabel) {
      return optionLabel
    }

    if (inputType === 'number' && (typeof value === 'number' || typeof value === 'string')) {
      return String(value)
    }

    if (
      (inputType === 'text' ||
        inputType === 'textarea' ||
        inputType === 'string' ||
        inputType === 'richtextarea' ||
        !inputType) &&
      (typeof value === 'string' || typeof value === 'number')
    ) {
      return String(value)
    }

    return convertValueForDescription(
      inputType === 'estimatedTime' ? 'notifyBeforeHours' : inputType,
      value
    )
  } catch (error) {
    return String(value || '')
  }
}
</script>

<style lang="less" scoped src="./update-action-input.less"></style>
