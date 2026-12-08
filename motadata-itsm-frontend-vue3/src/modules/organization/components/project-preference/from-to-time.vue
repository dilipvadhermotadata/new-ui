<template>
  <MRow :gutter="0" class="items-center mb-2">
    <MCol class="flex-1">
      <FlotoTimePicker
        id="from-time-picker"
        :model-value="modelValue.fromTime"
        @change="handleChange({ fromTime: $event })"
      />
    </MCol>
    <MCol auto-size class="text-center px-2">
      {{ t('to') }}
    </MCol>
    <MCol class="flex-1">
      <FlotoTimePicker
        id="to-time-picker"
        :model-value="modelValue.toTime"
        @change="handleChange({ toTime: $event })"
      />
    </MCol>
    <MCol v-if="removable" auto-size class="text-neutral-light ml-2">
      <MIcon name="times-circle" size="lg" class="cursor-pointer" @click="$emit('remove')" />
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FromToTime' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  removable: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const { t } = useI18n()

function handleChange(change) {
  emit('update:modelValue', { ...props.modelValue, ...change })
}
</script>
