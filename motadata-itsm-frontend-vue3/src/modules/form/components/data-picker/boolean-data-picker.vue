<template>
  <div class="flex">
    <MButton
      :outline="formValue === true ? false : true"
      variant="success"
      class="mr-4 inline-flex items-center"
      :name="field.name"
      v-bind="$attrs"
      :disabled="disabled"
      @click="(event) => handleClick(true, event)"
    >
      <MIcon :name="formValue ? 'check' : 'thumbs-up'" size="lg" />
      {{ field.tLabel }}
    </MButton>
    <MButton
      :outline="typeof formValue === 'boolean' && formValue === false ? false : true"
      variant="error"
      class="mr-4 inline-flex items-center"
      :name="field.name"
      v-bind="$attrs"
      :disabled="disabled"
      @click="(event) => handleClick(false, event)"
    >
      <MIcon
        :name="typeof formValue === 'boolean' && !formValue ? 'check' : 'thumbs-down'"
        size="lg"
      />
      {{ field.fLabel }}
    </MButton>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'BooleanDataPicker',
})

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  field: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const formValue = computed({
  get() {
    return props.modelValue
  },
  set(newValue) {
    emit('update:modelValue', newValue)
    emit('change', newValue)
  },
})

const handleClick = (value) => {
  formValue.value = value
}
</script>
