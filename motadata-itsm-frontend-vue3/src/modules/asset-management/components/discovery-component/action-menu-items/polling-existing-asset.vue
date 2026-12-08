<template>
  <FlotoAnchorLink
    :aria-label="`${
      currentScanType === __t('poll_existing_asset') ? __t('poll_existing') : __t('ping_existing')
    } ${assetCiTitle}`"
    @click="triggerAction"
  >
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" class="small-icon-button" size="small">
          <MIcon size="lg" :name="scanTypeIcon" />
        </MButton>
      </template>
      {{
        currentScanType === __t('poll_existing_asset') ? __t('poll_existing') : __t('ping_existing')
      }}
      {{ assetCiTitle }}
    </MTooltip>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon :name="scanTypeIcon" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ currentConfirmMessage }}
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
  name: 'PollingExistingAsset',
})

const { t, __t } = useI18n()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  handleScanExistingAsset: { type: Function, default: undefined },
  scanType: {
    type: String,
    default: undefined,
  },
  scanTypeIcon: { type: String, default: 'search' },
  confirmMessage: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

const currentScanType = computed(() => {
  return props.scanType || __t('poll_existing_asset')
})

const currentConfirmMessage = computed(() => {
  return props.confirmMessage || t('confirm_existing_asset')
})

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const assetCiTitle = computed(() => {
  return getAssetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

const handleConfirmAction = () => {
  emit('done')
  if (props.handleScanExistingAsset) {
    processing.value = true
    props
      .handleScanExistingAsset()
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

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
