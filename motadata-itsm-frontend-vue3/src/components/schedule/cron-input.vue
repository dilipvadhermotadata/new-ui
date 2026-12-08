<template>
  <div class="cron-input-container">
    <FlotoFormItem
      v-model="schedule.cron"
      :label="tc('cron')"
      rules="required"
      class="cron-input"
      :placeholder="t('enter_cron_expression')"
    >
      <template v-slot:before-input>
        <a
          target="_blank"
          href="http://www.cronmaker.com/"
          tabindex="0"
          class="flex items-center keyword-trigger cursor-pointer"
          role="link"
          :aria-label="t('open_cron_expression_guide')"
        >
          {{ t('open_cron_expression_guide') }}
        </a>
      </template>
    </FlotoFormItem>
    <div v-if="schedule.cron" class="p-2 rounded flex" :style="currentStyle">
      <MIcon name="info-circle" class="mr-2" /> {{ cronDescription }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import cronstrue from 'cronstrue'
import { useI18n } from '@/composables/useI18n'
import { getTagStyleFromColor, colors } from '@utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'CronInput' })

const props = defineProps({
  modelValue: { type: Object, default: () => ({ cron: '' }) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const { theme } = usePreferenceComputed()

const schedule = computed({
  get() {
    return props.modelValue || { cron: '' }
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

const currentStyle = computed(() => {
  if (!schedule.value.cron) return {}
  return getTagStyleFromColor(colors['warning'], theme.value, colors['warning']) || {}
})

const cronDescription = computed(() => {
  if (!schedule.value.cron) return ''
  try {
    return cronstrue.toString(schedule.value.cron, {
      verbose: true,
    })
  } catch {
    return 'Invalid cron expression'
  }
})
</script>

<style>
.cron-input-container .keyword-trigger {
  top: -13px !important;
}
</style>
