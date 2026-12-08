<template>
  <FlotoAnchorLink :aria-label="t('archive')" @click="triggerAction">
    <MIcon name="archive" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('archive') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="file-archive" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        <span>
          {{
            t('confirm_archive', {
              resource: tc(moduleName),
            })
          }}
          <template v-if="showWarning">
            <br />
            <br />
            <span>
              <FlotoFormItem id="archive-associated-agents" :style="{ marginBottom: '-6px' }">
                <MCheckbox v-model:checked="archiveAgent" :style="{ lineHeight: '20px' }">
                  {{ tc('remove_associated_agent') }}
                </MCheckbox>
              </FlotoFormItem>
            </span>
          </template>
        </span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Bus from '@utils/emitter'
import Constants from '@/constants'

defineOptions({ name: 'Archive' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
  assetOrigin: { type: String, default: undefined },
  isDetail: { type: Boolean, default: false },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const archiveAgent = ref(true)

const showWarning = computed(() => {
  if (props.moduleName === Constants.ASSET_HARDWARE) {
    if (props.isDetail === true) {
      if (props.assetOrigin === 'agent') {
        return true
      }
      return false
    }
    return true
  }
  return false
})

onMounted(() => {
  if (props.bindShortcut) {
    const archiveHandler = () => {
      triggerAction()
    }
    Bus.on('archive', archiveHandler)
    onBeforeUnmount(() => {
      Bus.off('archive', archiveHandler)
    })
  }
})

function handleConfirmAction() {
  emit('done', archiveAgent.value)
  if (props.handleArchiveItems) {
    processing.value = true
    props
      .handleArchiveItems(archiveAgent.value)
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
    archiveAgent.value = true
    showModal.value = true
  }, 400)
}
</script>
