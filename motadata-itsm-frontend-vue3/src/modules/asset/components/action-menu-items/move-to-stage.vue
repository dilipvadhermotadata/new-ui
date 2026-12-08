<template>
  <FlotoAnchorLink :aria-label="t('move_to_stage')" style="display: flex" @click="triggerAction">
    <CustomIcon class="mr-2 action-menu-icon" name="moveToStage" size="sm" />
    <!-- <MIcon name="file-archive" class="action-menu-icon" /> -->
    <div class="action-menu-text flex flex-1">
      {{ t('move_to_stage') }}
    </div>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <CustomIcon name="moveToStage" />
        <!-- <MIcon name="file-archive" class="w-full text-primary" size="2x" /> -->
      </template>
      <template v-slot:message>
        {{
          t('confirm_move_to_stage', {
            resource: tc(moduleName, 2),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, inject } from 'vue'
import CustomIcon from '@components/custom-icon/custom-icon.vue'
import { getAssetTypeRestFromModule } from '../../helpers/asset-type'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleMoveToStage: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleMoveToStage) {
    processing.value = true
    props
      .handleMoveToStage({
        type: getAssetTypeRestFromModule[props.moduleName],
        ...(props.moduleName === Constants.CMDB
          ? {
              ciInReview: true,
            }
          : {
              inReview: true,
            }),
      })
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

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
