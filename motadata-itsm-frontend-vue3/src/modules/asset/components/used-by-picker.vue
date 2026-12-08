<template>
  <FlotoRequesterPicker
    v-bind="$attrs"
    :model-value="modelValue"
    multiple
    @update:model-value="handleChange"
  />
  <FlotoConfirmModal v-if="confirmRequested" v-model="showConfirm" @confirm="handleConfirm">
    <template #icon>
      <MIcon name="user" class="w-full text-primary" size="2x" />
    </template>
    <template #message>
      {{
        isRemoval
          ? t('confirm_remove_item', { item: tc('used_by') })
          : t('confirm_update', { resource: tc('used_by') })
      }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'UsedByPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Array, Number], default: undefined },
  confirm: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const showConfirm = ref(false)
const pendingValue = ref(undefined)
const isRemoval = ref(false)
// Lazy-mounted so list rows don't each carry a modal; stays mounted afterwards
// so closing keeps its transition.
const confirmRequested = ref(false)

// The requester picker emits 0 instead of an empty value when cleared.
const toIds = (value) => (Array.isArray(value) ? value : value ? [value] : [])

const handleChange = (value) => {
  if (!props.confirm) {
    emit('update:modelValue', value)
    return
  }
  const currentIds = toIds(props.modelValue)
  const nextIds = toIds(value)
  const isSubset = nextIds.every((id) => currentIds.includes(id))
  if (isSubset && nextIds.length === currentIds.length) {
    emit('update:modelValue', value)
    return
  }
  isRemoval.value = isSubset && nextIds.length < currentIds.length
  pendingValue.value = value
  confirmRequested.value = true
  showConfirm.value = true
}

// The picker is controlled by modelValue, so cancelling (not emitting) restores the old selection.
const handleConfirm = () => {
  emit('update:modelValue', pendingValue.value)
}
</script>
