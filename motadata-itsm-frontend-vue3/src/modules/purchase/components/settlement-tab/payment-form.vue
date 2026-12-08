<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            :disabled="disabled"
            :placeholder="t('payment_date')"
            rules="required|short_text"
            :label="t('payment_date')"
            v-model="formData.paymentDate"
          >
            <FlotoDatePicker v-model="formData.paymentDate" :placeholder="$t('select')" />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            v-model="formData.amount"
            :disabled="disabled"
            :placeholder="t('payment_amount')"
            rules="required"
            type="number"
          >
            <template v-slot:label>
              <span class="flex text-neutral">
                {{ t('payment_amount') }}
                (<CurrencyPicker
                  :value="currencyId"
                  text-only
                  disabled
                  style="white-space: nowrap"
                />)
              </span>
            </template>
          </FlotoFormItem>
        </MCol>
        <MCol :size="12">
          <FlotoFormItem
            v-model="formData.description"
            :disabled="disabled"
            :placeholder="t('comments')"
            :label="t('comments')"
            :rows="2"
            type="textarea"
          />
        </MCol>
        <MCol :size="6" class="pr-2">
          <FlotoFormItem :label="tc('attachment')">
            <FlotoAttachment v-model="formData.fileAttachments" :max-files="1" />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PaymentForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  currencyId: { type: Number, default: undefined },
})

const { t, tc } = useI18n()

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})

const formData = props.formData
const currencyId = props.currencyId
</script>
