<template>
  <MRow class="flex-grow" :gutter="0">
    <MCol class="preview-holder" :size="wrapperSize">
      <div v-if="formFields.length === 0 && showNoData">
        <slot name="no-fields">
          <FlotoNoData />
        </slot>
      </div>
      <FlotoContentLoader v-else :loading="loading">
        <component
          :is="withSubmit ? 'FlotoForm' : 'div'"
          id="ticket-form"
          ref="formRef"
          :key="renderCount"
          :layout="withSubmit ? layout : undefined"
          class="flex flex-col"
          :class="{
            'read-only-form': disabled,
          }"
          @submit="handleSubmit"
        >
          <MRow :gutter="0" class="flex-1 w-full" type="flex" justify="start">
            <template
              v-if="
                (additionalCustomFormFields || []).length > 0 &&
                [constants.REQUEST, constants.SERVICE_CATALOG].indexOf(moduleName) >= 0
              "
            >
              <h5 v-show="!allSearchHidden(additionalCustomFormFields)">
                {{ tc('service_request_field', 2) }}
              </h5>
              <MDivider v-show="!allSearchHidden(additionalCustomFormFields)" class="mt-0" />
              <!-- ************************ START ADDITIONAL CUSTOM FIELD FOR SERVICE CATALOG ******************** -->
              <template v-for="element in additionalCustomFormFields" :key="element.id">
                <Field
                  :id="element.guid"
                  :focus-event-brodcast="focusEventBrodcast"
                  :disabled="disabled"
                  :model-value="formValue[element.isSystemField ? element.paramName : element.id]"
                  :value="formValue[element.isSystemField ? element.paramName : element.id]"
                  :group-id="formValue.groupId"
                  :field="element"
                  :module-name="moduleName"
                  :validate-archived-value="validateArchivedValue"
                  :api-field-update-fn="apiFieldUpdateFn"
                  :apply-form-rules="applyFormRules"
                  :field-rules-state="fieldRulesState"
                  :search-hidden="isSearchHidden(element)"
                  :dynamic-field-options="dynamicFieldOptionsMap[element.id]"
                  v-bind="{
                    ...(element.type !== 'section' ? { 'data-guid': element.guid } : {}),
                    'service-catalog-id': $attrs['service-catalog-id'],
                    'show-load-indicator': $attrs['show-load-indicator'],
                    'defalut-task-type-system-name': $attrs['defalut-task-type-system-name'],
                  }"
                  @templateSelected="handleTemplateSelected"
                  @requesterSelected="handleRequesterSelected"
                  @requesterIdSelected="handleRequesterIdSelected"
                  @update:model-value="
                    ($event, isDelay) =>
                      handleUpdate(
                        {
                          [element.isSystemField ? element.paramName : element.id]:
                            element.type === 'richtextarea' ? $event || '' : $event,
                        },
                        isDelay,
                        element.isSystemField ? element.paramName : element.id
                      )
                  "
                  @update-value="
                    ($event, isDelay) =>
                      handleUpdate(
                        {
                          [element.isSystemField ? element.paramName : element.id]:
                            element.type === 'richtextarea' ? $event || '' : $event,
                        },
                        isDelay,
                        element.isSystemField ? element.paramName : element.id
                      )
                  "
                  @time-unit-update="handleUpdate"
                  @field-blur="
                    handleFieldBlur({
                      [element.isSystemField ? element.paramName : element.id]: '',
                    })
                  "
                  @subject-blur="$emit('subject-blur', $event)"
                  @description-blur="$emit('description-blur', $event)"
                  @set-default-value="
                    ($event) => handleSetFieldDefaultValue(element.paramName, $event)
                  "
                  @remove-executed-script="handleRemoveExexutedScript"
                  @custom-sript-set-value-executed="handleFieldBlur"
                  @reset-form="$emit('reset-form', $event)"
                  v-on="listeners"
                >
                  <div
                    v-if="element.type === 'section'"
                    class="w-full flex flex-row flex-wrap h-full content-start relative"
                  >
                    <template v-for="sectionField in element.fields" :key="sectionField.id">
                      <Field
                        :id="sectionField.guid"
                        :data-guid="sectionField.guid"
                        :focus-event-brodcast="focusEventBrodcast"
                        :module-name="moduleName"
                        :disabled="disabled"
                        :model-value="
                          formValue[
                            sectionField.isSystemField ? sectionField.paramName : sectionField.id
                          ]
                        "
                        :value="
                          formValue[
                            sectionField.isSystemField ? sectionField.paramName : sectionField.id
                          ]
                        "
                        :field="sectionField"
                        :validate-archived-value="validateArchivedValue"
                        :api-field-update-fn="apiFieldUpdateFn"
                        :apply-form-rules="applyFormRules"
                        :field-rules-state="fieldRulesState"
                        :search-hidden="isSearchHidden(sectionField)"
                        :dynamic-field-options="dynamicFieldOptionsMap[sectionField.id]"
                        v-bind="{
                          'service-catalog-id': $attrs['service-catalog-id'],
                          'show-load-indicator': $attrs['show-load-indicator'],
                          'defalut-task-type-system-name': $attrs['defalut-task-type-system-name'],
                          ...(sectionField.isSystemField ? { 'form-value': sectionFormValue } : {}),
                        }"
                        @update:model-value="
                          ($event, isDelay) =>
                            handleUpdate(
                              {
                                [sectionField.isSystemField
                                  ? sectionField.paramName
                                  : sectionField.id]:
                                  sectionField.type === 'richtextarea' ? $event || '' : $event,
                              },
                              isDelay,
                              sectionField.isSystemField ? sectionField.paramName : sectionField.id
                            )
                        "
                        @update-value="
                          ($event, isDelay) =>
                            handleUpdate(
                              {
                                [sectionField.isSystemField
                                  ? sectionField.paramName
                                  : sectionField.id]:
                                  sectionField.type === 'richtextarea' ? $event || '' : $event,
                              },
                              isDelay,
                              sectionField.isSystemField ? sectionField.paramName : sectionField.id
                            )
                        "
                        @time-unit-update="handleUpdate"
                        @field-blur="
                          handleFieldBlur({
                            [sectionField.isSystemField ? sectionField.paramName : sectionField.id]:
                              '',
                          })
                        "
                        @subject-blur="$emit('subject-blur', $event)"
                        @description-blur="$emit('description-blur', $event)"
                        @set-default-value="
                          ($event) => handleSetFieldDefaultValue(sectionField.paramName, $event)
                        "
                        @remove-executed-script="handleRemoveExexutedScript"
                        @custom-sript-set-value-executed="handleFieldBlur"
                        @reset-form="$emit('reset-form', $event)"
                        v-on="listeners"
                      />
                    </template>
                  </div>
                </Field>
              </template>
              <h5 v-show="!allSearchHidden(availableFormField)">{{ tc('incident_field', 2) }}</h5>
              <MDivider v-show="!allSearchHidden(availableFormField)" class="mt-0" />
              <!-- ************************ END ADDITIONAL CUSTOM FIELD FOR SERVICE CATALOG ******************** -->
            </template>
            <!-- ************************ START REGULAR FIELDS ******************** -->
            <template v-for="element in availableFormField" :key="element.id">
              <Field
                :id="element.guid"
                :focus-event-brodcast="focusEventBrodcast"
                :disabled="disabled"
                :model-value="formValue[element.isSystemField ? element.paramName : element.id]"
                :value="formValue[element.isSystemField ? element.paramName : element.id]"
                :group-id="formValue.groupId"
                :field="element"
                :module-name="moduleName"
                :validate-archived-value="validateArchivedValue"
                :api-field-update-fn="apiFieldUpdateFn"
                :apply-form-rules="applyFormRules"
                :field-rules-state="fieldRulesState"
                :search-hidden="isSearchHidden(element)"
                :dynamic-field-options="dynamicFieldOptionsMap[element.id]"
                v-bind="{
                  ...(element.type !== 'section' ? { 'data-guid': element.guid } : {}),
                  'service-catalog-id': $attrs['service-catalog-id'],
                  'defalut-task-type-system-name': $attrs['defalut-task-type-system-name'],
                  'user-type': $attrs['user-type'],
                  'show-load-indicator': $attrs['show-load-indicator'],
                  'manager-user-id': $attrs['manager-user-id'],
                  ...([`${element.inputType}_disabled`] in $attrs
                    ? {
                        [`${element.inputType}_disabled`]: $attrs[`${element.inputType}_disabled`],
                      }
                    : {}),
                }"
                @templateSelected="handleTemplateSelected"
                @requesterSelected="handleRequesterSelected"
                @requesterIdSelected="handleRequesterIdSelected"
                @name-blur="(...args) => $emit('name-blur', ...args)"
                @update:model-value="
                  ($event, isDelay) =>
                    handleUpdate(
                      {
                        [element.isSystemField ? element.paramName : element.id]:
                          element.type === 'richtextarea' ? $event || '' : $event,
                      },
                      isDelay,
                      element.isSystemField ? element.paramName : element.id
                    )
                "
                @update-value="
                  ($event, isDelay) =>
                    handleUpdate(
                      {
                        [element.isSystemField ? element.paramName : element.id]:
                          element.type === 'richtextarea' ? $event || '' : $event,
                      },
                      isDelay,
                      element.isSystemField ? element.paramName : element.id
                    )
                "
                @time-unit-update="handleUpdate"
                @field-blur="
                  handleFieldBlur({
                    [element.isSystemField ? element.paramName : element.id]: '',
                  })
                "
                @subject-blur="$emit('subject-blur', $event)"
                @description-blur="$emit('description-blur', $event)"
                @set-default-value="
                  ($event) => handleSetFieldDefaultValue(element.paramName, $event)
                "
                @remove-executed-script="handleRemoveExexutedScript"
                @custom-sript-set-value-executed="handleFieldBlur"
                @reset-form="$emit('reset-form', $event)"
                v-on="listeners"
              >
                <div
                  v-if="element.type === 'section'"
                  class="w-full flex flex-row flex-wrap h-full content-start relative"
                >
                  <template v-for="sectionField in element.fields" :key="sectionField.id">
                    <Field
                      :id="sectionField.guid"
                      :data-guid="sectionField.guid"
                      :focus-event-brodcast="focusEventBrodcast"
                      :module-name="moduleName"
                      :disabled="disabled"
                      :model-value="
                        formValue[
                          sectionField.isSystemField ? sectionField.paramName : sectionField.id
                        ]
                      "
                      :value="
                        formValue[
                          sectionField.isSystemField ? sectionField.paramName : sectionField.id
                        ]
                      "
                      :field="sectionField"
                      :validate-archived-value="validateArchivedValue"
                      :api-field-update-fn="apiFieldUpdateFn"
                      :apply-form-rules="applyFormRules"
                      :field-rules-state="fieldRulesState"
                      :search-hidden="isSearchHidden(sectionField)"
                      :dynamic-field-options="dynamicFieldOptionsMap[sectionField.id]"
                      v-bind="{
                        'service-catalog-id': $attrs['service-catalog-id'],
                        'show-load-indicator': $attrs['show-load-indicator'],
                        'defalut-task-type-system-name': $attrs['defalut-task-type-system-name'],
                        'user-type': $attrs['user-type'],
                        'manager-user-id': $attrs['manager-user-id'],
                        ...([`${element.inputType}_disabled`] in $attrs
                          ? {
                              [`${element.inputType}_disabled`]:
                                $attrs[`${element.inputType}_disabled`],
                            }
                          : {}),
                        ...(sectionField.isSystemField ? { 'form-value': sectionFormValue } : {}),
                      }"
                      @update:model-value="
                        ($event, isDelay) =>
                          handleUpdate(
                            {
                              [sectionField.isSystemField
                                ? sectionField.paramName
                                : sectionField.id]:
                                sectionField.type === 'richtextarea' ? $event || '' : $event,
                            },
                            isDelay,
                            sectionField.isSystemField ? sectionField.paramName : sectionField.id
                          )
                      "
                      @update-value="
                        ($event, isDelay) =>
                          handleUpdate(
                            {
                              [sectionField.isSystemField
                                ? sectionField.paramName
                                : sectionField.id]:
                                sectionField.type === 'richtextarea' ? $event || '' : $event,
                            },
                            isDelay,
                            sectionField.isSystemField ? sectionField.paramName : sectionField.id
                          )
                      "
                      @time-unit-update="handleUpdate"
                      @field-blur="
                        handleFieldBlur({
                          [sectionField.isSystemField ? sectionField.paramName : sectionField.id]:
                            '',
                        })
                      "
                      @subject-blur="$emit('subject-blur', $event)"
                      @description-blur="$emit('description-blur', $event)"
                      @set-default-value="
                        ($event) => handleSetFieldDefaultValue(sectionField.paramName, $event)
                      "
                      @remove-executed-script="handleRemoveExexutedScript"
                      @custom-sript-set-value-executed="handleFieldBlur"
                      @reset-form="$emit('reset-form', $event)"
                      v-on="listeners"
                    />
                  </template>
                </div>
              </Field>
            </template>
            <!-- ************************ END REGULAR FIELDS ******************** -->
            <!-- additional fields slot here only for withsubmit is false  -->
            <slot
              v-if="!withSubmit"
              name="additional-fields"
              :field-rules-state="fieldRulesState"
              v-bind="formValue"
            ></slot>
          </MRow>
          <template v-if="withSubmit" v-slot:submit="submitSlotData">
            <div :class="isRtl ? 'text-left' : 'text-right'">
              <slot v-if="!disabled" v-bind="submitSlotData" name="actions" :submit="handleSubmit">
                <slot name="submit" :reset="submitSlotData.submit">
                  <MButton id="create-btn" type="submit">
                    <slot name="submit-text">{{ t('create') }}</slot>
                  </MButton>
                </slot>
                <slot name="reset" :reset="submitSlotData.reset">
                  <MButton id="cancel-btn" variant="default" @click="submitSlotData.reset">
                    {{ t('cancel') }}
                  </MButton>
                </slot>
              </slot>
            </div>
          </template>
        </component>
        <!-- additional fields slot here only for withsubmit is true  -->
        <slot
          v-if="withSubmit"
          name="additional-fields"
          :field-rules-state="fieldRulesState"
          v-bind="formValue"
        ></slot>
      </FlotoContentLoader>
    </MCol>
  </MRow>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onUnmounted,
  nextTick,
  inject,
  provide,
  useAttrs,
} from 'vue'
import { useI18n } from '@/composables/useI18n'
import Pick from 'lodash/pick'
import Moment from 'moment'
import Omit from 'lodash/omit'
import api from '@api'
import IsEqual from 'lodash/isEqual'
import scriptEvaluator from '@utils/script-evaluator'
import Constants from '@constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import { useFieldMappingComputed } from '@/state/field-mapping/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useImpactComputed } from '@/state/impact/helpers'
import { useUrgencyComputed } from '@/state/urgency/helpers'
import { useLocationComputed } from '@/state/location'
import { useDepartmentComputed } from '@/state/department'
import { flattenRecursive } from '@/data/recursive'
import { useNotifications } from '@composables/useNotifications'
import { flattenFields, getFieldIds, filterFieldsByTitle } from '@data/form'
import Field from '@/modules/form/components/fields/field.vue'
import { transformTicketForServer } from '@data/ticket'
import { getRequestDataFromAPIFieldApi } from '@modules/ticket/ticket-api'
import Bus from '@utils/emitter'
import { successToast, errorToast } from '@motadata/ui'
import {
  executionTypeMap,
  userTypeMap,
  eventTypeMap,
  mandatorySystemFieldParamNames,
} from '@data/form-rules'
import { getGlobalUserApi } from '@modules/users/users-api'
import { fieldValueParamName, ReferencedSystemFieldValue } from '@data/qualification-execution'
import { applyRequesterSetValueOverride } from '@data/resolve-requester-set-value'
import constants from '@/constants'
defineOptions({
  name: 'FormConsumer',
})

