<template>
  <a @click="handleTrigger">
    <slot>
      <MButton variant="default">
        {{ t('regenerate') }}
      </MButton>
    </slot>
    <FlotoDrawerForm width="40%" :open="isDrawerOpen" @cancel="cancelAction">
      <template v-slot:header>
        {{ `${t('recovery_code')}` }}
      </template>
      <MRow>
        <MCol>
          <div class="mb-2">
            Recovery codes are used to access your account when you cannot receive codes from your
            authentication app.
          </div>
          <div>
            We strongly recommend that you copy or download your recovery codes and keep them safe.
          </div>
          <div class="w-1/2 flex flex-col">
            <div class="mt-2 py-1 flex flex-col space-between rounded bordered border-1 solid">
              <div v-for="chunkCode in mfaRecoveryCode" :key="chunkCode" class="px-1 flex flex-1">
                <span v-for="code in chunkCode" :key="code" class="px-1 rounded flex flex-1">
                  {{ code }}
                </span>
              </div>
            </div>
            <div class="justify-center my-2 flex flex-1">
              <MButton variant="default" class="mx-1" @click="handleDownload"> Download </MButton>
              <MButton variant="default" class="mx-1" @click="handleCopy"> Copy </MButton>
            </div>
          </div>
        </MCol>
      </MRow>
      <template v-slot:actions="{ hide }">
        <MButton id="cancel-btn" @click="hide">
          {{ t('close') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="confirmProcessing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="key" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_regenerate_item', {
            item: `${t('recovery_code')}`,
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import Chunk from 'lodash/chunk'
import { mfaRegenerateRecoveyCodeApi } from '@src/modules/users/users-api'
import { useAuthStore } from '@state/auth/authStore'
import { getDecryptedPassword } from '@utils/password'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'RegenerateRecoveryCodeActionDrawer',
})

const { t } = useI18n()

const isDrawerOpen = ref(false)
const showModal = ref(false)
const mfaRecoveryCode = ref([])
const copyText = ref('')
const confirmProcessing = ref(false)

const authStore = useAuthStore()
const accessToken = computed(() => authStore.accessToken)

function cancelAction() {
  isDrawerOpen.value = false
}

function handleTrigger() {
  showModal.value = true
}

function handleConfirmAction() {
  confirmProcessing.value = true
  mfaRegenerateRecoveyCodeApi(accessToken.value)
    .then((data) => {
      showModal.value = false
      isDrawerOpen.value = true
      const recoveryCodes = data.mfaRecoveryCode || []
      const decrypted = recoveryCodes.map((i) => getDecryptedPassword(i))
      mfaRecoveryCode.value = Chunk(decrypted, 2)
      copyText.value = decrypted.reduce((result, code) => {
        return `${result ? `${result}\n${code}` : `${code}`}`
      }, '')
    })
    .finally(() => {
      showModal.value = false
      confirmProcessing.value = false
    })
}

function handleDownload() {
  window.open(`api/analytics/download/user/mfarecoverycode?mid=${accessToken.value}`, '__blank')
}

function handleCopy() {
  copyToClipboard(copyText.value)
}
</script>
