<template>
  <div class="purchase-detail-tab flex flex-1 flex-col overflow-x-hidden">
    <!-- Items + order totals -->
    <DetailCard variant="section" icon="shopping-cart" :title="tc('order_item', 2)" :padded="false">
      <template #header-actions>
        <span
          class="text-caption font-500 text-primary inline-flex items-center rounded bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] px-2.5 py-1"
        >
          {{ tc('products_count', itemCount, { count: itemCount }) }}
        </span>
      </template>

      <!-- Read-only skin over the shared order table (see the :deep rules
           below); the same component still renders the editable form. -->
      <div class="purchase-items overflow-x-auto">
        <OrderItemSection
          :model-value="calculatedPurchase"
          disabled
          hide-total
          :custom-form-fields="availablePriceField"
          :vendor-id="resource.vendorId"
          :hidden-columns="['remainingQuantity', 'assetTypeId']"
        />
      </div>

      <template #footer>
        <div class="w-full max-w-[380px] space-y-2">
          <div :class="TOTALS_ROW_STRONG">
            <span>{{ t('sub_total_in_currency', { currency: currencyCode }) }}</span>
            <span>{{ money(calculatedPurchase.subTotal) }}</span>
          </div>
          <div :class="TOTALS_ROW_MUTED">
            <span>{{ t('discount_in_percent') }}</span>
            <span class="text-secondary-red">
              ({{ (calculatedPurchase.discount || 0).toFixed(2) }}%)
              {{ money(calculatedPurchase.discountAmount || 0) }}
            </span>
          </div>
          <div :class="TOTALS_ROW_STRONG">
            <span>{{ t('total_net_in_currency', { currency: currencyCode }) }}</span>
            <span>{{ money(calculatedPurchase.totalNet) }}</span>
          </div>
          <div :class="TOTALS_ROW_MUTED">
            <span>{{ t('shipping_charges_in_currency', { currency: currencyCode }) }}</span>
            <span class="text-secondary-green">
              {{ money(calculatedPurchase.shippingCost || 0) }}
            </span>
          </div>
          <div v-for="field in availablePriceField" :key="field.id" :class="TOTALS_ROW_MUTED">
            <span>
              {{ field.attributes.operation === 'subtract' ? '&minus;' : '+' }}
              {{ field.title }} {{ field.percentageField ? '(%)' : '' }}
            </span>
            <span
              :class="
                field.attributes.operation === 'subtract'
                  ? 'text-secondary-red'
                  : 'text-secondary-green'
              "
            >
              <template v-if="field.percentageField">
                ({{ customFieldPercent(field).toFixed(2) }}%)
              </template>
              {{ money(calculatedPurchase[`${field.id}Amount`] || 0) }}
            </span>
          </div>

          <div
            class="text-inverse bg-primary mt-3 flex items-center justify-between rounded-[10px] px-4 py-3 text-[length:var(--text-base)]"
          >
            <span>{{ t('total_cost_in_currency', { currency: currencyCode }) }}</span>
            <span class="text-[length:var(--text-lg)] font-bold tabular-nums">
              {{ money(calculatedPurchase.totalCost) }}
            </span>
          </div>
        </div>
      </template>
    </DetailCard>

    <!-- Addresses, side by side as in the reference prototype -->
    <div class="grid grid-cols-2 gap-4">
      <DetailCard variant="section" icon="map-pin" :title="t('shipping_address')">
        <AddressFields :address="resource.shippingAddress" />
      </DetailCard>
      <DetailCard variant="section" icon="file-invoice" :title="t('billing_address')">
        <AddressFields :address="resource.billingAddress" />
      </DetailCard>
    </div>

    <DetailCard variant="section" icon="lucide-file-text" :title="tc('terms')">
      <div v-if="termLines.length" class="flex flex-wrap gap-2">
        <span
          v-for="(line, i) in termLines"
          :key="i"
          class="text-caption text-detail inline-flex items-center gap-1.5 rounded-full bg-[var(--detail-segment-active-bg)] px-3 py-1"
        >
          <MIcon name="lucide-check" size="xs" class="text-secondary-green" />
          {{ line }}
        </span>
      </div>
      <div v-else class="detail-value text-[var(--detail-text-muted)]">---</div>

      <div class="mt-5 border-t border-[var(--detail-border-soft)] pt-4">
        <div class="detail-label mb-1.5">{{ tc('signing_authority') }}</div>
        <div v-if="signingAuthorities.length" class="flex flex-wrap gap-x-6 gap-y-2">
          <span
            v-for="authority in signingAuthorities"
            :key="authority.guid"
            class="detail-value inline-flex items-center gap-2"
          >
            <!-- A typed name, not a user record, so initials stand in for the avatar. -->
            <span
              class="text-caption font-semibold text-inverse bg-primary inline-flex items-center justify-center rounded px-3 py-1.5"
            >
              {{ initials(authority.signingAuthority) }}
            </span>
            {{ authority.signingAuthority }}
            <span v-if="authority.signingPlace" class="detail-label">
              · {{ authority.signingPlace }}
            </span>
          </span>
        </div>
        <div v-else class="detail-value text-[var(--detail-text-muted)]">---</div>
      </div>
    </DetailCard>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import DetailCard from '@/components/detail-card/detail-card.vue'