// Props
const props = defineProps({
  allowFieldMapping: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  formFields: { type: Array, required: true },
  additionalCustomFormFields: {
    type: Array,
    default() {
      return []
    },
  },
  withSubmit: { type: Boolean, default: true },
  layout: { type: String, default: 'vertical' },
  wrapperSize: { type: [Number, Object], default: 12 },
  avoidDefaultValue: { type: Boolean, default: false },
  moduleName: {
    type: String,
    default() {
      return 'REQUEST' // Will be overridden by inject
    },
  },
  showNoData: { type: Boolean, default: false },
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  value: {
    type: Object,
    default() {
      return {}
    },
  },
  validateArchivedValue: { type: Boolean, default: false },
  applyFormRules: { type: Boolean, default: false },
  focusEventBrodcast: { type: Boolean, default: false },
  serviceCatalogFieldMapping: {
    type: Object,
    default() {
      return {}
    },
  },
  handleFieldBlurExternalFn: {
    type: Function,
    default: undefined,
  },
  // Hides non-matching fields by title without unmounting them, so the full
  // form's values, rules and validation are unaffected by a search.
  searchQuery: { type: String, default: '' },
})

// Emits
const emit = defineEmits([
  'update:modelValue',
  'change',
  'submit',
  'templateSelected',
  'requesterSelected',
  'requesterIdSelected',
  'requester-details',
  'form-consumer-mounted',
  'startDate-update',
  'endDate-update',
  'subject-blur',
  'description-blur',
  'name-blur',
])

