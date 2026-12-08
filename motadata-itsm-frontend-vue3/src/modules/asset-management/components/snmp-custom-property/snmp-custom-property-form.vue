<template>
  <MRow :gutter="0">
    <MCol>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            :label="t('name')"
            rules="required|short_text"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="system-oid-input"
            v-model="formData.systemOid"
            :placeholder="tc('system_oid')"
            :label="t('system_oid')"
            rules="required|system_oid"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol v-if="hasAssetModule" :size="6">
          <FlotoFormItem :label="tc('asset_type')">
            <FlotoAssetTypePicker
              id="asset-type-id-picker"
              v-model="formData.assetTypeId"
              as-input
              mandatory
              :available-asset-type="getAssetTypeSystemName.snmp_devices"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="hasCmdbModule" :size="6">
          <FlotoFormItem :label="tc('ci_type')">
            <FlotoCITypePicker
              id="ci-type-id-picker"
              v-model="formData.ciTypeId"
              as-input
              :available-ci-type="['Network Devices', 'Printers']"
              mandatory
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <div :style="{ position: 'relative' }">
            <ManufacturerDrawer
              :style="
                isRtl
                  ? { position: 'absolute', left: '0', zIndex: '9' }
                  : { position: 'absolute', right: '0', zIndex: '9' }
              "
              @refresh="manufacturerRenderCount = manufacturerRenderCount + 1"
            />
            <FlotoFormItem :label="tc('manufacturer')">
              <ManufacturerPicker
                id="manufacture-id-picker"
                :key="manufacturerRenderCount"
                v-model="formData.manufacturerId"
                as-input
              />
            </FlotoFormItem>
          </div>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description')"
            :label="t('description')"
            :rows="3"
            type="textarea"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import ManufacturerDrawer from '@/components/item-creation-forms/manufacturer-drawer.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import Constants from '@constants'

defineOptions({ name: 'SnmpCustomPropertyForm' })

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  formData: { type: Object, required: true },
})

const manufacturerRenderCount = ref(1)

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})
</script>
