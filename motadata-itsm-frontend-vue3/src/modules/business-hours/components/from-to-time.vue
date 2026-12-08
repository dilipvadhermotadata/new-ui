<template>
  <div class="flex items-center mb-2">
    <div class="flex-1">
      <FlotoTimePicker
        id="from-time-picker"
        :model-value="currentValue.fromTime"
        :allow-clear="false"
        @change="handleChange({ fromTime: $event })"
      />
    </div>
    <div class="text-center px-2">
      {{ t('to') }}
    </div>
    <div class="flex-1">
      <FlotoTimePicker
        id="to-time-picker"
        :model-value="currentValue.toTime"
        :allow-clear="false"
        @change="handleChange({ toTime: $event })"
      />
    </div>
    <div v-if="removable" class="text-neutral-light ml-2">
      <MIcon name="times-circle" size="lg" class="cursor-pointer" @click="emit('remove')" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FromToTime' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  value: { type: Object, default: undefined },
  removable: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'remove'])

const { t } = useI18n()

const currentValue = computed(() => props.modelValue ?? props.value ?? {})

function handleChange(change) {
  emit('change', { ...currentValue.value, ...change })
}
</script>