// Inject dependencies
const { t, tc } = useI18n()
const attrs = useAttrs()

// Inject stores
const { isPortalLogin, loggedIn, user, isRtl } = useAuthComputed()
const { allowRequesterToCreateIncidentBehalfOfOtherRequester } = useSupportPortalConfigComputed()
const { requestFieldMapping } = useFieldMappingComputed()
const statusComputed = useStatusComputed()
const priorityComputed = usePriorityComputed()
const impactComputed = useImpactComputed()
const urgencyComputed = useUrgencyComputed()
const { locationOptions } = useLocationComputed()
const { departmentOptions } = useDepartmentComputed()

// Use notifications
const { errorNotification } = useNotifications()

// Inject contexts
const formRulesContext = inject('formRulesContext', {
  fieldRulesState: {},
  updatedResource: {},
  unTouchedResource: {},
  showEditFormModal: false,
  hasTicketFormRules: false,
  hasServiceCatalogFormRules: false,
  serviceCatalogFormFields: [],
  customScripts: {},
  formRules: {},
  allAvailableFormRules: [],
  applyFormRules: () => {},
  handleHideEditFormModal: () => {},
  handleShowEditFormModal: () => {},
  executeFormRules: () => {},
  isFormRuleQualified: () => {},
  setInitState: () => {},
  setServiceCatalogFormFieldsForDetails: () => {},
  fetchServiceCatalogFormRules: () => {},
  getFormRules: () => {},
  handleRemoveExecutedScript: () => {},
  handleRemoveValueProperyFieldRulesState: () => {},
})

