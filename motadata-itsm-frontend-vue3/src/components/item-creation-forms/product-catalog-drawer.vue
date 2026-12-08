<template>
  <FlotoAnchorLink :aria-label="`${t('add_product')}`" @click="trigger">
    <slot>
      <MButton id="add-product-link" variant="primary">
        {{ t('add_product') }}
      </MButton>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction" @submit="handleCreateProduct">
      <template #header> {{ t('add_product') }} </template>
      <ProductCatalogForm :form-data="formData" />
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ t('save') }}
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
import { createProductCatalogApi } from '@/modules/asset-management/api/product-catalog-api'
import { createProductVendorApi } from '@/modules/asset-management/api/product-vendor-api'
import ProductCatalogForm from '@/modules/asset-management/components/product-catalog-form.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ProductCatalogDrawer' })

const props = defineProps({
  vendorId: { type: Number, required: true },
  currencyId: { type: Number, required: true },
})

const emit = defineEmits(['refresh'])

const { t } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})

const defaultData = { fieldValueDetails: {} }

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = CloneDeep(defaultData)
}

function cancelAction() {
  isDrawerOpen.value = false
}

// ponytail: chain create-product → link-to-vendor. Purchase drawer list is vendor-scoped
// (getLinkedProductsFromVendorIdApi), so a bare product create wouldn't surface. Price/tax
// are edited inline in the PO order-item row after selection — no need to prompt here.
function handleCreateProduct() {
  return createProductCatalogApi({ ...formData.value, enabled: true }).then((product) =>
    createProductVendorApi(
      {
        productId: product.id,
        vendorId: props.vendorId,
        currencyId: props.currencyId,
        enabled: true,
      },
      'product'
    ).then((link) => {
      isDrawerOpen.value = false
      emit('refresh', { product, link })
    })
  )
}
</script>
