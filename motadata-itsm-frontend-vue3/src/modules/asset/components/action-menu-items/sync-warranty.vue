<template>
  <FlotoAnchorLink :aria-label="`${t('sync_warranty')}`" @click="triggerAction">
    <MIcon name="warrantySync" class="action-menu-icon" size="lg" />
    <span class="ml-1 action-menu-text">
      {{ t('sync_warranty') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="warrantySync" size="2x" />
      </template>
      <template v-slot:message>
        <div class="flex flex-col">
          <div class="mb-2">
            {{
              t('confirm_sync_warranty', {
                resource: tc(moduleName, 2),
              })
            }}
          </div>
          <WarrantySyncPicker
            v-model="formData.warrantySyncId"
            class="mb-2"
            as-input
            searchable
            mandatory
            only-enabled-allowed
            :module-name="moduleName"
            :allow-clear="false"
          />
        </div>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import WarrantySyncPicker from '@components/data-picker/warranty-sync-picker.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  assetId: { type: [String, Number], default: undefined },
  bindShortcut: { type: Boolean, default: false },
  handleSyncWarranty: { type: Function, required: true },
})

const emit = defineEmits(['done', 'trigger'])

defineOptions({ name: 'SyncWarranty' })

const showModal = ref(false)
const processing = ref(false)
const formData = reactive({})

const { t, tc } = useI18n()

const handleConfirmAction = () => {
  if (!formData.warrantySyncId) {
    return
  }
  processing.value = true
  props
    .handleSyncWarranty(formData.warrantySyncId)
    .then((res) => {
      emit('done')
      showModal.value = false
    })
    .catch(() => {
      showModal.value = false
    })
    .finally(() => {
      processing.value = false
    })
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    delete formData.warrantySyncId
    showModal.value = true
  }, 400)
}
</script>
