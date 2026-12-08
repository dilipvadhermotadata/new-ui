<template>
  <span>
    <template v-if="column.fieldType === 'datetime'">
      {{ datetime(item[column.key]) || '---' }}
    </template>
    <template v-else-if="column.fieldType === 'dependent'">
      <CustomAsSystemPicker
        v-if="(column.field || {}).fieldResolutionType === 'system_field'"
        disabled
        text-only
        :as-input="false"
        :model-value="item[column.key]"
        :module-name="moduleName"
        placeholder="---"
        :field-reference-type="(column.field || {}).fieldReferenceType"
      />
      <span v-else>
        {{ getDependentFieldValue(column) || '---' }}
      </span>
    </template>
    <template
      v-else-if="
        column.fieldType === 'dropdown' &&
        (column.field || {}).fieldResolutionType === 'system_field'
      "
    >
      <CustomAsSystemPicker
        text-only
        disabled
        :as-input="false"
        :model-value="item[column.key]"
        :module-name="moduleName"
        placeholder="---"
        :field-reference-type="(column.field || {}).fieldReferenceType"
      />
    </template>
    <template
      v-else-if="
        moduleName === Constants.PURCHASE &&
        column.fieldType === 'number' &&
        ((column.field || {}).attributes || {}).costField === 'true' &&
        !(column.field || {}).percentageField
      "
    >
      <!-- Blank has to be caught before formatting: `formatCurrency` renders an empty amount
           as `NaN` (or a bare code), never as an empty string, so `|| '---'` cannot see it. -->
      {{ isBlank(item[column.key]) ? '---' : formatCurrency(item[column.key], item.currencyId) }}
    </template>
    <template v-else-if="column.fieldType === 'currency'">
      <!-- The currency is configured on the field, so it is the same for every row. `code`
           because the column header names the field, not the currency it is denominated in. -->
      {{
        isBlank(item[column.key])
          ? '---'
          : formatCurrency(item[column.key], (column.field || {}).currencyId, 'code')
      }}
    </template>
    <template v-else-if="column.fieldType === 'url'">
      <!-- Linkified only when the value can safely become an href. A stored value that is not
           http(s) still renders as text: an empty href would resolve to the list page itself. -->
      <a
        v-if="toSafeHref(item[column.key])"
        :href="toSafeHref(item[column.key])"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ item[column.key] }}
      </a>
      <span v-else>{{ item[column.key] || '---' }}</span>
    </template>
    <template v-else>
      {{ item[column.key] || '---' }}
    </template>
  </span>
</template>

<script setup>
import { onMounted } from 'vue'
import CustomAsSystemPicker from '@modules/form/components/fields/custom-as-system.vue'
import { flattenRecursive } from '@data/recursive'
import Moment from 'moment'
import { useCurrencyFormatter } from '@composables/useCurrencyFormatter'
import { useCurrencyMethods } from '@/state/currency/helpers'
import { toSafeHref } from '@data/url-field'
import Constants from '@constants'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'ListTableCustomFieldValue',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  column: { type: Object, required: true },
  item: { type: Object, required: true },
})

// Composables
const { formatCurrency } = useCurrencyFormatter()
const { fetchCurrency, fetchAllCurrency } = useCurrencyMethods()

// Nothing else on a list page loads currencies, so without this the cell can only print the
// bare amount. Both calls are cached and de-duplicated in the store, so a column of them
// costs one request each.
onMounted(() => {
  if (props.column.fieldType !== 'currency') {
    return
  }
  // Swallowed deliberately: a currency that cannot be resolved degrades to the bare amount,
  // and one rejection per cell would otherwise flood the console as unhandled.
  Promise.all([fetchCurrency(), fetchAllCurrency()]).catch(() => {})
})

// Methods
const isBlank = (value) => value === null || value === undefined || value === ''

const getDependentFieldValue = (column) => {
  const flattenedTree = flattenRecursive(column.tree)
  return (flattenedTree.find((o) => o.id === props.item[column.key]) || {}).name
}
</script>
