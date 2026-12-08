<template>
  <!-- items-stretch (flex default) lets the remove-icon column match the row height so items-center can vertically align the icon with the inputs -->
  <div class="!flex action-input-row">
    <MRow :gutter="16" class="flex-1 pr-2 items-start">
      <MCol class="flex-no-grow" :size="actionSize">
        <FlotoFormItem
          rules="required"
          :model-value="formData.action"
          :label="`${showLabels ? tc('action') : ''}`"
          :validation-label="tc('action')"
          :vid="`${guid}-action`"
        >
          <FlotoDropdownPicker
            v-model="formData.action"
            as-input
            searchable
            class="w-full"
            :placeholder="tc('select')"
            :options="actionOptionsComputed"
            show-search
            @update:model-value="handleActionChange"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.action" class="flex-no-grow" v-bind="{ size: valueSize }">
        <MRow
          v-if="
            [
              'set_value',
              'clear_value',
              'show_options',
              'hide_options',
              'run_custom_script',
              'filter_data',
            ].indexOf(formData.action) >= 0
          "
          :gutter="16"
          class="items-start"
        >
          <MCol v-if="formData.action !== 'run_custom_script'" :size="6">
            <FlotoFormItem
              rules="required"
              :model-value="formData.fieldId"
              :label="showLabels ? tc('field') : ''"
              :validation-label="tc('field')"
              :vid="`${guid}-field`"
            >
              <ActionFieldDropdown
                v-model="formData.fieldId"
                :action-keys="supportedActionFields"
                :action="formData.action"
                :form-fields="formFields"
                :multiple="['clear_value'].indexOf(formData.action) >= 0"
                v-bind="$attrs"
                :module-name="moduleName"
                @change="handleFieldDropdownChange"
              />
            </FlotoFormItem>
            <!-- Imp 36607: append vs replace tags, only when the Set Value target is the Tags
                 field. Lives in the field column so it stays pinned under the Tag select
                 regardless of how tall the value picker grows (input/error/pills states). -->
            <MCheckbox
              v-if="isTagsTargetSelected"
              :id="`${guid}-append-checkbox`"
              v-model:checked="formData.appendTags"
              class="mt-2"
            >
              {{ t('append_to_existing_tags') }}
            </MCheckbox>
          </MCol>
          <MCol
            v-if="
              formData.fieldId &&
              ['set_value', 'show_options', 'hide_options'].indexOf(formData.action) >= 0
            "
            :size="6"
          >
            <ActionFieldValueDropdown
              v-model="formData"
              :form-fields="formFields"
              :field-id="formData.fieldId"
              :default-data="{
                action: formData.action,
                fieldId: formData.fieldId,
              }"
              :qualification-options="qualificationOptions"
              :multiple="['show_options', 'hide_options'].indexOf(formData.action) >= 0"
              v-bind="$attrs"
              :module-name="moduleName"
            />
          </MCol>
          <MCol v-if="['run_custom_script'].indexOf(formData.action) >= 0" :size="6">
            <FlotoDropdownPicker
              v-model="formData.fieldValue"
              as-input
              allow-clear
              :options="scriptOptions"
            />
          </MCol>
          <MCol v-if="['filter_data'].indexOf(formData.action) >= 0 && formData.fieldId" :size="6">
            <ActionfilterDataInput
              :model-value="formData.fieldValue || {}"
              @update:model-value="handleDataFilterChange"
              :form-fields="formFields"
              :field-id="formData.fieldId"
              :default-data="{
                action: formData.action,
                fieldId: formData.fieldId,
              }"
              v-bind="$attrs"
              :module-name="moduleName"
            />
          </MCol>
        </MRow>
        <FlotoFormItem
          v-else
          rules="required"
          :model-value="formData.value"
          :label="showLabels ? tc('value') : ''"
          :validation-label="tc('value')"
          :vid="`${guid}-value`"
        >
          <ActionValueDropdown
            v-model="formData.value"
            :form-fields="formFields"
            :action-keys="actionKeys"
            :action-input-tab-keys="actionInputTabKeys"
            :action="formData.action"
            v-bind="$attrs"
            :module-name="moduleName"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow
      :gutter="16"
      class="justify-end items-center relative"
      :style="showLabels ? { top: '25px', marginTop: '-25px' } : {}"
    >
      <MCol class="flex-no-grow !flex items-center" auto-size>
        <slot name="actions" />
        <MTooltip placement="bottomRight">
          <template v-slot:trigger>
            <a class="text-secondary-red remove-action" @click="$emit('remove')">
              <MIcon class="mx-2" name="times-circle" size="lg" />
            </a>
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
import Constants from '@constants'
import CloneDeep from 'lodash/cloneDeep'
import { generateId } from '@utils/id'
import { searchCustomScriptApi } from '@modules/form/custom-script-api'
import {
  actionOptions,
  mandatorySystemFieldParamNames,
  ignoreSetValueFiledParamNames,
  hideOnlyFormRuleTabs,
} from '@data/form-rules'
import ActionValueDropdown from './action-value-dropdown.vue'
import ActionFieldDropdown from './action-field-dropdown.vue'
import ActionFieldValueDropdown from './action-field-value-dropdown.vue'
import ActionfilterDataInput from './action-filter-data-input.vue'

