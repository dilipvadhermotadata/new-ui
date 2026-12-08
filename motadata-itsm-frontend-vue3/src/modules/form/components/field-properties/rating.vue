<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    hide-hint-text
    :disable-required-section="disableRequiredSection"
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          :model-value="modelValue.maxRating"
          :label="t('rate_options')"
          rules="required"
        >
          <FlotoDropdownPicker
            v-model="modelValue.maxRating"
            as-input
            :placeholder="t('rate_options')"
            :options="generateOptions()"
            @update:model-value="handleMaxRatingChange"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="modelValue.maxRating" :size="6">
        <FlotoFormItem :label="t('default_value')">
          <FlotoDropdownPicker
            v-model="modelValue.defaultValue"
            as-input
            :placeholder="t('default_value')"
            :options="generateDefaultValueOptions()"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="modelValue.maxRating">
      <MCol :size="6">
        <FlotoFormItem :model-value="modelValue.ratingType" :label="t('type')" rules="required">
          <MRadioGroup v-model="modelValue.ratingType" as-button :options="ratingTypeOptions()" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="modelValue.maxRating">
      <MCol :size="6">
        <FlotoFormItem
          :model-value="modelValue.ratingScales"
          :validation-label="t(modelValue.ratingType)"
          :rules="{
            required: true,
            // eslint-disable-next-line
            array_qual_length: modelValue.maxRating,
          }"
        >
          <RatingFieldDetails
            v-model="modelValue.ratingScales"
            :max-items="modelValue.maxRating"
            :rating-type="modelValue.ratingType"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import RatingFieldDetails from './rating-field-details/rating-field-details.vue'
import { ratingTypeOptions } from '@data/form'

defineOptions({
  name: 'RatingFieldProperties',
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

// Computed properties
const disableRequiredSection = computed(() => {
  return props.modelValue.canDelete === false
})

// Methods
const generateOptions = () => {
  const options = []
  for (let i = 1; i <= 10; i++) {
    options.push({ text: i, key: i })
  }
  return options
}

const handleMaxRatingChange = () => {
  emit('update:modelValue', { ...props.modelValue, defaultValue: undefined })
}

const generateDefaultValueOptions = () => {
  if (props.modelValue.maxRating) {
    return generateOptions().slice(0, props.modelValue.maxRating)
  }
  return []
}
</script>
