<template>
  <div class="m-align-button">
    <FlotoDrawer :open="isOpen" width="60%" @hide="isOpen = false">
      <template #trigger>
        <MButton
          variant="default"
          class="flex items-center whitespace-nowrap"
          @click="handleOpenDrawer"
        >
          {{ tc('add_email_notification', 2) }}
        </MButton>
      </template>
      <template #title>
        {{ tc('add_email_notification', 2) }}
      </template>
      <EmailNotificationList
        :parent-resource-id="parentResourceId"
        scrollable
        @selection-change="setSelectedItems"
      />
      <template #actions="{ hide }">
        <MButton class="mx-1" @click="handleSubmit">
          {{ tc('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ tc('close') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createServiceCatalogEmailNotificationApi } from '@modules/email-notification/email-notification-api'
import EmailNotificationList from '@components/item-selection-list/email-notification-list.vue'

defineOptions({ name: 'ServiceCatalogDrawer' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  emailNotifications: { type: Array, default: undefined },
})

const emit = defineEmits(['refresh'])

const { tc } = useI18n()

const isOpen = ref(false)
let selectedItems = []

function setSelectedItems(items) {
  selectedItems = items
}

function handleOpenDrawer() {
  isOpen.value = true
}

function handleSubmit() {
  return createServiceCatalogEmailNotificationApi({
    serviceCatelogId: props.parentResourceId,
    copyWorkflowIds: selectedItems.map(({ id }) => id),
  }).then(() => {
    emit('refresh')
    isOpen.value = false
  })
}
</script>
