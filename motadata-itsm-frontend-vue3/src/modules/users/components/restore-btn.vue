<template>
  <FlotoAnchorLink :aria-label="tc('restore')" @click="triggerAction">
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" :shadow="false" class="small-icon-button">
          <MIcon :id="`restore-details-${type}-${user.name}`" name="trash-undo-alt" size="lg" />
        </MButton>
      </template>
      {{ tc('restore') }}
    </MTooltip>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <MRow>
        <MCol :span="24" class="!flex !justify-center">
          <MCol :span="3" class="icon-container">
            <MIcon name="trash-undo-alt" class="w-full text-primary" size="2x" />
          </MCol>
          <MCol
            v-if="saveAndRestore"
            :span="21"
            class="!flex !flex-col !justify-center !items-center"
          >
            <FlotoForm ref="formRef">
              <MCol :span="24">
                <FlotoFormItem
                  id="email"
                  v-model="formData.email"
                  :wrapper-col="{ xs: 5 }"
                  rules="email"
                  :placeholder="tc('email')"
                  :label="tc('email')"
                />
              </MCol>
              <MCol :span="24">
                <FlotoFormItem
                  id="logon-name"
                  v-model="formData.userLogOnName"
                  name="logon-name"
                  :disabled="formData.ldapUser"
                  :label="__t('logon_name')"
                  :placeholder="__t('logon_name')"
                />
              </MCol>
              <template v-slot:submit><span /></template>
            </FlotoForm>
          </MCol>
          <MCol v-else :span="21" class="!flex !flex-col !justify-center !items-center">
            {{
              t('confirm_restore_item', {
                resource: tc(type, 2),
              })
            }}
          </MCol>
        </MCol>
      </MRow>
      <template #actions>
        <MButton
          v-if="saveAndRestore"
          id="yes-btn"
          :loading="processing"
          :disabled="buttonDisabled"
          @click="handleConfirmAction"
        >
          {{ t('update_and_restore') }}
        </MButton>
        <MButton v-else id="yes-btn" :loading="processing" @click="handleConfirmAction">
          {{ tc('restore') }}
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
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { restoreUsersApi } from '../users-api'

defineOptions({ name: 'RestoreBtn' })

const props = defineProps({
  type: { type: String, required: true },
  user: { type: Object, required: true },
})

const emit = defineEmits(['trigger', 'refresh', 'bulk-update-error'])

const { t, tc, __t } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const formData = reactive({})
const formRef = ref(null)

const saveAndRestore = computed(
  () => props.user.userType === 'technician' && !(props.user.userLogOnName || props.user.email)
)

const buttonDisabled = computed(() => {
  const userLogOnName = (formData.userLogOnName || '').trim()
  const email = (formData.email || '').trim()
  return !(userLogOnName || email)
})

function handleConfirmAction() {
  if (saveAndRestore.value) {
    formRef.value.validate().then(() => {
      processing.value = true
      restoreUser({ ...formData })
        .then(() => {
          showModal.value = false
          Object.keys(formData).forEach((key) => delete formData[key])
        })
        .finally(() => {
          processing.value = false
          showModal.value = false
          Object.keys(formData).forEach((key) => delete formData[key])
        })
    })
  } else {
    processing.value = true
    restoreUser()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hidden
  setTimeout(() => {
    showModal.value = true
    Object.keys(formData).forEach((key) => delete formData[key])
  }, 400)
}

function restoreUser(data = {}) {
  return restoreUsersApi(props.type, [props.user.id], data, true).then((response) => {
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
