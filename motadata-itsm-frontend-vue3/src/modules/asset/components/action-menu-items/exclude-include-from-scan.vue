<template>
  <FlotoAnchorLink
    :aria-label="`${asset.excludedFromScan ? t('include_in_scan') : t('exclude_from_scan')}`"
    @click="triggerAction"
  >
    <MIcon v-if="asset.excludedFromScan" name="plus-square" class="text-neutral-light mr-2" />
    <MIcon v-else name="minus-square" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ asset.excludedFromScan ? t('include_in_scan') : t('exclude_from_scan') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon
          v-if="asset.excludedFromScan"
          name="plus-square"
          class="w-full text-primary"
          size="2x"
        />
        <MIcon v-else name="minus-square" class="w-full text-secondary-orange" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t(asset.excludedFromScan ? 'confirm_include_in_scan' : 'confirm_exclude_from_scan', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ExcludeIncludeFromScan' })

const props = defineProps({
  moduleName: { type: String, required: true },
  asset: {
    type: Object,
    default() {
      return {}
    },
  },
  handleExcludeIncludeAction: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleExcludeIncludeAction) {
    processing.value = true
    props
      .handleExcludeIncludeAction()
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