const formScriptContext = inject('formScriptContext', {
  form: null,
})

const flotoFormContext = inject('flotoFormContext', {
  form: null,
})

// Reactive state
const formRef = ref(null)

// In Vue 2, buildDefaultData ran in created() so the form was rendered by mounted()
// and formRef was available for setForm(). In Vue 3, the form renders after loading
// becomes false (inside a Transition), so formRef may not exist at mount time.
// Watch formRef to call setForm as soon as the form actually renders.
watch(formRef, (newVal) => {
  if (
    newVal &&
    !props.disabled &&
    props.withSubmit &&
    (formScriptContext || {}).form &&
    (formScriptContext || {}).form.setForm
  ) {
    ;(formScriptContext || {}).form.setForm(newVal)
  }
})

const loading = ref(props.applyFormRules)
const formData = ref(Object.assign({}, props.modelValue || props.value))
const renderCount = ref(1)
const dynamicFieldOptionsMap = ref({})
const requesterDetails = ref({})
const updatedMandatorySystemFields = ref([])
const openPopover = ref(undefined)

const formValue = computed({
  get() {
    // Always use formData for immediate UI updates
    return formData.value
  },
  set(value) {
    // Always update local state immediately for responsive UI
    formData.value = { ...formData.value, ...value }

    // For withSubmit: false, also emit to parent
    if (!props.withSubmit) {
      emit('change', value)
      emit('update:modelValue', value)
    }
  },
})

// Provided instead of a :form-value prop, which changed on every keystroke and re-rendered every field.
provide('formConsumerFormValue', formValue)
// Fields inside a section never received the form value; keep giving them an empty one.
const sectionFormValue = {}

const listeners = computed(() => {
  return Omit(attrs, [
    'update:modelValue',
    'update-value',
    'templateSelected',
    'requesterSelected',
    'change',
  ])
})

const fieldRulesState = computed(() => {
  const state = (formRulesContext || {}).fieldRulesState || {}
  return state
})

const formRulesUserTypeFilter = computed(() => {
  if (!loggedIn.value) {
    return [userTypeMap['all'], userTypeMap['requester']]
  }
  if (isPortalLogin.value) {
    return [userTypeMap['all'], userTypeMap['requester'], userTypeMap['logged_in_user']]
  }
  return [userTypeMap['all'], userTypeMap['technician'], userTypeMap['logged_in_user']]
})

const searchVisibleIds = computed(() => {
  if (!props.searchQuery.trim()) return null
  const ids = new Set()
  filterFieldsByTitle(
    [...props.formFields, ...(props.additionalCustomFormFields || [])],
    props.searchQuery
  ).forEach((field) => {
    ids.add(field.id)
    ;(field.fields || []).forEach((child) => ids.add(child.id))
  })
  return ids
})
const isSearchHidden = (field) =>
  Boolean(searchVisibleIds.value) && !searchVisibleIds.value.has(field.id)
// A group heading goes with its fields, so a search leaves no empty section behind.
const allSearchHidden = (fields) => Boolean(searchVisibleIds.value) && fields.every(isSearchHidden)

const availableFormField = computed(() => {
  if (
    (props.additionalCustomFormFields || []).length > 0 &&
    [constants.REQUEST, constants.SERVICE_CATALOG].indexOf(props.moduleName) >= 0
  ) {
    const additionalCustomFieldIds = props.additionalCustomFormFields.map((i) => i.id)
    return props.formFields.filter((f) => additionalCustomFieldIds.indexOf(f.id) === -1)
  }
  return props.formFields
})

// Watchers
// watch(
//   () => props.formFields,
//   (newValue, prevValue) => {
//     if (!IsEqual(newValue, prevValue) && props.avoidDefaultValue === false) {
//       nextTick(() => buildDefaultData());
//     }
//   },
//   { deep: true, immediate: true }
// );

// Watch for changes in modelValue/value props to update formData
// This syncs local state with parent props for both withSubmit modes
watch(
  () => props.modelValue || props.value,
  (newValue) => {
    if (newValue) {
      // Update internal state to sync with parent
      formData.value = {
        ...formData.value,
        ...newValue,
      }
    }
  },
  { deep: true, immediate: true }
)
watch(
  () => props.formFields,
  (newValue, prevValue) => {
    if (!IsEqual(newValue, prevValue)) {
      if (props.avoidDefaultValue === false) {
        nextTick(() => buildDefaultData())
      } else if (newValue.length > 0) {
        // Fix: Re-run form load rules if fields arrive later (common in Edit mode)
        nextTick(() => handleFormLoad())
      }
    }
  },
  { deep: true, immediate: true }
)
// Methods
const bindEvents = () => {
  document.addEventListener('focusin', focusHandler)
}

