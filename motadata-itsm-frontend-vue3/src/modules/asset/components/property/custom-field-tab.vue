<template>
  <div class="w-full">
    <FlotoForm ref="formRef" @submit="handleSubmitFn">
      <MCol
        :size="12"
        :class="bordered ? 'rounded border border-solid border-neutral-lighter p-4' : ''"
      >
        <MRow :gutter="0">
          <!-- v-if on the col, not the button: a full-width col with a left
               margin overflows its row and gives the host a horizontal scrollbar. -->
          <MCol
            v-if="withActions && customFieldsDisabled && !isApproval"
            :size="12"
            class="!flex justify-end mb-2 p-0"
          >
            <MButton
              variant="transparent"
              class="small-icon-button m-2"
              @click="handleEditCustomField"
            >
              <MIcon name="pencil" />
            </MButton>
          </MCol>
          <MCol>
            <component :is="applyFormRules ? FormHelperProvider : 'div'">
              <FormConsumer
                v-if="customFieldsForAll.length"
                ref="formConsumerRef"
                :disabled="customFieldsDisabled"
                :module-name="customFieldAttributesModuleName(moduleName)"
                :apply-form-rules="applyFormRules"
                :model-value="allfieldValueDetails"
                :form-fields="customFieldsForAll"
                :avoid-default-value="Boolean(asset.id)"
                :with-submit="false"
                :focus-event-brodcast="false"
                @change="handleFieldValueChange"
                @submit="handleFormConsumerSubmitFn"
              />
            </component>
            <MDivider v-if="customFieldsForAll.length > 0 && hasTypeFields" />
          </MCol>
        </MRow>
        <div v-if="assetTypeId">
          <div v-for="(assetTypeField, idx) in typeBlocks" :key="assetTypeField.id">
            <template v-if="(customFieldForAssetType[assetTypeField.id] || []).length">
              <MDivider v-if="idx > 0" dashed />
              <!-- The hook lets the detail sidebar/modal restyle this as a
                   section caption (detail-v2-sidebar-panel.less). -->
              <div class="custom-field-group-caption mx-2 text-primary md-text-base my-2">
                {{ assetTypeField.name }}
              </div>
              <FormConsumer
                :model-value="asset.fieldValueDetails || {}"
                :disabled="customFieldsDisabled"
                :form-fields="customFieldForAssetType[assetTypeField.id]"
                :avoid-default-value="Boolean(asset.id)"
                :with-submit="false"
                :focus-event-brodcast="false"
                @change="handleFieldValueChange"
              />
            </template>
          </div>
        </div>
      </MCol>
      <!-- Real content in both branches: FlotoForm falls back to its own
           Create/Cancel pair when the slot is empty. -->
      <template v-slot:submit>
        <span v-if="!withActions" />
        <MCol v-else :size="12">
          <div class="flex justify-end mt-2">
            <MButton v-if="!customFieldsDisabled" :loading="internalProcessing" type="submit">
              {{ t('update') }}
            </MButton>
          </div>
        </MCol>
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed, inject, nextTick } from 'vue'
import FormConsumer from '@components/form-consumer.vue'
import { customFieldAttributesModuleName } from '@src/modules/asset/helpers/asset-custom-fields'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { formRulesSupportedModules } from '@data/form-rules'

defineOptions({
  name: 'CustomFieldTab',
  inheritAttrs: false,
})

const { t } = useI18n()
const formRulesContext = inject('formRulesContext', {
  fieldRulesState: {},
})
const props = defineProps({
  customFieldsForAll: { type: Array, required: true },
  selectedAssetTypes: { type: Object, required: true },
  customFieldForAssetType: { type: Object, required: true },
  assetTypeId: { type: Number, required: true },
  asset: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  isApproval: { type: Boolean, default: false },
  // Off inside a detail sidebar panel, where the surrounding card already
  // supplies the border and padding.
  bordered: { type: Boolean, default: true },
  // Off when a host renders Update (and the edit pencil) where it belongs for
  // it — a modal footer — and drives the form through the exposed submit().
  withActions: { type: Boolean, default: true },
})

const emit = defineEmits(['change'])

const internalProcessing = ref(false)
const formConsumerRef = ref(null)
const formRef = ref(null)
const resetScrollPosition = inject('resetScrollPosition', null)

// Only the types that actually carry fields, so a leading rule never lands
// above an empty block.
const typeBlocks = computed(() =>
  (props.selectedAssetTypes.list || []).filter(
    (t) => (props.customFieldForAssetType[t.id] || []).length
  )
)
const hasTypeFields = computed(() => typeBlocks.value.length > 0)

const applyFormRules = computed(() => {
  return customFieldAttributesModuleName(props.moduleName) === Constants.ASSET
})

const allfieldValueDetails = computed({
  get() {
    return {
      ...(props.asset.fieldValueDetails || {}),
      ...(applyFormRules.value ? { assetTypeId: props.assetTypeId, id: props.asset.id } : {}),
    }
  },
  set(value) {
    emit('change', {
      ...(value || {}),
      ...(applyFormRules.value ? { assetTypeId: props.assetTypeId } : {}),
    })
  },
})

const isFormRulesAvailable = computed(() => {
  if (
    formRulesSupportedModules.indexOf(Constants.ASSET) >= 0 &&
    formRulesContext.hasAssetFormRules
  ) {
    return true
  }
  return false
})

const customFieldsDisabled = computed(() => {
  return props.disabled || isFormRulesAvailable.value
})

function handleFieldValueChange(c) {
  emit('change', c || {})
}

function handleSubmit(requestData) {
  internalProcessing.value = true
  props
    .updateApi(requestData)
    .then(() => {
      internalProcessing.value = false
      nextTick(() => {
        if (resetScrollPosition) {
          resetScrollPosition()
        }
      })
    })
    .catch(() => {
      internalProcessing.value = false
    })
}

function handleSubmitFn() {
  if (applyFormRules.value) {
    if (formConsumerRef.value && typeof formConsumerRef.value.handleSubmit === 'function') {
      formConsumerRef.value.handleSubmit()
    } else {
      handleSubmit(props.asset.fieldValueDetails || {})
    }
  } else {
    handleSubmit(props.asset.fieldValueDetails || {})
  }
}

function handleFormConsumerSubmitFn(fieldValueDetails) {
  const requestData = {
    ...(props.asset.fieldValueDetails || {}),
    ...(fieldValueDetails || {}),
  }
  handleSubmit(requestData)
}

function handleEditCustomField() {
  if (!props.disabled) {
    emit('edit-property-tab')
  }
}

// Still FlotoForm's own submit, so validation runs exactly as the inline
// button's `type="submit"` did.
defineExpose({
  submit: () => formRef.value?.submit?.(),
  // Marks errors without submitting, for a host saving this with other forms.
  validate: () => formRef.value?.validate?.(),
  updating: internalProcessing,
})
</script>