import AddressFields from './address-fields.vue'
import { calculateTotal } from '../helpers/utils'
import OrderItemSection from './form-components/order-item-section.vue'
import Constants from '@/constants'

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const props = defineProps({
  moduleName: { type: String, default: Constants.PURCHASE },
  resource: { type: Object, required: true },
  priceCustomFields: { type: Array, default: () => [] },
})

const itemCount = computed(() => (props.resource.itemList || []).length)

const availablePriceField = computed(() => {
  const fieldValueDetails = props.resource.fieldValueDetails || {}
  return props.priceCustomFields.filter((f) => {
    if (f.hidden) {
      return fieldValueDetails[f.id]
    }
    return f
  })
})

const calculatedPurchase = computed(() => {
  return calculateTotal(props.resource, availablePriceField.value)
})

// Reference prototype renders each term as its own chip; the field itself is a
// single free-text block, so it's split on line breaks.
const termLines = computed(() =>
  (props.resource.terms || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
)

// Repeated across six totals rows; the app's own --text-sm is 12px, not
// Tailwind's text-sm, hence the length arbitrary.
const TOTALS_ROW =
  'flex items-center justify-between gap-4 text-[length:var(--text-sm)] tabular-nums'
const TOTALS_ROW_MUTED = `${TOTALS_ROW} text-detail-secondary`
const TOTALS_ROW_STRONG = `${TOTALS_ROW} text-detail font-semibold`

const money = (amount) => formatCurrency(amount, props.resource.currencyId)

// The code alone, for the "(INR)" label suffixes.
const currencyCode = computed(() =>
  formatCurrency(0, props.resource.currencyId, 'code')
    .replace(/^[\d.,\s]+/, '')
    .trim()
)

const signingAuthorities = computed(() =>
  (props.resource.signingAuthorities || []).filter((a) => a.signingAuthority)
)

const initials = (name) =>
  String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

function customFieldPercent(field) {
  const details = props.resource.fieldValueDetails || {}
  return details[field.isSystemField ? field.paramName : field.id] || 0
}
</script>

<style lang="less" scoped>
// Read-only skin for the shared order table. Only reachable by :deep — the markup
// belongs to order-item-section.vue, which the create form still renders unstyled.
.purchase-items :deep(.order-item-table) {
  // Auto layout: the form's fixed layout split the width evenly and clipped
  // the two quantity headings; here nothing is editable, so content sizing wins.
  table-layout: auto;

  thead tr td {
    padding: 10px 12px;
    // !important: table.less pins thead cells to the page colour with one.
    background: var(--detail-surface) !important;
    border-bottom: 1px solid var(--detail-border-soft);
    color: var(--detail-text);
    font-size: var(--text-caption);
    font-weight: 600;
    white-space: nowrap;
  }

  tbody tr {
    td {
      padding: 14px 12px;
      border-bottom: 1px solid var(--detail-border-soft);
      color: var(--detail-text);
      font-size: var(--text-sm);
    }
    &:last-child td {
      border-bottom: 0;
    }
  }

  .purchase-item-row__index {
    color: var(--detail-text-faint);
  }

  .purchase-item-row__product {
    font-weight: 500;
  }

  .purchase-item-row__qty-pill {
    display: inline-flex;
    min-width: 24px;
    justify-content: center;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--detail-segment-active-bg);
    color: var(--detail-text-muted);
    font-size: var(--text-caption);
  }
}
</style>
