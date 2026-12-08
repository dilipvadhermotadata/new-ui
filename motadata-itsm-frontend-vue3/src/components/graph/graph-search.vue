<template>
  <MInput
    ref="inputRef"
    :model-value="modelValue"
    :placeholder="placeholder || t('search')"
    @update:model-value="emit('update:modelValue', $event)"
    @keydown.esc="clear"
  >
    <template #prefix>
      <MIcon name="search" :size="iconSize" class="graph-search__icon" />
    </template>
    <template #suffix>
      <MIcon
        v-if="modelValue"
        name="times"
        :size="iconSize"
        class="graph-search__icon cursor-pointer"
        @click="clear"
      />
    </template>
  </MInput>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'GraphSearch' })

defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  iconSize: { type: String, default: 'md' },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const inputRef = ref(null)

const clear = () => emit('update:modelValue', '')

// The host owns the focus shortcut; the input itself lives in here.
defineExpose({ focus: () => inputRef.value?.focus?.() })
</script>

<style lang="less" scoped>
.graph-search__icon {
  flex-shrink: 0;
  color: var(--neutral-regular);
}
</style>
