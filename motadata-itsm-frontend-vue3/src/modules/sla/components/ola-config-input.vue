<template>
  <MRow :gutter="0" class="bg-neutral-lightest px-4 py-2">
    <MCol :size="12" class="flex flex-col">
      <div class="text-neutral-light mb-2 justify-between flex">
        {{ t('operational_level_agreement') }} {{ order }}
        <FlotoAnchorLink
          :aria-label="t('remove')"
          class="text-neutral-light"
          @click="emit('remove')"
        >
          <MIcon name="times-circle" size="lg" />
        </FlotoAnchorLink>
      </div>
      <div class="flex mb-2">
        <div>
          <FlotoFormItem
            v-model="value.time"
            :validation-label="t('only_time')"
            :rules="validationRules"
          >
            <FlotoEstimatedTimePicker
              v-model="value.time"
              v-model:timeUnit="value.timeUnit"
              :allowed-units="['hours', 'minutes', 'days']"
              style="max-width: 250px"
              as-input
            />
          </FlotoFormItem>
        </div>
      </div>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="technician-group-picker"
        v-model="value.groupIds"
        :label="tc('technician_group')"
        :vid="`${guid}-groupIds`"
        :placeholder="tc('technician_group')"
        rules="required|nonzero"
      >
        <FlotoTechnicianGroupPicker
          v-model="value.groupIds"
          mandatory-selection
          multiple
          as-input
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import { getValidationRulesForEscalationTime } from '../helpers/utils'

defineOptions({ name: 'OlaConfigInput' })

const { t, tc } = useI18n()

const props = defineProps({
  value: { type: Object, required: true },
  order: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['change', 'remove'])

const guid = generateId()

const validationRules = computed(() => {
  return {
    required: true,
    nonzero: true,
    ...getValidationRulesForEscalationTime(props.value.timeUnit),
  }
})
</script>
