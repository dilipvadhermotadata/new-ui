<template>
  <a class="mr-2" @click="trigger">
    <slot>
      <a variant="default" size="small">
        <MButton variant="primary">{{ t('add_missing_endpoint') }}</MButton>
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      class="flex"
      width="70%"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template #header>
        {{ t('add_missing_endpoint') }}
      </template>
      <ComputerForm :form-data="formData" :fetch-fn="props.fetchFn" />
      <template #actions="{ hide, submit }">
        <MButton id="save-btn" :disabled="!showSaveButton" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ComputerForm from './computer-form.vue'

defineOptions({ name: 'MissingComputerDrawer' })

const props = defineProps({
  submitFn: { type: Function, required: true },
  fetchFn: { type: Function, required: true },
})

const emit = defineEmits(['trigger', 'refresh'])
const { t, tc } = useI18n()

const processing = ref(false)
const isDrawerOpen = ref(false)
const formData = ref({})

const showSaveButton = computed(() => {
  const data = formData.value || {}
  return (data.endPointIds || []).length > 0 || (data.computerScopeRests || []).length > 0
})

// The drawer stays mounted between opens, so start clean or the previous selection is resubmitted.
function openDrawer() {
  formData.value = {}
  processing.value = false
  isDrawerOpen.value = true
}

function trigger() {
  emit('trigger')
  setTimeout(openDrawer, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  processing.value = true
  return props
    .submitFn(formData.value)
    .then(() => {
      processing.value = false
      isDrawerOpen.value = false
      emit('refresh')
    })
    .catch(() => {
      processing.value = false
    })
}
</script>
