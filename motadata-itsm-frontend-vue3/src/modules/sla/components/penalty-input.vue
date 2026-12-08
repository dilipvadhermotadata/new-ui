<template>
  <MRow :gutter="0">
    <MCol
      :size="12"
      class="flex flex-col bg-gradient bordered border-neutral-light p-2 my-4 rounded"
    >
      <div class="text-neutral-light mb-2 justify-between flex">
        {{ t('slaModule.penalty') }} {{ order }}
        <MButton
          variant="transparent"
          :aria-label="t('remove')"
          class="small-icon-button"
          @click="emit('remove')"
        >
          <MIcon name="times" size="lg" />
        </MButton>
      </div>
      <div class="flex mb-2">
        <template v-if="value.penaltyType === 'cumulative'">
          <FlotoFormItem
            :model-value="value.durationFrom"
            :label="t('from')"
            :rules="durationFormValidationRules"
            :vid="`${value.guid}-duration-from`"
            class="mr-2"
          >
            <MInputGroup compact class="input-group-container mb-2" style="top: 0 !important">
              <MInputNumber
                id="amount-input"
                :model-value="value.durationFrom"
                :precision="0"
                type="number"
                @update:model-value="handleChange({ durationFrom: $event })"
              />
              <MSelect
                :value="value.fromUnit"
                :allow-clear="false"
                :options="unitOptionMap"
                @change="handleChange({ fromUnit: $event, toUnit: $event })"
              />
            </MInputGroup>
          </FlotoFormItem>
          <FlotoFormItem
            :model-value="value.durationTo"
            :label="t('to')"
            :rules="durationToValidationRules"
            :vid="`${value.guid}-duration-to`"
            class="mr-2"
          >
            <MInputGroup compact class="input-group-container mb-2" style="top: 0 !important">
              <MInputNumber
                id="amount-input"
                :model-value="value.durationTo"
                :precision="0"
                type="number"
                @update:model-value="handleChange({ durationTo: $event })"
              />
              <MSelect
                :value="value.toUnit"
                :allow-clear="false"
                :options="unitOptionMap"
                @change="handleChange({ fromUnit: $event, toUnit: $event })"
              />
            </MInputGroup>
          </FlotoFormItem>
        </template>
        <FlotoFormItem
          class="mr-2"
          :model-value="value.penaltyAmount"
          :label="`${tc('cost')}`"
          :vid="`${value.guid}-cost`"
          rules="required|nonzero|min_value:1|max_value"
        >
          <MInputGroup compact class="input-group-container mb-2" style="top: 0 !important">
            <MInputNumber
              id="amount-input"
              :model-value="value.penaltyAmount"
              :precision="2"
              type="number"
              @update:model-value="handleChange({ penaltyAmount: $event })"
            />
            <CurrencyPicker
              :value="value.currencyId"
              :allow-clear="false"
              @change="handleChange({ currencyId: $event })"
            />
            <MSelect
              v-if="value.penaltyType === 'cumulative'"
              :value="value.penaltyPerUnit"
              :allow-clear="false"
              :options="[
                { text: t('per_minute'), value: 'minutes', key: 'minutes' },
                { text: t('per_hour'), value: 'hours', key: 'hours' },
                { text: t('per_day'), value: 'days', key: 'days' },
              ]"
              @change="handleChange({ penaltyPerUnit: $event })"
            />
          </MInputGroup>
        </FlotoFormItem>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'

defineOptions({ name: 'SLAPenaltyInput' })

const { t, tc } = useI18n()

const props = defineProps({
  value: { type: Object, required: true },
  order: { type: Number, required: true },
  moduleName: { type: String, required: true },
  values: { type: Array, default: () => [] },
  applyBreachPenalty: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'remove'])

const unitOptionMap = computed(() => [
  { text: `${tc('minutes', 2)}`, value: 'minutes', key: 'minutes' },
  { text: `${tc('hours', 2)}`, value: 'hours', key: 'hours' },
  { text: `${tc('days', 2)}`, value: 'days', key: 'days' },
])

const durationFromValidation = computed(() => {
  const index = props.order - 1
  const prevRecord = (props.values || [])[index - 1] || {}
  const rules = { min_value: prevRecord.durationTo || 0, max_value: true }
  if (index === 0) {
    rules.required = !props.value.durationTo
  }
  return rules
})

const durationToValidation = computed(() => {
  const index = props.order - 1
  const rules = {
    min_value: props.value.durationFrom + 1 || 0,
    max_value: true,
  }
  const indexCondition = props.applyBreachPenalty ? index === 1 : index === 0
  if (indexCondition && (props.values || []).length === props.order) {
    rules.required = !props.value.durationFrom
    rules.nonzero = !props.value.durationFrom
  }
  return rules
})

const durationFormValidationRules = computed(() => {
  return {
    required: true,
    nonzero: props.applyBreachPenalty ? props.order > 2 : props.order > 1,
    ...durationFromValidation.value,
  }
})

const durationToValidationRules = computed(() => {
  return {
    required: (props.values || []).length !== props.order,
    nonzero: (props.values || []).length !== props.order,
    ...durationToValidation.value,
  }
})

function handleChange(change) {
  emit('change', { ...props.value, ...change })
}

function getValidationRulesForDurationFrom(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 5, max_value: 43200 }
    case 'hours':
      return { min_value: 1, max_value: 720 }
    case 'days':
      return { min_value: 1, max_value: 30 }
    case 'percentage':
      return { min_value: 1, max_value: 100 }
  }
  return {}
}
</script>
