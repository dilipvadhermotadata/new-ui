<template>
  <MRow :gutter="0" class="rounded bordered border-neutral-lighter px-4 py-2">
    <MCol :size="12" class="flex flex-col">
      <div class="text-neutral-light mb-2 justify-between flex">
        {{ t('slaModule.escalation') }} {{ order }}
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
        <div class="mr-2">
          <MRadioGroup v-model="value.durationType" as-button :options="durationTypeOptions" />
        </div>
        <div>
          <FlotoFormItem
            v-model="value.time"
            :validation-label="t('only_time')"
            :rules="validationRules"
          >
            <FlotoEstimatedTimePicker
              v-model="value.time"
              v-model:timeUnit="value.timeUnit"
              :allowed-units="['hours', 'minutes', 'days', 'percentage']"
              :additional-units="[
                {
                  text: tc('percentage'),
                  value: 'percentage',
                  key: 'percentage',
                },
              ]"
              style="max-width: 250px"
              as-input
            />
          </FlotoFormItem>
        </div>
      </div>
      <div class="text-neutral-light mb-2">
        {{ tc('action', 2) }}
      </div>
      <ActionList
        v-model="value.actions"
        :use-email-content="false"
        :use-sms-content="false"
        :action-options="actionOptions"
        :module-name="moduleName"
        :parent-id="parentId"
        :use-cc-email="true"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ActionList from '@components/action/action-list.vue'
import { getValidationRulesForEscalationTime } from '../helpers/utils'

defineOptions({ name: 'SLAEscalationInput' })

const { t, tc } = useI18n()

const emit = defineEmits(['remove'])

const props = defineProps({
  parentId: { type: Number, default: undefined },
  value: { type: Object, required: true },
  order: { type: Number, required: true },
  actionOptions: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const validationRules = computed(() => {
  return {
    required: true,
    nonzero: true,
    ...getValidationRulesForEscalationTime(props.value.timeUnit),
  }
})

const durationTypeOptions = computed(() => {
  return [
    { text: t('slaModule.before'), value: 'before' },
    { text: t('slaModule.after'), value: 'after' },
  ]
})
</script>
