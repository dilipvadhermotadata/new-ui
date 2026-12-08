<template>
  <FlotoAnchorLink :aria-label="`${t('print_qrcode')}`" @click="triggerAction">
    <MIcon name="qrcode" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('print_qrcode') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="qrcode" size="2x" />
      </template>
      <template v-slot:message>
        <div class="flex flex-col">
          <div class="mb-2">
            {{
              t('confirm_print_qrcode', {
                resource: tc(moduleName, 2),
              })
            }}
          </div>
          <QRCodeLabelTemplatePicker
            v-model="formData.templateId"
            class="mb-2"
            as-input
            searchable
            mandatory
            :module-name="moduleName"
            :allow-clear="false"
          />
          <small
            ><i class="text-secondary-orange"
              >{{ tc('note') }}: {{ tc('print_qrcode_note') }}</i
            ></small
          >
        </div>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import QRCodeLabelTemplatePicker from '@components/data-picker/qr-code-label-template-picker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'GenerateQrcode' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleGenerateQrcode: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)
const formData = ref({})

const { t, tc } = useI18n()

function handleConfirmAction() {
  if (!formData.value.templateId) {
    return
  }
  emit('done')
  if (props.handleGenerateQrcode) {
    processing.value = true
    props
      .handleGenerateQrcode(formData.value.templateId)
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    formData.value = {}
    showModal.value = true
  }, 400)
}
</script>
