<template>
  <FlotoAnchorLink :aria-label="`${t('add_item')}`" @click="trigger">
    <slot>
      <a class="flex items-center">
        <MIcon name="plus-circle" class="mx-1"></MIcon>
        {{ t('add_item') }}
      </a>
    </slot>
    <FlotoDrawer :open="isDrawerOpen" width="50%" @hide="isDrawerOpen = false">
      <template #title>
        {{ tc('product', 2) }}
      </template>
      <template #trigger>
        <span />
      </template>
      <PurchaseItemList
        v-if="vendorId"
        :key="productListKey"
        searchable
        selectable
        :vendor-id="vendorId"
        :currency-id="currencyId"
        :exclude-items-by-id="(defaultSelected || []).map((i) => i.productId)"
        @selection-change="handleSelectionChange"
      >
        <template #list-actions>
          <ProductCatalogDrawer
            v-if="canManageCatalogs && currencyId"
            :vendor-id="vendorId"
            :currency-id="currencyId"
            @refresh="productListKey += 1"
          />
        </template>
      </PurchaseItemList>
      <template #actions="{ hide }">
        <MButton :disabled="actionDisabled" variant="primary" class="mx-1" @click="handleAddAction">
          {{ t('add') }}
        </MButton>
        <MButton variant="default" @click="handleCancel(hide)">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { usePreferenceComputed } from '@/state/preference'
import PurchaseItemList from './purchase-item-list.vue'
import ProductCatalogDrawer from '@/components/item-creation-forms/product-catalog-drawer.vue'

// Composables
const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

// Props
const props = defineProps({
  vendorId: { type: Number, default: undefined },
  currencyId: { type: Number, default: undefined },
  defaultSelected: {
    type: Array,
    default: () => [],
  },
  allowedMaxItem: { type: Number, default: 10 },
})

// Emits
const emit = defineEmits(['selection-change'])

// Reactive state
const selectedItems = ref([])
const isDrawerOpen = ref(false)
const productListKey = ref(1)
const preferenceComputed = usePreferenceComputed()
const canManageCatalogs = computed(
  () => (preferenceComputed.myAllowedModules?.value || []).indexOf('admin.asset_catalogs') >= 0
)

// Computed properties
const actionDisabled = computed(() => {
  if (
    selectedItems.value.length > 0 &&
    [...selectedItems.value, ...props.defaultSelected].length <= props.allowedMaxItem
  ) {
    return false
  }
  return true
})

// Methods
const trigger = () => {
  if (!props.vendorId || !props.currencyId) {
    return errorNotification({
      message: t('error'),
      description: t('vendor_currency_validation_message'),
    })
  }
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const handleSelectionChange = (list) => {
  selectedItems.value = list
}

const handleCancel = (hide) => {
  selectedItems.value = []
  hide()
}

const handleAddAction = () => {
  emit('selection-change', selectedItems.value)
  selectedItems.value = []
  isDrawerOpen.value = false
}

defineOptions({
  name: 'PurchaseItemDrawer',
})
</script>
