<template>
  <FlotoAnchorLink :aria-label="__t('import_users')" @click="triggerAction">
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" class="small-icon-button cursor-pointer">
          <MIcon name="file-import" size="lg" />
        </MButton>

        <FlotoConfirmModal
          :open="showModal"
          prevent-auto-close-on-confirm
          :processing="processing"
          @cancel="showModal = false"
          @confirm="handleConfirmAction"
        >
          <template v-slot:icon>
            <MIcon name="file-import" class="mx-2 cursor-pointer text-primary" size="2x" />
          </template>
          <template v-slot:message>
            {{ t('confirm_import') }}
          </template>
        </FlotoConfirmModal>
      </template>
      {{ __t('import_users') }}
    </MTooltip>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ImportLdapUser' })

const props = defineProps({
  handleImportUser: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, __t } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleImportUser) {
    processing.value = true
    props
      .handleImportUser()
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
