<template>
  <FlotoAnchorLink @click="trigger">
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      width="70%"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template #header>
        {{ tc('receive_item', 2) }}
      </template>

      <template #trigger />

      <OrderItemSection
        v-model="formValue"
        disabled
        hide-total
        :custom-form-fields="priceCustomFields"
        :vendor-id="purchase.vendorId"
        :hidden-columns="['amount', 'partNumber', 'price', 'taxRate']"
        can-editeceived-quantity
      />

      <template #actions="{ submit, hide }">
        <span class="mr-2 text-neutral-light"> * {{ __tc('to_create_asset_note') }} </span>
        <MButton :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { calculateTotal } from '../helpers/utils'
import OrderItemSection from './form-components/order-item-section.vue'
import { updateReceivedItemApi } from '../purchase-api'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

const props = defineProps({
  purchase: { type: Object, required: true },
  priceCustomFields: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['trigger', 'refresh'])

const { t, tc, __tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})
const processing = ref(false)

const formValue = computed({
  get: () => formData.value,
  set: (value) => {
    formData.value = {
      ...value,
      ...((value.itemList || []).length ? calculateTotal(value, props.priceCustomFields) : {}),
    }
  },
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = CloneDeep(props.purchase)
  // Ensure each item has a stable unique key to avoid row state bleeding
  if (Array.isArray(formData.value?.itemList)) {
    formData.value.itemList = formData.value.itemList.map((i) => ({
      ...i,
      guid: i.guid || generateId(),
    }))
  }
  emit('trigger')
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  if (processing.value) return

  processing.value = true
  updateReceivedItemApi({
    id: props.purchase.id,
    itemList: formValue.value.itemList,
  })
    .then(() => {
      cancelAction()
      setTimeout(() => {
        processing.value = false
      }, 450)
      emit('refresh')
    })
    .finally(() => {
      processing.value = false
    })
}

defineExpose({ trigger })
</script>
