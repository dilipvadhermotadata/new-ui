<template>
  <!-- Read-only address block: street and landmark full width, the rest in
       two columns — the reference's grid, built from the shared label/value
       text classes instead of the form's read-only items. -->
  <div class="grid grid-cols-2 gap-x-6 gap-y-4">
    <div v-for="field in fields" :key="field.key" :class="{ 'col-span-2': field.wide }">
      <div class="detail-label mb-1">{{ field.label }}</div>
      <div
        class="detail-value break-words"
        :class="{ 'text-[var(--detail-text-muted)]': !field.value }"
      >
        {{ field.value || '---' }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PurchaseAddressFields' })

const props = defineProps({
  address: { type: Object, default: () => ({}) },
})

const { t } = useI18n()

const fields = computed(() => {
  const a = props.address || {}
  return [
    { key: 'street', label: t('street'), value: a.street, wide: true },
    { key: 'landmark', label: t('landmark'), value: a.landmark, wide: true },
    { key: 'city', label: t('city'), value: a.city },
    { key: 'pinCode', label: t('pincode'), value: a.pinCode },
    { key: 'state', label: t('state'), value: a.state },
    { key: 'country', label: t('country'), value: a.country },
  ]
})
</script>
