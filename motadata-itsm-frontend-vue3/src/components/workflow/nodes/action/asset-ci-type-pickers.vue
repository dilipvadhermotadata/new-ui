<template>
  <div>
    <div v-if="isAssetModule" class="mb-4">
      <FlotoFormItem :label="t('asset_type')" rules="required|nonzero" :model-value="assetTypeId">
        <FlotoAssetTypePicker
          :model-value="assetTypeId"
          mandatory
          as-input
          :system-name="availableAssetType"
          :available-asset-type="availableAssetType"
          @update:model-value="emit('update:assetTypeId', $event)"
        />
      </FlotoFormItem>
    </div>
    <div v-if="isCmdbModule" class="mb-4">
      <FlotoFormItem :label="t('ci_type')" rules="required" :model-value="ciTypeId">
        <FlotoCITypePicker
          :model-value="ciTypeId"
          mandatory
          as-input
          @update:model-value="emit('update:ciTypeId', $event)"
        />
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

// The asset-type / CI-type scope pickers every record drawer shows above its
// form. One place for the labels, rules and picker props instead of three.
defineOptions({ name: 'AssetCiTypePickers' })

defineProps({
  assetTypeId: { type: [Number, String], default: undefined },
  ciTypeId: { type: [Number, String], default: undefined },
  isAssetModule: { type: Boolean, default: false },
  isCmdbModule: { type: Boolean, default: false },
  availableAssetType: { type: String, default: undefined },
})

const emit = defineEmits(['update:assetTypeId', 'update:ciTypeId'])

const { t } = useI18n()
</script>