const unbindEvents = () => {
  document.removeEventListener('focusin', focusHandler)
}

const focusHandler = (e) => {
  const targetElement = e.target
  const fieldElement = targetElement.closest('div[data-guid]')
  if (fieldElement) {
    const id = fieldElement.getAttribute('data-guid')
    // if (formHelper) {
    //   formHelper.broadcastPopoverOpen(id)
    // }
    Bus.emit('app:popover:broadcast:open', id)
  }
}

const handleRemoveExexutedScript = (script) => {
  formRulesContext.handleRemoveExecutedScript(script)
}

const setReqeusterDetails = () => {
  if (
    isPortalLogin.value &&
    !formValue.value.requesterId &&
    formValue.value.requester &&
    !Object.keys(requesterDetails.value).length
  ) {
    if ((user.value || {}).name === formValue.value.requester) {
      requesterDetails.value = user.value
      emit('requester-details', user.value)
      emit('requesterSelected', user.value)
      handleFormLoad()
      return
    }
    api
      .get(
        `${isPortalLogin.value ? '/cportal' : ''}/requester/byemail/${formValue.value.requester}`,
        {
          notify: false,
        }
      )
      .then((data) => {
        requesterDetails.value = data
        emit('requester-details', data)
        handleFormLoad()
      })
  } else if (formValue.value.requesterId && !Object.keys(requesterDetails.value).length) {
    getGlobalUserApi(formValue.value.requesterId, { archived: true }).then((data) => {
      requesterDetails.value = data
      emit('requester-details', data)
      emit('requesterSelected', data)
      handleFormLoad()
    })
  } else {
    handleFormLoad()
  }
}

const buildDefaultData = () => {
  // Start with existing data from props
  const defaultData = {}
  flattenFields(props.formFields).forEach((f) => {
    if (f.defaultValue !== undefined) {
      const defaultValue = formValue.value[f.isSystemField ? f.paramName : f.id] || f.defaultValue
      if (f.inputType === 'datetime' && f.defaultValue === constants.CURRENT_DATE_VALUE) {
        defaultData[f.id] = Moment().valueOf()
      } else if (f.inputType === 'richtextarea') {
        defaultData[f.isSystemField ? f.paramName : f.id] = defaultValue
        nextTick(() => {
          Bus.emit('app:form:richtextarea:rerender', f.isSystemField ? f.paramName : f.id)
        })
      } else {
        defaultData[f.isSystemField ? f.paramName : f.id] = defaultValue
      }
    }
    if (f.isSystemField && f.inputType === 'known_error') {
      defaultData[f.paramName] = 'false'
    } else if (f.inputType === 'slider' && f.minValue) {
      defaultData[f.isSystemField ? f.paramName : f.id] = f.minValue
    }
  })
  formValue.value = defaultData
  loading.value = false
  setTimeout(() => {
    setReqeusterDetails()
  })
}

const handleTemplateSelected = (template) => {
  if (template) {
    nextTick(() => {
      const visibleFormFields = flattenFields(props.formFields).map((f) =>
        f.isSystemField ? f.paramName : f.id
      )
      const templateData = {
        ...template,
        ...(template.fieldValueDetails || {}),
      }
      formValue.value = {
        ...formValue.value,
        templateId: template.id,
        ...Pick(templateData, visibleFormFields),
        knownError: String(template.knownError),
      }
      renderCount.value = renderCount.value + 1
      emit('templateSelected', formValue.value)
    })
  } else {
    nextTick(() => {
      if (props.avoidDefaultValue === false) {
        buildDefaultData()
      } else {
        formValue.value = {}
      }
      renderCount.value = renderCount.value + 1
      emit('templateSelected', {})
    })
  }
}

const handleRequesterIdSelected = (data) => {
  requesterDetails.value = data
  if (props.allowFieldMapping) {
    handleApplyFieldMapping(data)
  }
  emit('requesterIdSelected', data)
}

const handleRequesterSelected = (data = {}, formLoadEvent) => {
  requesterDetails.value = data
  if (Object.keys(data).length) {
    formValue.value = {
      ...formValue.value,
      requesterId: data.id,
      requester: data.name,
    }
  } else {
    formValue.value = {
      ...formValue.value,
      requesterId: undefined,
    }
  }
  nextTick(() => {
    if (formLoadEvent) {
      handleFormLoad()
    }
  })
  if (props.allowFieldMapping) {
    handleApplyFieldMapping(data)
  }
  emit('requesterSelected', data)
}

// Maps a system field paramName / custom hierarchy fieldReferenceType to the
// store tree that backs it. Used to drop archived (no-longer-selectable) values
// during requester field mapping — see filterArchivedHierarchyValue below.
const getHierarchyTree = (treeType) => {
  if (treeType === 'location') {
    return locationOptions.value || []
  }
  if (treeType === 'department') {
    return departmentOptions.value || []
  }
  return []
}

