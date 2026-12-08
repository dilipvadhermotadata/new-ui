<template>
  <FlotoAnchorLink
    :aria-label="`${__t('discover_new_asset', { asset: assetCiTitle })}`"
    @click="triggerAction"
  >
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" class="small-icon-button" size="small">
          <MIcon name="search-plus" size="lg" />
        </MButton>
      </template>
      {{ __t('discover_new_asset', { asset: assetCiTitle }) }}
    </MTooltip>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="search-plus" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ currentConfirmMessage }}
      </template>
      <template v-slot:actions="{ processing: loading, success, cancel }">
        <MButton id="yes-btn" :loading="loading" @click.stop="success">
          {{ t('yes') }}
        </MButton>
        <MButton
          v-if="!loading"
          id="no-addinstage-btn"
          variant="default"
          @click.stop="confirmAddInStage"
        >
          {{ __t('no_add_in_stage') }}
        </MButton>
        <MButton v-if="!loading" id="cancel-btn" variant="default" @click.stop="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { assetCiTitle as getAssetCiTitle } from '../../../helpers/asset-ci-label'

defineOptions({
  name: 'DiscoverNewAsset',
})

const { t, __t } = useI18n()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  handleScanNewAsset: { type: Function, default: undefined },
  confirmMessage: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const assetCiTitle = computed(() => {
  return getAssetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

const currentConfirmMessage = computed(() => {
  return props.confirmMessage || t('ask_newly_scanned_asset')
})

const handleConfirmAction = (scanPurpose = true) => {
  emit('done')
  if (props.handleScanNewAsset) {
    processing.value = true
    props
      .handleScanNewAsset(scanPurpose)
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
  }
}

const confirmAddInStage = () => {
  handleConfirmAction(false)
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
