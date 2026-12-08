<template>
  <FlotoFixedView>
    <MRow class="h-100" :gutter="0">
      <MCol :size="12" class="flex flex-col h-100">
        <div class="px-4">
          <MCol :sm="3" :size="12">
            <FlotoPageHeader :back-link="backRoute" :title="t('active_directory_self_service')">
            </FlotoPageHeader>
          </MCol>
          <FlotoScrollView>
            <FlotoForm @submit="validateUser">
              <MRow :gutter="0" class="px-4">
                <MCol :sm="3" :size="12">
                  <FlotoFormItem
                    v-model="email"
                    :validation-label="t('email_or_logon')"
                    :placeholder="t('email_or_logon')"
                    rules="required"
                  >
                    <template v-slot:prefix>
                      <MIcon name="envelope" />
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <template v-slot:submit>
                <MRow :gutter="0" class="px-4 py-2 text-right">
                  <MCol :sm="3" :size="12">
                    <MButton
                      class="mr-2"
                      outline
                      type="submit"
                      @click="selfServiceType = 'reset_password'"
                    >
                      {{ t('reset_password') }}
                    </MButton>
                    <MButton
                      class="mr-1"
                      type="submit"
                      outline
                      @click="selfServiceType = 'unlock_account'"
                    >
                      {{ t('unlock_account') }}
                    </MButton>
                  </MCol>
                </MRow>
              </template>
            </FlotoForm>
          </FlotoScrollView>
        </div>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { selfServiceEnabledApi, validateUserApi } from '../support-portal-api'
defineOptions({
  name: 'SelfService',
})

// Composables
const router = useRouter()
const modulesStore = useModulesStore()
const { t } = useI18n()
// Reactive data
const email = ref('')
const selfServiceType = ref('')

// Computed properties
const backRoute = computed(() => {
  return modulesStore.getRoute('')
})

onMounted(() => {
  selfServiceEnabledApi().catch(() => router.replace({ name: '404' }))
})

// Methods
const validateUser = () => {
  validateUserApi({
    email: email.value,
    selfServiceType: selfServiceType.value,
  }).then((data) => {
    router.replace(
      modulesStore.getRoute('question-answer-portal', {
        state: {
          email: data.email,
          configuredQuestions: data.configuredQuestions,
          selfServiceType: data.selfServiceType,
          verificationToken: data.verificationToken,
        },
      })
    )
  })
}
</script>
