<template>
  <FlotoForm ref="formRef" :key="renderCount" @submit="applyChanges">
    <MRow class="bg-neutral-lightest py-1 items-center border border-solid border-neutral-lighter">
      <MCol :size="3">
        <FlotoFormItem
          id="dashboard-name-input"
          v-model="data.name"
          :disabled="!data.canEdit"
          rules="required|short_text"
          :label="t('dashboard_name')"
        />
      </MCol>
      <MCol :size="2">
        <FlotoFormItem
          id="dashboard-access-level-picker"
          rules="required|nonzero"
          :label="t('dashboard_access_level')"
          v-model="data.dashboardAccessLevel"
        >
          <DashboardAccessLevelPicker v-model="data.dashboardAccessLevel" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.dashboardAccessLevel === 'restricted'" :size="2" class="tags-row">
        <FlotoFormItem
          id="technician-group-access-level-picker"
          :label="t('technician_group_access_level')"
        >
          <FlotoTechnicianGroupPicker v-model="data.groupIds" multiple as-input />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.dashboardAccessLevel === 'restricted'" :size="2" class="tags-row">
        <FlotoFormItem id="technician-access-level-picker" :label="t('technician_access_level')">
          <FlotoTechnicianPicker
            v-model="data.userIds"
            multiple
            as-input
            :additional-options="cxoUsers"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="3" class="mt-5">
        <MButton id="update-btn" :disabled="!data.canEdit" @click="submitForm">
          {{ t('update') }}
        </MButton>
      </MCol>
    </MRow>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DashboardAccessLevelPicker from './dashboard-access-level-picker.vue'

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  cxoUsers: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue', 'update'])

const { t } = useI18n()

const formRef = ref(null)
const renderCount = ref(1)

const data = ref({
  ...props.modelValue,
})

const submitForm = () => {
  formRef.value.submit()
}

const applyChanges = () => {
  emit('update', data.value)
}

watch(
  () => props.modelValue,
  (newVal) => {
    data.value = { ...newVal }
    renderCount.value++
  },
  { deep: true }
)
</script>
