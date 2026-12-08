<template>
  <!-- Flat (V2 Overview): the prototype's tinted panel and 4-column grid, built
       from the shared label/value classes as purchase's address block is. The
       card header owns the edit action there. -->
  <div v-if="flat">
    <div class="grid grid-cols-4 gap-x-6 gap-y-5">
      <div v-for="field in flatFields" :key="field.key" class="min-w-0">
        <div class="detail-label mb-1">
          <span v-if="field.key === 'cost'" class="flex">
            {{ tc('cost') }}
            (<CurrencyPicker
              :model-value="licenseInfo.currencyId"
              text-only
              disabled
              class="whitespace-nowrap"
            />)
          </span>
          <template v-else>{{ field.label }}</template>
        </div>
        <div
          class="detail-value break-words"
          :class="{ 'text-[var(--detail-text-muted)]': !field.value }"
        >
          {{ field.value || '---' }}
        </div>
      </div>
      <div v-for="field in flatPickerFields" :key="field.key" class="min-w-0">
        <div class="detail-label mb-1">{{ field.label }}</div>
        <div class="detail-value break-words">
          <component
            :is="field.picker"
            v-bind="field.props"
            :model-value="licenseInfo[field.key]"
            placeholder="---"
            disabled
          />
        </div>
      </div>
    </div>
  </div>
  <div
    v-else
    class="px-4 rounded border border-solid border-neutral-lighter"
    :style="{ background: markBgColor ? 'var(--gradient-bg)' : 'unset' }"
  >
    <MRow>
      <div class="m-2 flex flex-1 justify-end">
        <a v-if="allowEdit && !disabled" class="text-neutral" @click="$emit('edit', licenseInfo)">
          <MTooltip>
            <template #trigger>
              <MIcon size="lg" name="pencil" class="text-neutral" />
            </template>
            {{ t('edit') }}
          </MTooltip>
        </a>
      </div>
    </MRow>

    <MRow>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="`${t('purchase_date')}`">
          <span v-if="licenseInfo.purchaseDate">{{
            datetime(licenseInfo.purchaseDate, false)
          }}</span>
          <span v-else>---</span>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="`${t('expiry_date')}`">
          <span v-if="licenseInfo.expiryDate">{{ datetime(licenseInfo.expiryDate, false) }}</span>
          <span v-else>---</span>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="3">
        <FlotoFormItemReadOnly>
          <template #label>
            <span class="flex">
              {{ tc('cost') }}
              (<CurrencyPicker
                :model-value="licenseInfo.currencyId"
                text-only
                disabled
                class="whitespace-nowrap"
              />)
            </span>
          </template>
          <div v-if="licenseInfo.cost" class="flex">
            {{ formatCurrency(licenseInfo.cost, licenseInfo.currencyId) }}
          </div>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol v-if="!hidePurchaseCount" :size="3">
        <FlotoFormItemReadOnly :label="`${t('purchase_count')}`">
          {{ licenseInfo.purchaseCount || '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>

    <MRow>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="`${tc('version')}`">
          {{ licenseInfo.version || '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="`${t('license_key')}`">
          {{ (licenseInfo.licenseKeys || []).length ? licenseInfo.licenseKeys.join(', ') : '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>

    <MRow>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="tc('location')">
          <FlotoLocationPicker
            :model-value="licenseInfo.locationId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="tc('department')">
          <FlotoDepartmentPicker
            :model-value="licenseInfo.departmentId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="3">
        <FlotoFormItemReadOnly :label="tc('vendor')">
          <VendorPicker :model-value="licenseInfo.vendorId" placeholder="---" text-only disabled />
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol v-if="enableMsp" :size="3">
        <FlotoFormItemReadOnly :label="tc('company')">
          <CompanyPicker
            :model-value="licenseInfo.companyId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config'

defineOptions({ name: 'LicenseInfoItem' })

const props = defineProps({
  hidePurchaseCount: { type: Boolean, default: false },
  licenseInfo: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  allowEdit: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  // Inside a card that already draws the frame (the V2 Overview).
  flat: { type: Boolean, default: false },
})

defineEmits(['edit'])

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const flatFields = computed(() => {
  const l = props.licenseInfo
  return [
    {
      key: 'purchaseDate',
      label: t('purchase_date'),
      value: l.purchaseDate && datetime(l.purchaseDate, false),
    },
    {
      key: 'expiryDate',
      label: t('expiry_date'),
      value: l.expiryDate && datetime(l.expiryDate, false),
    },
    { key: 'cost', value: l.cost && formatCurrency(l.cost, l.currencyId) },
    ...(props.hidePurchaseCount
      ? []
      : [{ key: 'purchaseCount', label: t('purchase_count'), value: l.purchaseCount }]),
    { key: 'version', label: tc('version'), value: l.version },
    { key: 'licenseKeys', label: t('license_key'), value: (l.licenseKeys || []).join(', ') },
  ]
})

const { enableMsp } = useMspConfigComputed()

// Stored as ids, so the pickers resolve the display names.
const asText = { asInput: false }
const flatPickerFields = computed(() => [
  { key: 'locationId', label: tc('location'), picker: 'FlotoLocationPicker', props: asText },
  { key: 'departmentId', label: tc('department'), picker: 'FlotoDepartmentPicker', props: asText },
  { key: 'vendorId', label: tc('vendor'), picker: VendorPicker, props: { textOnly: true } },
  ...(enableMsp.value
    ? [{ key: 'companyId', label: tc('company'), picker: CompanyPicker, props: asText }]
    : []),
])
</script>
