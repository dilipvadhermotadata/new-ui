<template>
  <FlotoAnchorLink :aria-label="t('configure_depreciation')" @click="trigger">
    <slot>
      <span> {{ t('configure_depreciation') }} </span>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        <slot name="header">
          {{ t('configure_depreciation') }}
        </slot>
      </template>
      <DepreciationForm
        v-model="formData"
        :reset-form="resetForm"
        :module-name="constants.PRODUCT"
      />
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton id="update-btn" :loading="processing" @click="submit">
          {{ t('update') }}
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
import {
  createDepreciationApi,
  getProductDepreciationApi,
  updateDepreciationApi,
} from '../../api/depreciation-api'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import DepreciationForm from './depreciation-form.vue'

const { t } = useI18n()

const props = defineProps({
  product: { type: Object, required: true },
})

const emit = defineEmits(['refresh'])

const defaultData = {
  depreciationDerivation: 'product_level',
  depreciationMethod: '',
  depreciationType: 'useful_life',
}

const isDrawerOpen = ref(false)
const formData = ref({})

function trigger() {
  formData.value = CloneDeep(defaultData)
  setTimeout(() => {
    isDrawerOpen.value = true
    getProductDepreciation()
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  if (formData.value.id) {
    return updateDepreciationApi(formData.value).then(() => {
      isDrawerOpen.value = false
      emit('refresh')
    })
  }
  return createDepreciationApi('product', props.product.id, {
    ...formData.value,
  }).then(() => {
    isDrawerOpen.value = false
    emit('refresh')
  })
}

function resetForm(data) {
  formData.value = { ...data }
}

function getProductDepreciation() {
  getProductDepreciationApi(props.product.id).then((data) => {
    formData.value = { ...defaultData, ...data }
  })
}
</script>
