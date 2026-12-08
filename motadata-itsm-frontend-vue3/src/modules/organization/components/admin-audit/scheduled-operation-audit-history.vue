<template>
  <component :is="!disabled ? 'a' : 'div'" @click="triggerAction">
    <span class="ml-1 action-menu-text"> {{ totalRecords }} </span>
    <FlotoDrawer :open="showDrawer" width="45%" @hide="hideDrawer">
      <template #title>
        {{ t('scheduled_operation_audit_history') }}
      </template>
      <FlotoCrudContainer
        as-table
        :columns="tableColumns"
        :fetch-fn="getScheduledOperationAuditHistory"
      >
        <template #name="{ item }">
          <td class="resource-link">
            <span v-if="item.name">{{ item.name }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template #subject="{ item }">
          <td class="resource-link">
            <span v-if="item.subject">{{ item.subject }}</span>
            <span v-else>---</span>
          </td>
        </template>
      </FlotoCrudContainer>
      <template #actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </component>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getScheduledOperationAuditHistoryApi } from '@modules/organization/admin-audit-api.js'

defineOptions({ name: 'ScheduledOperationAuditHistory' })

const props = defineProps({
  totalRecords: { type: Number, required: true },
  success: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  id: { type: Number, default: undefined },
})

const emit = defineEmits(['trigger'])

const { t, tc } = useI18n()

const tableColumns = [
  { name: tc('name'), key: 'name' },
  { name: tc('subject'), key: 'subject' },
]

const showDrawer = ref(false)

function triggerAction() {
  emit('trigger')
  if (!props.disabled) {
    setTimeout(() => {
      showDrawer.value = true
    }, 400)
  }
}

function hideDrawer() {
  showDrawer.value = false
}

function getScheduledOperationAuditHistory(limit, offset) {
  return getScheduledOperationAuditHistoryApi(props.id, { success: props.success }, limit, offset)
}
</script>
