<template>
  <AnnouncementForm
    :announcement="announcement"
    :affix-toolbar="false"
    allow-duration
    @change="handleChange"
  />
</template>

<script setup>
import { computed } from 'vue'
import AnnouncementForm from '@/modules/organization/components/announcement-form.vue'

defineOptions({ name: 'AnnouncementActionInput' })

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const announcement = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

function handleChange(change) {
  announcement.value = {
    ...announcement.value,
    ...change,
  }
}
</script>
