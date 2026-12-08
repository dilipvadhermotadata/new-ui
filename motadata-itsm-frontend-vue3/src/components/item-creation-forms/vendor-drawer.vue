<template>
  <FlotoAnchorLink :aria-label="`${t('add_vendor')}`" @click="trigger">
    <slot>
      <span id="add-vendor-link"> {{ t('add_vendor') }} </span>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction" @submit="handleCreateCredential">
      <template #header> {{ t('add_vendor') }} </template>
      <VendorCatalogForm :form-data="formData" :reset-form="resetForm" />
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ t('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>
<script setup>
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { createVendorCatalogApi } from '@/modules/asset-management/api/vendor-catalog-api'
import VendorCatalogForm from '@/modules/asset-management/components/vendor-catalog-form.vue'
import { useI18n } from '@/composables/useI18n'

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})

const defaultData = { address: {}, fieldValueDetails: {} }

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = CloneDeep(defaultData)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleCreateCredential() {
  return createVendorCatalogApi(formData.value).then((created) => {
    isDrawerOpen.value = false
    emit('refresh', created)
  })
}

function resetForm(data) {
  formData.value = { ...data }
}
</script>
