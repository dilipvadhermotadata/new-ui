<template>
  <div>
    <FlotoFormItem :label="__t('wait_type')" :model-value="executeOn" rules="required">
      <FlotoDropdownPicker
        v-model="executeOn"
        as-input
        class="w-full"
        :options="executeOnOptions"
        :placeholder="tc('select')"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="executeOn === 'business_hours'"
      :label="__t('business_hours')"
      :model-value="businessHours"
    >
      <SelectorCombo
        v-model="businessHours"
        :hidden-types="['expression']"
        :value-origin-type="businessHourValueOriginType"
        class="w-full"
        @update:value-origin-type="businessHourValueOriginType = $event"
      >
        <template v-slot:reference>
          <ReferenceFieldSelector
            v-model="businessHours"
            :placeholder="tc('select')"
            :input-type="'reference'"
            :drawer-title="t('select_attribute')"
          />
        </template>
        <template v-slot:direct>
          <div class="grow">
            <FlotoBusinessHourPicker v-model="businessHours" />
          </div>
        </template>
      </SelectorCombo>
    </FlotoFormItem>
    <FlotoFormItem id="value-input" :label="__t('duration')" :model-value="duration">
      <div class="flex items-center w-full">
        <div class="grow pr-2">
          <SelectorCombo
            v-model="duration"
            :value-origin-type="durationValueOriginType"
            class="w-full"
            @update:value-origin-type="durationValueOriginType = $event"
          >
            <template v-slot:direct>
              <div class="grow">
                <FlotoEstimatedTimePicker
                  v-model="duration"
                  :time-unit="durationUnit"
                  as-input
                  :allowed-units="[TIME_UNIT.HOURS, TIME_UNIT.DAYS, TIME_UNIT.MINUTES]"
                  @update:time-unit="durationUnit = $event"
                />
              </div>
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="duration"
                :placeholder="tc('select')"
                input-type="number"
                value-type="double"
                :field="field"
                :drawer-title="t('select_attribute')"
              />
            </template>
            <template v-slot:expression>
              <ExpressionBuilder v-model="duration" :placeholder="tc('value')" />
            </template>
          </SelectorCombo>
        </div>
        <!-- Always-visible unit selector for all value origins -->
        <div v-if="durationValueOriginType !== 'direct'" class="w-24">
          <FlotoDropdownPicker
            v-model="durationUnit"
            as-input
            class="w-full"
            :options="durationUnitOptions"
            :placeholder="tc('select')"
          />
        </div>
      </div>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, inject, defineAsyncComponent } from 'vue'
import { useModelFields } from '../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import SelectorCombo from '../selector-combo.vue'
import {
  formatReferenceForDescription,
  convertExpressionToDisplay,
} from '../helpers/description-format'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

// Duration time units.
const TIME_UNIT = { HOURS: 'hours', DAYS: 'days', MINUTES: 'minutes' }

defineOptions({ name: 'WaitForInput' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const isInitializing = ref(true)

const field = computed(() => ({ isCustomField: true }))

const executeOnOptions = computed(() => [
  { label: __t('calendar_hours'), value: 'calendar_hours' },
  { label: __t('business_hours'), value: 'business_hours' },
])

const durationUnitOptions = computed(() => [
  { value: TIME_UNIT.HOURS, label: tc('hours', 2) },
  { value: TIME_UNIT.DAYS, label: tc('days', 2) },
  { value: TIME_UNIT.MINUTES, label: tc('minutes', 2) },
])

const duration = computed({
  get() {
    return (props.modelValue || {}).duration || 0
  },
  set(duration) {
    emit('update:modelValue', { ...(props.modelValue || {}), duration })
  },
})

const { durationValueOriginType, businessHourValueOriginType, executeOn } = useModelFields(
  props,
  emit,
  [
    ['durationValueOriginType', { fallback: 'direct' }],
    ['businessHourValueOriginType', { fallback: 'direct' }],
    ['executeOn', { fallback: 'calendar_hours' }],
  ]
)

const durationUnit = computed({
  get() {
    return (props.modelValue || {}).unit || TIME_UNIT.HOURS
  },
  set(unit) {
    emit('update:modelValue', { ...(props.modelValue || {}), unit })
  },
})

const businessHours = computed({
  get() {
    return (props.modelValue || {}).businessHours || null
  },
  set(businessHours) {
    emit('update:modelValue', { ...(props.modelValue || {}), businessHours })
  },
})

watch(
  () => props.modelValue,
  () => {
    if (isInitializing.value) return
    emitDescription()
  },
  { deep: true }
)

onMounted(() => {
  nextTick(() => {
    isInitializing.value = false
  })
})

function emitDescription() {
  const dur = props.modelValue?.duration || 0
  const unit = props.modelValue?.unit || TIME_UNIT.HOURS
  const durationOriginType = props.modelValue?.durationValueOriginType || 'direct'

  let description = t('wait_for')

  if (durationOriginType === 'reference' && typeof dur === 'string') {
    const label = formatReferenceForDescription(dur, {
      allNodes: canvasContext?.allNodes || [],
      label: tc('reference'),
    })
    description += ` ${label}`
  } else if (
    durationOriginType === 'expression' &&
    ((typeof dur === 'object' && dur && dur.expression) || typeof dur === 'string')
  ) {
    const rawExpr = typeof dur === 'object' ? dur.expression : dur
    const expr = convertExpressionToDisplay(rawExpr, {
      allNodes: canvasContext?.allNodes || [],
    })
    description += ` ${t('expression_with_value', { value: expr })}`
  } else if (typeof dur === 'number' && dur > 0) {
    description += ` ${t('number_with_unit', { number: dur, unit: tc(unit, dur > 1 ? 2 : 1) })}`
  }

  emit('description-change', description)
}
</script>
