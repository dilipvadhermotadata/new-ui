<template>
  <FlotoAnchorLink :aria-label="t('archive')" @click="triggerAction">
    <MIcon name="file-archive" class="action-menu-icon" />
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
          <template v-if="showEndpointScopeOption">
            <br />
            <br />
            <span>
              <FlotoFormItem id="archive-endpoint-scope" :style="{ marginBottom: '-6px' }">
                <MCheckbox v-model:checked="archiveEndPointScope" :style="{ lineHeight: '20px' }">
                  {{ tc('remove_agent_from_endpoint_scope') }}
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
import Bus from '@utils/emitter'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({
  name: 'Archive',
})

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)
const archiveEndPointScope = ref(true)

const showEndpointScopeOption = computed(() => props.moduleName === Constants.AGENT)

const handleConfirmAction = () => {
  // Modules without the checkbox must not send the flag at all.
  const scope = showEndpointScopeOption.value ? archiveEndPointScope.value : undefined
  emit('done', scope)
  if (props.handleArchiveItems) {
    processing.value = true
    props
      .handleArchiveItems(scope)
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
    archiveEndPointScope.value = true
    showModal.value = true
  }, 400)
}

let archiveHandler
onMounted(() => {
  if (props.bindShortcut) {
    archiveHandler = (e) => {
      triggerAction()
    }
    Bus.$on('archive', archiveHandler)
  }
})

onBeforeUnmount(() => {
  if (archiveHandler) {
    Bus.$off('archive', archiveHandler)
  }
})
</script>
