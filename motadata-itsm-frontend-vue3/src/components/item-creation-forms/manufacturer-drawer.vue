<template>
  <FlotoAnchorLink :aria-label="t('add_manufacturer')" @click="trigger">
    <slot>
      <span> {{ t('add_manufacturer') }} </span>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction" @submit="handleCreateManufacturer">
      <template v-slot:header>
        {{ t('add_manufacturer') }}
      </template>
      <ManufacturerCatalogForm :form-data="formData" />
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('save') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createManufacturerCatalogApi } from '@/modules/asset-management/api/manufacturer-catalog-api'
import ManufacturerCatalogForm from '@/modules/asset-management/components/manufacturer-catalog-form.vue'

defineOptions({ name: 'ManufacturerDrawer' })

const { t } = useI18n()
const emit = defineEmits(['refresh'])

const isDrawerOpen = ref(false)
const defaultData = {}
const formData = reactive({})

function trigger() {
  Object.keys(formData).forEach((key) => delete formData[key])
  Object.assign(formData, { ...defaultData })
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleCreateManufacturer() {
  return createManufacturerCatalogApi(formData).then(() => {
    isDrawerOpen.value = false
    emit('refresh')
  })
}
</script>
