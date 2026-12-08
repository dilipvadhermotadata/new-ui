<template>
  <a @click="triggerAction">
    <MButton> {{ t('cancel_order') }} </MButton>
    <FlotoConfirmModal
      v-model="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="times" class="w-full text-secondary-red" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_cancel', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getPurchaseStatusSystemName } from '../helpers/status'
import { useStatusComputed } from '@/state/status/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CancelPurchaseBtn' })

const props = defineProps({
  moduleName: { type: String, required: true },
  updateApi: { type: Function, required: true },
  purchase: { type: Object, required: true },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

const statusName = getPurchaseStatusSystemName
const statusComputed = useStatusComputed()

const cancelStatusId = computed(() => {
  const finderKey = `${props.moduleName}FindStatus`
  const finderComputed = statusComputed[finderKey]
  const finder = finderComputed && finderComputed.value
  const found = finder ? finder(statusName['cancelled']) : undefined
  return found ? found.id : undefined
})

function handleConfirmAction() {
  emit('done')
  if (props.updateApi) {
    processing.value = true
    props
      .updateApi({ statusId: cancelStatusId.value })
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
