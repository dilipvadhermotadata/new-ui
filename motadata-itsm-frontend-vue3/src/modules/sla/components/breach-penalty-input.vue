<template>
  <div>
    <FlotoFormItem
      id="apply_breach_penalty"
      class="switch-form-item"
      :validation-label="tc('slaModule.apply_breach_penalty')"
    >
      <template #label>
        <div class="mb-1 flex">
          <label>{{
            t('slaModule.apply_breach_penalty', { type: tc(`slaModule.${type}`) })
          }}</label>
          <MTooltip>
            <template #trigger><MIcon class="text-neutral mx-1" name="info-circle" /></template>
            {{ t('slaModule.breach_penalty_info', { type: tc(`slaModule.${type}`) }) }}
          </MTooltip>
        </div>
      </template>
      <MSwitch
        :checked="applyBreachPenalty"
        class="mr-2"
        size="small"
        @change="setApplyBreachPenalty"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'

defineOptions({ name: 'BreachPenaltyInput' })

const { t, tc } = useI18n()

const props = defineProps({
  type: { type: String, default: '' },
  applyFullPenaltyOnEachUnit: { type: Boolean, default: false },
  value: { type: Array, required: true, default: () => [] },
})

const emit = defineEmits(['breach-penalty-toggle', 'applyBreachPenalty-change'])

const applyBreachPenalty = computed(() => {
  return !!(props.value || []).find((v) => v.penaltyType === 'fixed')
})

function setApplyBreachPenalty(val) {
  const { fromUnit, toUnit, penaltyPerUnit } = (props.value || [])[0]
  const newItem = {
    guid: generateId(),
    penaltyType: 'fixed',
    applyFullPenaltyOnEachUnit: props.applyFullPenaltyOnEachUnit,
    fromUnit,
    toUnit,
    penaltyPerUnit,
  }
  if (val) {
    emit('breach-penalty-toggle', [newItem, ...props.value])
  } else {
    emit(
      'breach-penalty-toggle',
      props.value.filter((v) => v.penaltyType !== 'fixed')
    )
  }
}

watch(
  applyBreachPenalty,
  (newValue) => {
    emit('applyBreachPenalty-change', newValue)
  },
  { immediate: true }
)
</script>

<style lang="less">
#apply_breach_penalty {
  .@{ant-prefix}-form-item-children {
    display: flex;
    flex-direction: row-reverse;
  }
}
</style>
