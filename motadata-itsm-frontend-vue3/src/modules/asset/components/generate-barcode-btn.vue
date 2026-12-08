<template>
  <MPopover
    :ref="`popover-${guid}`"
    :key="rendorCount"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
    @show="handleOpen"
    @hide="handleHide"
  >
    <template #trigger>
      <MButton
        variant="neutral-lighter"
        class="text-neutral"
        :shadow="false"
        shape="circle"
        :aria-label="t('generate_barcode')"
      >
        <MTooltip>
          <template #trigger>
            <a>
              <MIcon name="barcode" size="md" />
            </a>
          </template>
          {{ t('generate_barcode') }}
        </MTooltip>
      </MButton>
    </template>
    <template #content>
      <h6>{{ t('generate_barcode') }}</h6>
      <FlotoForm ref="formRef" @submit="handleFormSubmit">
        <FlotoFormItem
          v-model="count"
          :placeholder="t('total_count')"
          :label="t('total_count')"
          rules="nonzero|required|numeric|max_value:100|min_value:1"
          type="number"
          :precision="0"
        >
        </FlotoFormItem>
        <FlotoFormItem
          v-if="tenantData && tenantData.barcodeGenerationStrategy === 'asset_type_wise'"
          :placeholder="`${t('asset_type')}`"
          :label="`${t('asset_type')}`"
        >
          <FlotoAssetTypePicker
            v-model="assetTypeId"
            as-input
            :available-asset-type="getAssetTypeSystemName[moduleName]"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-if="tenantData && tenantData.barcodeGenerationStrategy === 'location_wise'"
          :placeholder="`${t('location')}`"
          :label="`${t('location')}`"
        >
          <FlotoLocationPicker v-model="locationId" as-input />
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="flex justify-end">
            <MButton type="submit" :loading="porcessing">
              {{ t('generate') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { gotToPrint } from '@utils/barcode'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { generateBarcodeApi } from '../asset-api'
import { handleStoreFocus, handleHidePopOver } from '@utils/focus'
import { generateId } from '@utils/id'

defineOptions({
  name: 'GenerateBarcodeBtn',
})

// Inject
const popupContext = inject('popupContext')

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
})

// Composables
const { t } = useI18n()
const instance = getCurrentInstance()

// Template refs
const formRef = ref(null)

// Reactive data
const initialFocusedElement = ref(undefined)
const count = ref(undefined)
const assetTypeId = ref(undefined)
const locationId = ref(undefined)
const porcessing = ref(false)
const model = ref(undefined)
const rendorCount = ref(1)
const tenantData = ref({})

// Constants
const guid = generateId()

// Methods
const handleOpen = () => {
  handleStoreFocus(instance?.proxy, guid, 'formRef')
}

const handleHide = () => {
  handleHidePopOver(instance?.proxy, guid, initialFocusedElement.value)
}

const getTenantPreferenceData = () => {
  getTenantPrefrencesApi().then((data) => {
    tenantData.value = data
  })
}

const handleFormSubmit = () => {
  porcessing.value = true
  generateBarcodeApi(
    {
      totalCount: count.value,
      assetTypeId: assetTypeId.value,
      locationId: locationId.value,
    },
    props.moduleName
  ).then((response) => {
    gotToPrint({ barcodes: response })
    // printAllBarcodes(response)
    porcessing.value = false
    rendorCount.value = rendorCount.value + 1
  })
}

// Lifecycle
onMounted(() => {
  getTenantPreferenceData()
})
</script>
