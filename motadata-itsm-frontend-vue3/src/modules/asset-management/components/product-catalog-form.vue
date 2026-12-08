<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size class="px-2">
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="display-name-input"
            v-model="formData.displayName"
            :placeholder="t('name')"
            :label="t('name')"
            rules="required|short_text"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="product-typr-picker"
            v-model="formData.productType"
            :label="tc('product_type')"
            rules="required|nonzero"
          >
            <ProductTypePicker
              v-model="formData.productType"
              :validate-archived-value="true"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="manufacturer-picker"
            v-model="formData.manufacturer"
            :label="tc('manufacturer')"
          >
            <ManufacturerPicker v-model="formData.manufacturer" as-input />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description')"
        :label="t('description')"
        :rows="5"
        type="textarea"
      />
      <div class="-mx-2">
        <FormConsumer
          v-if="customFields.length"
          v-model="formData.fieldValueDetails"
          :module-name="constants.PRODUCT"
          :form-fields="customFields"
          :avoid-default-value="Boolean(formData.id)"
          :with-submit="false"
        />
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import FormConsumer from '@/components/form-consumer.vue'
import ProductTypePicker from '@/components/data-picker/product-type-picker.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import { useFormComputed, useFormMethods } from '@/state/form'

defineOptions({
  name: 'ProductCatalogForm',
})

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc } = useI18n()
const { productForm } = useFormComputed()
const { fetchProductForm } = useFormMethods()

const customFields = computed(() => {
  return productForm.value?.fields || []
})

// Fetch here so the form works outside asset-management (e.g. PO add-product drawer)
onMounted(() => {
  fetchProductForm()
})
</script>
