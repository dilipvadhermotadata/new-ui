<template>
  <div>
    <slot>
      <MButton variant="primary" :disabled="resource.availableQuantity <= 0" @click="trigger">
        {{ tc('allocate') }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template #header>
        {{ t('allocate_quantity') }}
      </template>
      <template #trigger />
      <AllocationForm :form-data="formData" :resource="resource" />
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ t('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CloneDeep from 'lodash/cloneDeep'
import { createAllocationApi } from '../../api/allocation-api'
import AllocationForm from './allocation-form.vue'

defineOptions({ name: 'AllocationDrawer' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['refresh'])

const isDrawerOpen = ref(false)
const formData = ref({})
const defaultData = {}

const { t, tc } = useI18n()

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = CloneDeep(defaultData)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  return createAllocationApi(props.resource.id, formData.value).then(() => {
    isDrawerOpen.value = false
    emit('refresh', ['consumable_property'])
  })
}
</script>
