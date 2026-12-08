<template>
  <div class="flex qualification-input">
    <MRow :gutter="16" class="flex-1 pr-2 items-center">
      <MCol class="flex-no-grow" :size="conditionSize">
        <FlotoFormItem
          id="condition-picker"
          v-model="formData.qualification"
          rules="required"
          class="flex-1"
          :wrapper-col="{ span: 12 }"
          :label="showLabels ? tc('condition') : ''"
          :validation-label="tc('condition')"
          :vid="`${guid}-condition`"
          :disabled="disabled"
        />
      </MCol>
      <MCol class="flex-no-grow" :size="operatorSize">
        <FlotoFormItem
          id="operator-picker"
          :model-value="formData.operator"
          rules="required"
          :wrapper-col="{ span: 12 }"
          :label="showLabels ? t('operator') : ''"
          :validation-label="t('operator')"
          :vid="`${guid}-operator`"
        >
          <FlotoDropdownPicker
            v-model="formData.operator"
            :disabled="disabled"
            as-input
            :options="operators"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="unaryOperators.indexOf(formData.operator) === -1"
        class="flex-no-grow"
        :size="valueSize"
      >
        <MRow :gutter="16" class="flex-no-wrap">
          <MCol>
            <FlotoFormItem
              v-model="formDataValue"
              rules="required"
              :wrapper-col="{ span: 12 }"
              :label="
                showLabels
                  ? betweenOperators.indexOf(formData.operator) >= 0
                    ? t('from')
                    : t('value')
                  : ''
              "
              :validation-label="t('value')"
              :vid="`${guid}-value`"
              :disabled="disabled"
            />
          </MCol>
          <MCol v-if="betweenOperators.indexOf(formData.operator) >= 0">
            <FlotoFormItem
              v-model="formData.toValue"
              :rules="toValueRules"
              :wrapper-col="{ span: 12 }"
              :label="showLabels ? t('to') : ''"
              :validation-label="t('to')"
              :vid="`${guid}-to`"
              :disabled="disabled"
            />
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <MRow
      v-if="!disabled"
      :gutter="16"
      class="justify-end items-center relative"
      :style="showLabels ? { top: '25px', marginTop: '-25px' } : {}"
    >
      <MCol class="flex-no-grow !flex items-center" auto-size>
        <slot name="actions" />
        <MTooltip placement="bottomRight">
          <template v-slot:trigger>
            <a class="text-secondary-red remove-action ml-2" @click="emit('remove')">
              <MIcon id="remove-condition-icon" name="times-circle" size="md" />
            </a>
          </template>
          {{ t('remove_condition') }}
        </MTooltip>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getOperatorMaps } from '@/data/form'
import { generateId } from '@/utils/id'
import { betweenOperators, unaryOperators } from '@/data/operator'

defineOptions({ name: 'QualificationInput' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  showLabels: { type: Boolean, required: true },
  conditionSize: { type: Number, required: true },
  operatorSize: { type: Number, required: true },
  valueSize: { type: Number, required: true },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const guid = generateId()

const formData = ref({ ...props.modelValue })

const formDataValue = computed({
  get() {
    return formData.value.value
  },
  set(value) {
    formData.value = {
      ...formData.value,
      value,
    }
  },
})

const operators = computed(() => {
  return getOperatorMaps().text
})

watch(
  formData,
  () => {
    emit('update:modelValue', { ...formData.value })
  },
  { deep: true }
)

watch(
  () => formData.value.qualification,
  () => {
    nextTick(() => {
      const newData = {
        valueType: 'string',
        operandType: 'db',
      }
      if (operators.value && operators.value.length) {
        newData.operator = (operators.value[0] || {}).key
      }
      newData.toValue = undefined
      formData.value = {
        ...formData.value,
        ...newData,
      }
    })
  }
)
</script>

<style lang="less">
.qualification-input {
  border: 1px solid var(--border-color);
  .@{ant-prefix}-form-item {
    padding-bottom: 0 !important;
    margin-bottom: 0 !important;
  }
}
</style>