defineOptions({ name: 'FormRulesActionInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  ruleData: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: { type: String, default: undefined },
  actionKeys: { type: Array, required: true },
  tabKeys: {
    type: Array,
    default() {
      return []
    },
  },
  showLabels: { type: Boolean, required: true },
  actionSize: { type: Number, default: 4 },
  valueSize: { type: Number, default: 8 },
  parentId: { type: Number, default: undefined },
  selectedActionList: {
    type: Array,
    default() {
      return []
    },
  },
  formFields: {
    type: Array,
    default() {
      return []
    },
  },
  qualificationOptions: { type: Array, required: true },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const { t, tc } = useI18n()
const guid = generateId()
const scriptOptions = ref([])
const formData = ref(CloneDeep(props.modelValue))

// Tabs exist only on the detail view, so tab targets need a load rule that runs on edit
// (On Edit, or On Create and Edit — the create form simply has no tabs to act on).
const supportsTabTargets = computed(
  () =>
    props.ruleData.formRuleEvent === 'on_form_load' &&
    ['on_update', 'on_create_and_update'].indexOf(props.ruleData.formRuleExecutionOn) >= 0 &&
    ['disable', 'hide'].indexOf(formData.value.action) >= 0
)

const eligibleTabKeys = computed(() =>
  formData.value.action === 'disable'
    ? props.tabKeys.filter((t) => hideOnlyFormRuleTabs.indexOf(t.key) === -1)
    : props.tabKeys
)

const actionInputTabKeys = computed(() => (supportsTabTargets.value ? eligibleTabKeys.value : []))

const actionOptionsComputed = computed(() => {
  let options = actionOptions()
  options = options.map((o) => ({
    ...o,
    disabled: props.selectedActionList.indexOf(o.key) >= 0 && o.type === 'attribute',
  }))
  if (props.ruleData.formRuleEvent === 'on_form_submit') {
    options = options.filter((o) => o.type === 'value' || o.type === 'script')
  }
  if ([Constants.TASK, Constants.ASSET].indexOf(props.moduleName) >= 0) {
    options = options.filter((o) => o.type !== 'filter_data')
  }
  return options
})

// Imp 36607: the append checkbox is shown only for Set Value → Tags system field.
// The tags system field's action key/paramName is 'tags' (systemFieldMap.tags).
const isTagsTargetSelected = computed(() => {
  if (formData.value.action !== 'set_value' || !formData.value.fieldId) {
    return false
  }
  const selected = (props.formFields || []).find(
    (f) => (f.isSystemField ? f.paramName : `${f.id}`) === `${formData.value.fieldId}`
  )
  return (selected?.paramName ?? formData.value.fieldId) === 'tags'
})

const supportedActionFields = computed(() => {
  if (formData.value.action === 'clear_value') {
    return props.actionKeys.filter((a) => mandatorySystemFieldParamNames.indexOf(a.key) === -1)
  }
  if (
    ignoreSetValueFiledParamNames(props.moduleName).length &&
    formData.value.action === 'set_value'
  ) {
    return props.actionKeys.filter(
      (a) => ignoreSetValueFiledParamNames(props.moduleName).indexOf(a.key) === -1
    )
  }
  return props.actionKeys
})

watch(
  formData,
  (newValue) => {
    emit('update:modelValue', newValue)
  },
  { deep: true }
)

const handleDataFilterChange = (change) => {
  formData.value = {
    ...formData.value,
    fieldValue: change,
  }
}

const fetchAllScriptOptions = () => {
  searchCustomScriptApi({}, 1000, 0)
    .then(
      (data) =>
        (scriptOptions.value = data.items.map((i) => ({
          text: i.name,
          key: i.id,
        })))
    )
    .catch(() => {})
}

const handleActionChange = () => {
  formData.value = {
    ...formData.value,
    fieldId: null,
    fieldValue: null,
    setFieldActionType: undefined,
    value: [],
    // Imp 36607: reset appendTags when the action changes (only tags Set Value uses it).
    appendTags: false,
  }
}

const handleFieldDropdownChange = () => {
  formData.value = {
    ...formData.value,
    fieldValue: null,
    // Imp 36607: clear appendTags when the target field changes away from tags.
    appendTags: false,
    ...(formData.value.action === 'set_value'
      ? {
          setFieldActionType: 'to',
        }
      : {}),
  }
}

// created() logic
fetchAllScriptOptions()
</script>

<style lang="less" scoped>
.action-input-row {
  // Own form items only — nested child components (action-field-value-dropdown)
  // collapse their padding themselves so this doesn't leak into e.g. filter_data.
  .@{ant-prefix}-form-item {
    padding-bottom: 0 !important;
    margin-bottom: 0 !important;
  }
}
</style>
