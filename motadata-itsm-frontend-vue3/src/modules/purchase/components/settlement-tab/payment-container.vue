<template>
  <div class="flex flex-col">
    <FlotoCrudContainer
      ref="crudRef"
      as-table
      prepend-new-item
      :searchable="searchable"
      :scrollable="false"
      :fetch-fn="getPayment"
      :delete-fn="deletePayment"
      :create-fn="addPayment"
      :update-fn="updatePayment"
      :columns="tableColumns"
    >
      <template v-if="!hideAddControls" v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-if="searchable"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="text-right">
            <MButton id="add-payment-btn" v-if="!disabled" variant="primary" @click="create">
              {{ t('add_payment') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t(item.id ? 'edit_payment' : 'add_payment') }}
      </template>
      <template v-slot:form-items="{ item: Payment }">
        <PaymentForm :form-data="Payment" :currency-id="resource.currencyId" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>

      <template v-slot:paymentDate="{ item }">
        <td class="text-ellipsis">
          {{ datetime(item.paymentDate) }}
        </td>
      </template>
      <template v-slot:amount="{ item }">
        <td class="text-ellipsis">
          <div v-if="item.amount" class="flex">
            {{ formatCurrency(item.amount, resource.currencyId, 'code') }}
          </div>
          <div v-else>---</div>
        </td>
      </template>
      <template v-slot:description="{ item }">
        <td class="text-ellipsis">
          {{ item.description || '---' }}
        </td>
      </template>
      <template v-slot:attachment="{ item }">
        <td class="text-ellipsis">
          <FlotoAttachment :model-value="item.fileAttachments" only-list />
        </td>
      </template>
      <template v-slot:createdBy="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <MIcon
            name="lucide-square-pen"
            size="md"
            :class="{ invisible: !item.canEdit || disabled }"
            class="mr-2 cursor-pointer text-primary"
            @click="edit"
          />
          <FlotoDeleteBtn
            only-icon
            :class="{ invisible: !item.canDelete || disabled }"
            :message="t('confirm_delete_item', { item: tc('payment') })"
            @confirm="remove"
          />
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import PaymentForm from './payment-form.vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import {
  getPaymentApi,
  deletePaymentApi,
  updatePaymentApi,
  createPaymentApi,
} from '../../payment-api'
import datetime from '@/filters/datetime'

const props = defineProps({
  disabled: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
  hasActions: { type: Boolean, default: false },
  /** Host renders its own Add button (see `create` below). */
  hideAddControls: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])

const crudRef = ref(null)
defineExpose({ create: () => crudRef.value?.showCreateForm() })

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const searchTerm = ref('')

const tableColumns = computed(() => {
  const cols = [
    { name: `${t('payment_date')}`, key: 'paymentDate' },
    { name: `${t('payment_amount')}`, key: 'amount' },
    { name: `${tc('comment', 2)}`, key: 'description' },
    { name: `${tc('attachment', 2)}`, key: 'attachment' },
    { name: `${tc('added_by')}`, key: 'createdBy' },
  ]
  if (props.hasActions) {
    cols.push({ name: `${tc('action', 2)}`, key: 'actions', width: '120px' })
  }
  return cols
})

const getPayment = (limit, offset) => {
  return getPaymentApi(props.resourceId, { name: searchTerm.value }, limit, offset)
}

const deletePayment = ({ id }) => {
  return deletePaymentApi(id).then((response) => {
    emit('refresh')
    return response
  })
}

const updatePayment = (data) => {
  return updatePaymentApi(data).then((response) => {
    emit('refresh')
    return response
  })
}

const addPayment = (data) => {
  const requestData = { ...data, enabled: true }
  return createPaymentApi(props.resourceId, requestData).then((response) => {
    emit('refresh')
    return response
  })
}
</script>