// When a requester is mapped onto the ticket, its location/department/category
// may point to an archived record. The picker can't render an archived option,
// so the field shows blank — yet the stale id would still reach the submit
// payload. Validate the mapped value against the live (non-archived) options of
// the backing tree and drop it when it isn't selectable. Returns
// `{ skip, value }`: skip=true means do not map this value at all.
//   - single value : skip when the id is not an available option
//   - array value  : keep only available ids; skip when none remain
// If the tree hasn't loaded yet (empty), the value passes through unchanged so a
// valid value is never wrongly dropped.
const filterArchivedHierarchyValue = (treeType, userValue) => {
  if (
    !treeType ||
    userValue === undefined ||
    userValue === null ||
    userValue === '' ||
    (Array.isArray(userValue) && !userValue.length)
  ) {
    return { skip: false, value: userValue }
  }
  const flattened = flattenRecursive(getHierarchyTree(treeType))
  if (!flattened.length) {
    // Tree not loaded — don't risk dropping a value we can't yet validate.
    return { skip: false, value: userValue }
  }
  const availableIds = flattened.filter((o) => !o.archived).map((o) => o.id)
  if (Array.isArray(userValue)) {
    const filtered = userValue.filter((id) => availableIds.indexOf(id) >= 0)
    return { skip: filtered.length === 0, value: filtered }
  }
  return { skip: availableIds.indexOf(userValue) === -1, value: userValue }
}

// System field paramName → hierarchy tree type, for the values that the
// requester field-mapping UI can target (location/department).
const SYSTEM_HIERARCHY_TREE_MAP = {
  locationId: 'location',
  departmentId: 'department',
}

