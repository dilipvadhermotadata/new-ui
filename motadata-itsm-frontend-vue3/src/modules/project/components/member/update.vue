<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
    <template v-slot:header>
      {{ t('edit_project_member') }}
    </template>
    <MRow :gutter="0">
      <MCol :size="6">
        <FlotoFormItem id="roles" :label="tc('role', 2)">
          <FlotoRolePicker v-model="formData.roles" keep-unassigned as-input is-requester />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide, submit }">
      <MButton id="update-btn" :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { bulkUpdateMemberApi } from '../../project-api'

defineOptions({ name: 'ProjectMemberUpdate' })

const { t, tc } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// Refs
const showForm = ref(false)
const processing = ref(false)
const formData = ref({
  roles: 0,
})

// Methods
const handleFormSubmit = () => {
  processing.value = true
  const data = []
  if (props.selectedIds.length) {
    props.selectedIds.forEach((id) => {
      data.push({
        memberId: id,
        roleId: formData.value.roles || 0,
      })
    })
  }
  bulkUpdateMemberApi(props.resourceId, data)
    .then((response) => {
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      emit('done')
    })
    .catch(() => {
      processing.value = false
    })
}

defineExpose({
  open: () => {
    formData.value = { roles: 0 }
    processing.value = false
    showForm.value = true
  },
})
</script>
