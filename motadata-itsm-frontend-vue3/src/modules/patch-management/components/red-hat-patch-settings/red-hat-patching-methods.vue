<template>
  <MRow :gutter="0">
    <MCol :size="6">
      <FlotoForm layout="vertical">
        <MRow>
          <MCol :size="12">
            <FlotoFormItem id="red-hatp-patching-method" :label="__t('red_hat_patching_method')">
              <MRadioGroup
                v-model="formData.performRedHatPatchManagementThroughSatelliteServer"
                :options="redHatPatchingMethodOptions"
                @change="onRedHatMethodChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MDivider />
        <template v-slot:submit>
          <span />
        </template>
      </FlotoForm>
      <FlotoConfirmModal
        :open="showModal"
        prevent-auto-close-on-confirm
        :processing="processing"
        @cancel="hideConfirmation"
        @confirm="handleConfirmAction"
      >
        <template v-slot:icon>
          <MIcon
            name="exclamation-circle"
            class="w-full text-secondary-orange justify-center flex"
            size="3x"
          />
        </template>
        <template v-slot:message>
          {{ t('red_hat_patching_method_update') }}
        </template>
      </FlotoConfirmModal>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RedHatPatchingMethods' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  updateFn: { type: Function, required: true },
})

const { t, tc, __t } = useI18n()

const redHatPatchingMethodOptions = [
  { text: tc('agent_nomination'), value: false },
  { text: tc('satellite_server'), value: true },
]
const processing = ref(false)
const showModal = ref(false)
const previousValue = ref(props.defaultValue.performRedHatPatchManagementThroughSatelliteServer)
const formData = reactive({ ...props.defaultValue })

watch(
  () => props.defaultValue,
  (newValue) => {
    Object.assign(formData, newValue)
    previousValue.value = newValue.performRedHatPatchManagementThroughSatelliteServer
  },
  { immediate: true, deep: true }
)

function onRedHatMethodChange() {
  showModal.value = true
}

function hideConfirmation() {
  showModal.value = false
  formData.performRedHatPatchManagementThroughSatelliteServer = previousValue.value
}

function handleConfirmAction() {
  processing.value = true
  props
    .updateFn(formData)
    .then(() => {
      processing.value = false
      showModal.value = false
      previousValue.value = formData.performRedHatPatchManagementThroughSatelliteServer
    })
    .catch(() => {
      processing.value = false
    })
}
</script>
