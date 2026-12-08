<template>
  <FlotoFormItem
    id="announcement-picker"
    v-model="objectId"
    :label="tc('announcement')"
    :validation-label="tc('announcement')"
    rules="required"
  >
    <SelectorCombo
      v-model="objectId"
      :value-origin-type="valueOriginType"
      :hidden-types="['expression']"
      class="w-full"
      @update:value-origin-type="valueOriginType = $event"
    >
      <template v-slot:direct>
        <FlotoAnnouncementPicker v-model="objectId" as-input :placeholder="tc('select')" />
      </template>
      <template v-slot:reference>
        <ReferenceFieldSelector
          v-model="objectId"
          :placeholder="tc('select')"
          value-type="long"
          input-type="announcement"
        />
      </template>
    </SelectorCombo>
  </FlotoFormItem>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'

defineOptions({ name: 'AnnouncementToggleInput' })

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

// The origin isn't persisted — derive it from the saved value, or a reference reopens in
// the direct picker, which can't render a reference string and leaves the field blank.
const valueOriginType = ref(originOfValue((props.modelValue || {}).objectId))

const objectId = computed({
  get() {
    return (props.modelValue || {}).objectId
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, objectId: value })
  },
})
</script>
