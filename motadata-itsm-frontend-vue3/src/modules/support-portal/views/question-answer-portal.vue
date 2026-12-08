<template>
  <FlotoFixedView>
    <MRow class="h-100" :gutter="0">
      <MCol :size="12" class="flex flex-col h-100">
        <div class="px-4">
          <MCol :sm="4" :size="12">
            <FlotoPageHeader
              :title="
                selfServiceType === 'reset_password'
                  ? t('header_reset_password')
                  : t('header_unlock_account')
              "
              use-divider
            >
              <span class="text-neutral">{{ t('answer_questions') }} {{ ':' }}</span>
            </FlotoPageHeader>
          </MCol>
          <FlotoScrollView :sm="4" :size="12">
            <FlotoContentLoader :loading="loading">
              <FlotoForm @submit="verifyAnswer">
                <MRow :gutter="0" class="px-4">
                  <MCol :sm="4" :size="12">
                    <FlotoFormItem
                      v-model="configuredQuestions[index]"
                      disabled
                      :label="`${t('question_number', { number: index + 1 })}`"
                    />
                  </MCol>
                </MRow>
                <MRow :gutter="0" class="px-4">
                  <MCol :sm="4" :size="12">
                    <PasswordInput
                      v-model="answer"
                      :placeholder="t('answer')"
                      :label="t('answer')"
                      rules="min:5|required|short_text"
                    >
                    </PasswordInput>
                  </MCol>
                </MRow>
                <template v-slot:submit>
                  <MRow :gutter="0" class="px-4 !mt-2 text-right">
                    <MCol :sm="4" :size="12">
                      <MButton class="mr-2" type="submit" :loading="inProgress" outline>
                        {{ t('verify') }}
                      </MButton>
                      <FlotoLink
                        class="mr-1"
                        as-button
                        outline
                        :to="modulesStore.getRoute('self-service')"
                      >
                        {{ t('cancel') }}
                      </FlotoLink>
                    </MCol>
                  </MRow>
                </template>
              </FlotoForm>
            </FlotoContentLoader>
          </FlotoScrollView>
        </div>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { useModules } from '@/composables/useModules'
import { validateAnswerApi, unlockAccountApi } from '../support-portal-api'
import PasswordInput from '@components/password-input.vue'
import { useI18n } from '@composables/useI18n'

defineOptions({
  name: 'QuestionAnswerPortal',
})

// Composables
const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const modules = useModules()
const { t } = useI18n()

const configuredQuestions = window.history.state.configuredQuestions
const selfServiceType = window.history.state.selfServiceType
const email = window.history.state.email
const verificationToken = window.history.state.verificationToken

// Reactive data
const index = ref(0)
const answer = ref('')
const inProgress = ref(false)
const loading = ref(false)

// Methods
const verifyAnswer = () => {
  inProgress.value = true
  validateAnswerApi(
    configuredQuestions[index.value],
    answer.value,
    email,
    selfServiceType,
    verificationToken
  )
    .then(() => {
      loading.value = true
      answer.value = ''
      if (index.value < configuredQuestions.length - 1) {
        setTimeout(() => {
          index.value = index.value + 1
          loading.value = false
        }, 400)
      }
      if (index.value === configuredQuestions.length - 1) {
        if (selfServiceType === 'reset_password') {
          router.replace(
            modulesStore.getRoute('reset-password', {
              state: { email: email, verificationToken },
            })
          )
        } else if (selfServiceType === 'unlock_account') {
          inProgress.value = true
          unlockAccountApi({ email: email, verificationToken })
            .then(() => {
              router.replace(modules.getModuleRoute('auth', 'login'))
            })
            .finally(() => {
              inProgress.value = false
              loading.value = false
            })
        }
      }
    })
    .finally(() => {
      inProgress.value = false
    })
}
</script>
