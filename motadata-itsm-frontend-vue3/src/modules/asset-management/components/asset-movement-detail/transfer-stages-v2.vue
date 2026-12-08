<template>
  <DetailStageStepper :stages="stages" :current-key="stageKey" final-key="complete" />
</template>

<script setup>
import { computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailStageStepper from '@/components/detail-card/detail-stage-stepper.vue'
import { useAssetMovementStatus } from '@/modules/asset-management/composables/useAssetMovementStatus'

// Display only, as change/release: the status moves from the header and sidebar.
defineOptions({ name: 'AssetTransferStagesV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { stageKey } = useAssetMovementStatus(toRef(props, 'resource'), toRef(props, 'moduleName'))

const stages = computed(() => [
  { key: 'request_transfer', text: t('request_transfer'), icon: 'request-transfer' },
  { key: 'transfer_approval', text: tc('transfer_approval'), icon: 'transfer-approval' },
  { key: 'initiate_transfer', text: tc('initiate_transfer'), icon: 'initiate-transfer' },
  { key: 'receive_transfer', text: tc('receive_transfer'), icon: 'receive-transfer' },
  // A temporary transfer comes back, so it walks the return leg too.
  ...(props.resource.returnableType === 'temporary_transfer'
    ? [
        { key: 'request_return', text: tc('request_return'), icon: 'request-return' },
        { key: 'return_approval', text: tc('return_approval'), icon: 'transfer-approval' },
        { key: 'initiate_return', text: tc('initiate_return'), icon: 'initiate-transfer' },
        { key: 'receive_return', text: tc('receive_return'), icon: 'receive-transfer' },
      ]
    : []),
  { key: 'complete', text: t('complete'), icon: 'transfer-complete' },
])
</script>
