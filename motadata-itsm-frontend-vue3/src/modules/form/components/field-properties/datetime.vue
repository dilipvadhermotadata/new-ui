<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    show-system-managed-field
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <MCol
        v-if="
          !modelValue.attributes.systemManagedField ||
          modelValue.attributes.systemManagedField === 'false'
        "
        :size="8"
      >
        <FlotoFormItem
          :label="t('default_value')"
          :placeholder="t('default_value')"
          v-model="defaultValueProxy"
        >
          <div class="flex flex-1">
            <div class="items-center justify-center w-2/5 pr-2">
              <FlotoDropdownPicker
                v-model="dateType"
                as-input
                :allow-clear="false"
                :options="dateTypeOptions"
              />
            </div>
            <FlotoDatePicker
              v-if="dateType === 'custom'"
              v-model="defaultValueProxy"
              class="flex-1"
              :show-time="modelValue.attributes.allowTime"
            />
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol :size="12" class="flex items-center">
        <MCheckbox v-model:checked="modelValue.attributes.allowTime">
          {{ t('allow_time') }}
        </MCheckbox>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'DatetimeFieldProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Reactive data
const localDateValue = ref(
  props.modelValue.defaultValue &&
    (props.modelValue.defaultValue === Constants.CURRENT_DATE_VALUE ||
      props.modelValue.defaultValue === Constants.CURRENT_DATE_TIME_VALUE ||
      props.modelValue.defaultValue === Constants.CURRENT_DATE_TIME)
    ? 'current_date'
    : 'custom'
)

// Computed properties
const defaultValueProxy = computed({
  get() {
    return props.modelValue.defaultValue
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      defaultValue: value,
    })
  },
})

const dateType = computed({
  get() {
    return localDateValue.value
  },
  set(value) {
    if (value === 'current_date') {
      defaultValueProxy.value = Constants.CURRENT_DATE_VALUE
    } else {
      defaultValueProxy.value = undefined
    }
    localDateValue.value = value
  },
})

const dateTypeOptions = computed(() => {
  return [
    {
      text: props.modelValue.attributes.allowTime ? t('current_date_time') : t('current_date'),
      key: 'current_date',
    },
    { text: t('custom'), key: 'custom' },
  ]
})
</script>
