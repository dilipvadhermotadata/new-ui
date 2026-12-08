<template>
  <FlotoAnchorLink :aria-label="tc('anonymize')" @click="triggerAction">
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" :shadow="false" class="small-icon-button">
          <MIcon
            :id="`anonymize-${type}-${user.name}`"
            class="mx-1"
            name="anonymize-user"
            size="lg"
          />
        </MButton>
      </template>
      {{ tc('anonymize') }}
    </MTooltip>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <MRow>
        <MCol :size="24" class="flex justify-center">
          <MCol :size="3" class="icon-container">
            <MIcon name="anonymize-user" class="w-full text-primary" size="2x" />
          </MCol>
          <MCol :size="21" class="flex flex-col justify-center items-center text-secondary-red">
            {{
              t('confirm_anonymize_item', {
                resource: tc(type, 2),
              })
            }}
          </MCol>
        </MCol>
      </MRow>
      <template #actions>
        <MButton id="yes-btn" :loading="processing" @click="handleConfirmAction">
          {{ tc('anonymize') }}
        </MButton>
        <MButton
          v-if="!processing"
          id="no-btn"
          class="mx-1"
          variant="default"
          @click.stop="showModal = false"
        >
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { bulkUpdateAnonymizeApi } from '../users-api'

defineOptions({ name: 'AnonymizeBtn' })

const props = defineProps({
  type: { type: String, required: true },
  user: { type: Object, required: true },
})

const emit = defineEmits(['trigger', 'refresh', 'bulk-update-error'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  processing.value = true
  anonymizeUser()
    .then(() => {
      showModal.value = false
    })
    .finally(() => {
      processing.value = false
      showModal.value = false
    })
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hidden
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function anonymizeUser() {
  return bulkUpdateAnonymizeApi(
    props.type,
    [props.user.id],
    { anonymizeStatus: 'requested' },
    true
  ).then((response) => {
    if (response.failed.length) {
      handleFailedResponse([props.user], response.failed)
    }
    emit('refresh')
  })
}

function handleFailedResponse(users, failed) {
  const items = failed
    .map((f) => {
      const i = users.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
