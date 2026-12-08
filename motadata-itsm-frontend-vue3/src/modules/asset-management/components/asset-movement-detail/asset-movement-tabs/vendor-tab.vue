<template>
  <div class="flex flex-1 flex-col overflow-x-hidden">
    <FlotoForm>
      <MRow :gutter="0" class="flex-1">
        <template v-if="resource.movementType !== 'asset_transfer'">
          <MDivider class="mt-0 mb-2" />
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2" :size="4">
                <FlotoFormItemReadOnly :model-value="vendor.displayName" :label="`${tc('name')}`">
                  {{ vendor.displayName || '---' }}
                </FlotoFormItemReadOnly>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItemReadOnly
                  :model-value="vendor.contactPerson"
                  :label="`${tc('asset_enum.mobile')}`"
                >
                  <span class="ltr-value">{{ vendor.contactPerson || '---' }}</span>
                </FlotoFormItemReadOnly>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItemReadOnly :model-value="vendor.email" :label="`${tc('email')}`">
                  {{ vendor.email || '---' }}
                </FlotoFormItemReadOnly>
              </MCol>
            </MRow>
          </MCol>
          <MDivider />
        </template>
        <MCol :size="6" class="mt-2">
          <MRow v-if="resource.movementType !== 'asset_transfer'" :gutter="0">
            <MCol class="mx-2">
              <h6 class="text-neutral-light flex justify-between cursor-pointer items-center">
                {{ tc('address') }}
              </h6>
            </MCol>
            <MDivider class="mt-0 mb-2" />
          </MRow>
          <MRow :gutter="0">
            <MCol class="mx-2">
              <AddressForm key="shipping" :model-value="vendor.address" disabled />
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import AddressForm from '@/components/address-form.vue'

defineOptions({
  name: 'VendorTab',
})

const props = defineProps({
  resource: { type: Object, required: true },
})

// Composables
const { tc } = useI18n()

// State
const vendor = ref({})

watch(
  () => props.resource.vendorId,
  (vendorId) => {
    vendor.value = {}
    if (vendorId && props.resource.movementType !== 'asset_transfer') {
      getVendorCatalogsApi({ ids: [vendorId] }).then(({ items }) => {
        vendor.value = items[0] || {}
      })
    }
  },
  { immediate: true }
)
</script>
