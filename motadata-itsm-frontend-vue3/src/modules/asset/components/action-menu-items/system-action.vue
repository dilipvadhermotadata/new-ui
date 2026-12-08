<template>
  <FlotoAnchorLink :aria-label="t(displayKey)" @click="triggerAction">
    <MIcon :name="iconName" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t(displayKey) }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon :name="iconName" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_system_action', {
            action: tc(displayKey),
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { successToast, errorToast } from '@motadata/ui'
import { systemActionApi } from '@modules/asset/asset-api'

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  systemAction: { type: String, required: true },
  iconName: { type: String, default: '' },
  fetchFn: { type: Function, default: undefined },
  // Optional i18n key for the displayed label/aria/confirm-modal text.
  // Lets callers send a canonical backend verb (e.g. "restart") while
  // showing a product-conventional label (e.g. "reboot"). Bug 41929.
  labelKey: { type: String, default: '' },
})

const displayKey = computed(() => props.labelKey || props.systemAction)

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const selectedNetworks = ref([])
const networkProcessing = ref(false)

const handleConfirmAction = () => {
  emit('done')
  const apiFn = props.fetchFn ? props.fetchFn : systemActionApi
  apiFn(props.systemAction, props.resourceId)
    .then((response) => {
      if (response.networkError) {
        showModal.value = false
      } else {
        showModal.value = false
        successToast(tc('system_action_submitted_successfully'))
      }
    })
    .catch((e) => {
      showModal.value = false
      errorToast(((e.response || {}).data || {}).userMessage)
    })
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