const handleApplyFieldMapping = (data = {}) => {
  const requester = {
    ...data,
    managerId: data.managerName,
    managerNameFromFieldReferenceType: data.managerId,
  }
  const mapping =
    props.moduleName === constants.SERVICE_CATALOG
      ? (props.serviceCatalogFieldMapping || []).mapping || []
      : (requestFieldMapping.value || {}).mapping || []
  if (
    [constants.REQUEST, constants.SERVICE_CATALOG].indexOf(props.moduleName) >= 0 &&
    mapping.length > 0
  ) {
    const systemFieldValue = {}
    const customFieldValue = {}
    const updatedRequestFieldForFormRules = {}
    const availableFields = flattenFields(props.formFields)
    mapping.forEach((item) => {
      const isCustomField = /^\d+$/.test(item.value)
      const currentField = isCustomField
        ? availableFields.find((f) => f.id === +item.value) || {}
        : {}
      let userValue = /^\d+$/.test(item.key)
        ? (requester.fieldValueDetails || {})[+item.key]
        : (requester || {})[item.key]

      // Drop archived/unavailable hierarchy values so only currently selectable
      // options reach the form (and the payload). Only system location/
      // department fields are validated — custom fields are not supported in
      // requester field mapping.
      const treeType = isCustomField ? undefined : SYSTEM_HIERARCHY_TREE_MAP[item.value]
      const { skip, value: validatedValue } = filterArchivedHierarchyValue(treeType, userValue)
      if (skip) {
        return
      }
      userValue = validatedValue

      if (isCustomField) {
        // A requester-referenced custom field auto-fills with the selected requester's
        // manager — a single id. A multi-select requester field instead holds the array
        // of values saved on the user's profile (userValue); overwriting it with the
        // scalar manager id drops the mapped values and leaves the field blank (TFS-50968).
        if (
          currentField.fieldReferenceType === 'requester' &&
          currentField.inputType !== 'multiSelectDropdown'
        ) {
          customFieldValue[+item.value] = requester.managerNameFromFieldReferenceType
        } else if (currentField.inputType === 'richtextarea') {
          customFieldValue[+item.value] = userValue
          nextTick(() => {
            // if (formHelper) {
            //   formHelper.rerenderRichTextArea(currentField.id);
            // }
            Bus.emit('app:form:richtextarea:rerender', currentField.id)
          })
        } else {
          customFieldValue[+item.value] = userValue
        }
      } else {
        if (item.value === 'companyId') {
          systemFieldValue[item.value] = Array.isArray(userValue) ? userValue[0] : userValue
        } else {
          systemFieldValue[item.value] = userValue
        }
      }
      if (userValue) {
        const itemValue = /^\d+$/.test(item.value) ? +item.value : item.value
        if (Array.isArray(userValue)) {
          if (userValue.length) {
            updatedRequestFieldForFormRules[itemValue] = userValue
          }
        } else {
          updatedRequestFieldForFormRules[itemValue] = userValue
        }
      }
    })

    nextTick(() => {
      const formValueData = {
        ...formValue.value,
        ...systemFieldValue,
        fieldValueDetails: {
          ...(formValue.value.fieldValueDetails || {}),
          ...customFieldValue,
        },
        // spred custom fields
        ...customFieldValue,
        ...(Object.keys(data).length
          ? {
              requesterId: data.id,
              requester: data.name,
            }
          : {
              requesterId: undefined,
            }),
      }
      formValue.value = formValueData
      if (Object.keys(updatedRequestFieldForFormRules).length) {
        const isFormRuleQualifiedWithThisChange = formRulesContext.isFormRuleQualified({
          executionTypes: [
            executionTypeMap['create_and_edit'],
            ...(formValue.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
          ],
          userTypes: formRulesUserTypeFilter.value,
          eventType: eventTypeMap['change'],
          triggerFields: Object.keys(updatedRequestFieldForFormRules),
          requesterDetails: requesterDetails.value,
        })
        if (isFormRuleQualifiedWithThisChange) {
          setTimeout(() => {
            handleFieldBlur(updatedRequestFieldForFormRules)
          }, 1000)
        }
      }
      nextTick(() => {
        if (!requester && props.avoidDefaultValue === false) {
          buildDefaultData()
        }
      })
    })
  }
}

const apiFieldUpdateFn = (field) => {
  let requestData = transformTicketForServer(formValue.value)
  if (attrs['external-data']) {
    requestData = {
      ...requestData,
      ...(attrs['external-data'] || {}),
    }
  }
  return getRequestDataFromAPIFieldApi(requestData, field.id)
    .then((data) => {
      const availableFields = flattenFields(props.formFields)
      const availableFieldIds = [...(availableFields.map((f) => f.id) || []), 'requester']
      Object.keys(data).forEach((paramName) => {
        if (/^\d+$/.test(paramName)) {
          data[paramName] = availableFieldIds.indexOf(+paramName) >= 0 ? data[paramName] : undefined
        }
      })
      const dynamicFieldIds = availableFields.filter((f) => f.type === 'dynamic').map((f) => f.id)
      const dynamicFieldOptionsMapData = {}
      dynamicFieldIds.forEach((fieldId) => {
        if (data[fieldId]) {
          dynamicFieldOptionsMapData[fieldId] = data[fieldId]
          data[fieldId] = undefined
        }
      })
      const resourceData = Pick(data, getFieldIds(availableFields) || [])
      formValue.value = {
        ...formValue.value,
        ...resourceData,
      }
      dynamicFieldOptionsMap.value = dynamicFieldOptionsMapData
      if (data.apiSuccess) {
        successToast(data.apiResponseMessage ? data.apiResponseMessage : t('operation_completed'))
      } else {
        errorToast(data.apiResponseMessage ? data.apiResponseMessage : t('operation_fail'))
      }
      renderCount.value = renderCount.value + 1
    })
    .catch(() => {
      errorToast(t('operation_fail'))
    })
}

const handleSetFieldDefaultValue = (paramName, value) => {
  if (fieldRulesState.value[paramName] && fieldRulesState.value[paramName].isDirty) {
    return
  }

  // Fix: Actually update the form value with the default value
  formValue.value = {
    ...formValue.value,
    [paramName]: value,
  }

  // Prevent duplicate entries
  if (!updatedMandatorySystemFields.value.includes(paramName)) {
    updatedMandatorySystemFields.value = [...updatedMandatorySystemFields.value, paramName]
  }

  const fields = props.formFields.filter(
    (f) => mandatorySystemFieldParamNames.indexOf(f.paramName) >= 0
  )
  if (fields.length === updatedMandatorySystemFields.value.length) {
    setTimeout(() => {
      setReqeusterDetails()
    }, 100)
  }
}

const handleFormLoad = () => {
  if (!props.applyFormRules) {
    return
  }
  if (props.handleFieldBlurExternalFn) {
    return
  }
  if (
    props.moduleName === constants.REQUEST &&
    loggedIn.value &&
    !Object.keys(formValue.value).length
  ) {
    return
  }
  formRulesContext
    .executeFormRules(formValue.value, {
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formValue.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['load'],
      requesterDetails: requesterDetails.value,
    })
    .then(() => {
      formValue.value = formRulesContext.updatedResource
      loading.value = false
    })
}

const handleFieldBlurExternal = (change) => {
  handleFieldBlur(change)
}

const handleFieldBlur = (change) => {
  if (!props.applyFormRules) {
    return
  }
  if (props.handleFieldBlurExternalFn) {
    props.handleFieldBlurExternalFn(change)
    return
  }
  // Only execute form rules for 'change' event type, not all form rules
  formRulesContext
    .executeFormRules(formValue.value, {
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formValue.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['change'], // Only execute 'change' event rules
      triggerFields: Object.keys(change),
      requesterDetails: requesterDetails.value,
    })
    .then(() => {
      // Apply field rules state values to form value
      formValue.value = formRulesContext.updatedResource
      loading.value = false
    })
}

const submit = () => {
  if (props.withSubmit) {
    formRef.value?.submit()
  }
}

const handleSubmit = async () => {
  if (
    props.applyFormRules &&
    formRulesContext.isFormRuleQualified({
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formValue.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['submit'],
      requesterDetails: requesterDetails.value,
    })
  ) {
    formRulesContext.executeFormRules(formValue.value, {
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formValue.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['submit'],
      requesterDetails: requesterDetails.value,
    })
    const formDataValue = formRulesContext.updatedResource
    const fieldRulesStateValue = formRulesContext.fieldRulesState
    const overridedFieldValue = {}
    Object.keys(fieldRulesStateValue).map((key) => {
      const fieldKey = /^\d+$/.test(key) ? +key : key
      if (fieldRulesStateValue[fieldKey] && 'setValue' in fieldRulesStateValue[fieldKey]) {
        let finalValue = fieldRulesStateValue[fieldKey].setValue
        // check for system field
        if (/^\d+$/.test(key) === false) {
          // set value for system field from custom field action.
          if (
            typeof fieldRulesStateValue[fieldKey].setValue === 'string' &&
            /^\d+$/.test(fieldRulesStateValue[fieldKey].setValue)
          ) {
            if (Object.keys(formDataValue).indexOf(fieldRulesStateValue[fieldKey].setValue) >= 0) {
              finalValue = formDataValue[fieldRulesStateValue[fieldKey].setValue]
              // special condition for numeric task system fields (literal values)
            } else if (fieldKey === 'duration' || fieldKey === 'completion') {
              finalValue = fieldRulesStateValue[fieldKey].setValue
            } else {
              finalValue = 0
            }
          } else {
            finalValue = fieldRulesStateValue[fieldKey].setValue
          }
        }
        overridedFieldValue[fieldKey] =
          fieldValueParamName.indexOf(fieldRulesStateValue[fieldKey].setValue) >= 0
            ? ReferencedSystemFieldValue(
                fieldRulesStateValue[fieldKey].setValue,
                formDataValue,
                requesterDetails.value
              )
            : finalValue
        // Imp 36607: "Append Tags to Existing Tags" — on submit, union the configured
        // tags with the tags currently on the form instead of replacing them. Gated on
        // the tags field (AC #6). Idempotent with the merge in qualification-execution.
        if (
          fieldKey === 'tags' &&
          fieldRulesStateValue[fieldKey].appendTags === true &&
          Array.isArray(overridedFieldValue[fieldKey])
        ) {
          const existingTags = Array.isArray(formDataValue[fieldKey]) ? formDataValue[fieldKey] : []
          overridedFieldValue[fieldKey] = [
            ...new Set([...existingTags, ...overridedFieldValue[fieldKey]]),
          ]
        }
      }
      if (fieldRulesStateValue[fieldKey] && 'clearValue' in fieldRulesStateValue[fieldKey]) {
        overridedFieldValue[fieldKey] = fieldRulesStateValue[fieldKey].clearValue
      }
    })
    // Set Value → Requester stores an id; REQUEST needs requester NAME + requesterId (Bug 41973).
    // Gated so unrelated submits keep emitting synchronously (no await reached).
    if (fieldRulesStateValue.requester && 'setValue' in fieldRulesStateValue.requester) {
      await applyRequesterSetValueOverride({
        moduleName: props.moduleName,
        fieldRulesState: fieldRulesStateValue,
        requesterDetails: requesterDetails.value,
        overridedFieldValue,
        isPortalLogin: isPortalLogin.value,
        allowRequesterOnBehalf: allowRequesterToCreateIncidentBehalfOfOtherRequester.value,
      })
    }
    if (fieldRulesStateValue.executableCustomScripts) {
      const runCustomScripts = (fieldRulesStateValue.executableCustomScripts || []).filter((e) => e)
      if (!props.disabled && runCustomScripts.length) {
        return Promise.all(
          runCustomScripts.map((script) => {
            handleRemoveExexutedScript(script)
            return scriptEvaluator(script, {
              MS: formScriptContext.form, // Use formHelper instead of formScriptContext.form
              FORMDATA: formValue.value,
            })
          })
        ).then(() => {
          if (formScriptContext.form && !formScriptContext.form.canSubmit()) {
            // Handle error notification
            const abortMessage = formScriptContext.form.getAbortMessage() || 'Failed to submit form'
            errorNotification({
              message: 'Error',
              description: abortMessage || 'Failed to submit form',
            })
            formScriptContext.form.resetAbort()
          } else {
            const excludedKeys = formScriptContext.form?.getExcludedPayloadKeys?.() || []
            const payload = { ...formDataValue, ...overridedFieldValue }
            excludedKeys.forEach((key) => delete payload[key])
            emit('submit', payload, fieldRulesStateValue || {})
          }
        })
      }
    }
    emit(
      'submit',
      {
        ...formDataValue,
        ...overridedFieldValue,
      },
      fieldRulesStateValue || {}
    )
  } else {
    emit('submit', formValue.value, fieldRulesState.value || {})
  }
}

const handleUpdate = (value, isDelay, paramName) => {
  if (props.disabled && props.applyFormRules) {
    return
  }
  // isDelay arg for form rules setValue emitter
  if (isDelay) {
    setTimeout(() => {
      const updatedValue = {
        ...formValue.value,
        ...(fieldValueParamName.indexOf(value[paramName]) >= 0
          ? {
              [paramName]: ReferencedSystemFieldValue(
                value[paramName],
                formData.value,
                requesterDetails.value
              ),
            }
          : value),
      }

      // Update formValue (which will handle withSubmit logic internally)
      formValue.value = updatedValue

      // delete setValue and clearValue fron fieldRulesState after set value
      if (formRulesContext.handleRemoveValueProperyFieldRulesState) {
        formRulesContext.handleRemoveValueProperyFieldRulesState(paramName)
      }
      if (paramName === 'requester') {
        // if (formHelper) {
        //   formHelper.broadcastRequesterEmailBlur(paramName);
        // }
        Bus.emit('app:form:reqeusteremail:blur', paramName)
      }
      // if (formHelper) {
      //   formHelper.rerenderRichTextArea(paramName);
      // }
      Bus.emit('app:form:richtextarea:rerender', paramName)
    }, 200)
  } else {
    // for regular update
    formValue.value = {
      ...formValue.value,
      ...value,
    }
  }
  // emit specific field value if required in form
  if ('startDate' in value) {
    emit('startDate-update', value)
  }
  if ('endDate' in value) {
    emit('endDate-update', value)
  }
}

// Lifecycle
onMounted(() => {
  if (props.avoidDefaultValue === false) {
    buildDefaultData()
  }
  if (props.avoidDefaultValue === true) {
    loading.value = false
    setTimeout(() => {
      setReqeusterDetails()
    })
  }
  if (props.focusEventBrodcast) {
    const onOpenPopover = (id) => {
      Bus.emit('app:popover:broadcast:open', id)
    }
    Bus.on('app:single:dropdown:open', onOpenPopover)

    const onClosePopover = (id) => {
      Bus.emit('app:popover:broadcast:close', id)
    }
    Bus.on('app:single:dropdown:close', onClosePopover)

    bindEvents()
  }

  if (props.focusEventBrodcast) {
    const formElements = document.querySelector('#ticket-form div[data-guid] :nth-child(2)')
    if (formElements) {
      const id = formElements.getAttribute('data-guid')
      const inputField = formElements.querySelector('input')
      if (inputField !== null && inputField.getAttribute('id') === id) {
        inputField.focus()
      }
      // if (formHelper) {
      //   formHelper.broadcastSingleDropdownOpen(id);
      // }
      Bus.emit('app:popover:broadcast:open', id)
    }
  }
  if (!props.disabled) {
    if (!props.withSubmit && flotoFormContext) {
      if ((formScriptContext || {}).form && (formScriptContext || {}).form.setForm) {
        ;(formScriptContext || {}).form.setForm(flotoFormContext.form)
      }
    }
  }
  emit('form-consumer-mounted')
})

onUnmounted(() => {
  if (props.focusEventBrodcast) {
    unbindEvents()
  }
})

// Expose methods for parent components
defineExpose({
  submit,
  handleSubmit,
  handleRequesterSelected,
  formValue,
  formRef,
  fieldRulesState,
})
</script>

<style lang="less" scoped>
.actions {
  display: flex;
  padding: 16px 0;
  justify-content: flex-end;
  align-items: center;

  border-top: 1px solid var(--border-color);
}
:deep(.ant-row) {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
}
:deep(.single-control) {
  width: 100%;
}
</style>
