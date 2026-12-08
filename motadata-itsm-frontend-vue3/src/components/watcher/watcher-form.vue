<template>
  <MRow>
    <MCol>
      <FlotoFormItem id="technicians-picker" :label="tc('technician', 2)">
        <FlotoTechnicianPicker
          v-model="formData.technicians"
          show-load-indicator
          as-input
          multiple
        />
      </FlotoFormItem>
      <FlotoFormItem id="technician-group-picker" :label="t('technician_group')">
        <FlotoTechnicianGroupPicker v-model="formData.technicianGroups" as-input multiple />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed, onMounted } from 'vue'
import { useUserGroupStore } from '@/state/user-group'

// Define props
const props = defineProps({
  open: { type: Boolean, default: false },
  modelValue: { type: Object, default: undefined },
})

// Define emit
const emit = defineEmits(['change'])

const { t, tc } = useI18n()

const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('change', value)
  },
})

// Ensure technician/requester/user groups are loaded for the group picker
const userGroupStore = useUserGroupStore()
onMounted(async () => {
  await userGroupStore.init()
})
</script>
