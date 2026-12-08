<template>
  <a @click="triggerAction">
    <slot name="trigger">
      <a class="mr-2">
        <MIcon name="user-plus" />
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      width="50%"
      @cancel="handleDrawer"
      @hide="handleDrawer"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ item?.name }}
      </template>
      <div class="mx-3">
        <DelegateApprovalForm v-model="delegateApprovalFormData" :resource-id="item?.id" />
      </div>

      <template v-slot:actions="{ submit, hide }">
        <MButton id="submit-btn" variant="primary" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>

        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DelegateApprovalForm from '@components/layout/profile/delegate-approval-form.vue'
import { updateDelegateApprovalApi } from '@components/layout/profile/api'

defineOptions({ name: 'DelegateApprovalDrawer' })

const props = defineProps({
  item: { type: Object, default: undefined },
})

const emit = defineEmits(['trigger'])

// i18n
const { t } = useI18n()

const isDrawerOpen = ref(false)
const processing = ref(false)
const delegateApprovalFormData = ref({})

function handleDrawer() {
  isDrawerOpen.value = false
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

function handleSubmit() {
  if (!props.item?.id) {
    return handleDrawer()
  }
  processing.value = true
  updateDelegateApprovalApi(props.item.id, delegateApprovalFormData.value)
    .then((data) => {
      delegateApprovalFormData.value = data
    })
    .finally(() => {
      processing.value = false
      isDrawerOpen.value = false
    })
}
</script>
