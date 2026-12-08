<template>
  <FlotoDropdownPicker
    :options="options"
    :model-value="modelValue"
    @update:model-value="($emit('update:modelValue', $event), $emit('change', $event))"
  >
    <template #trigger="{ toggle }">
      <MButton
        variant="neutral-lighter"
        class="flex! items-center pr-0"
        :shadow="false"
        @click="toggle"
      >
        {{ selectedFilter.text }} <MIcon name="filter" size="lg" />
      </MButton>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: { type: String, default: 'all' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t, __t } = useI18n()

const options = computed(() => [
  { text: t('all'), key: 'all' },
  { text: __t('predefined'), key: 'predefined' },
  { text: t('created_by_me'), key: 'created_by_me' },
  { text: t('shared_with_me'), key: 'shared_with_me' },
])

const selectedFilter = computed(() => {
  return options.value.find((x) => x.key === props.modelValue) || options.value[0]
})
</script>
