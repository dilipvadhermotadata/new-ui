<template>
  <FlotoAnchorLink :aria-label="t('security_question_answer')" @click="trigger">
    <slot name="trigger" />
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleFormSubmit" @cancel="cancelAction">
      <template v-slot:header>
        {{ t('security_question_answer') }}
      </template>
      <div v-for="(item, index) of securityQuestions" :key="index + 1">
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              v-model="item.key"
              rules="required"
              :label="`${t('question_count', { count: index + 1 })}`"
            >
              <FlotoDropdownPicker v-model="item.key" :options="questions" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <!-- Rules live on PasswordInput so they validate the decrypted answer;
                 on the wrapping FlotoFormItem they would see the ciphertext. -->
            <PasswordInput
              :id="`answer${index + 1}`"
              v-model="item.value"
              :placeholder="t('answer')"
              :label="t('answer')"
              :validation-label="t('answer')"
              :vid="`answer${index + 1}`"
              rules="min:5|required|trim|short_text"
            >
            </PasswordInput>
          </MCol>
          <MCol :size="6">
            <PasswordInput
              :id="`confirm${index + 1}`"
              v-model="item.confirm_answer"
              :placeholder="t('confirm_answer')"
              :label="t('confirm_answer')"
              :validation-label="t('confirm_answer')"
              :vid="`confirm${index + 1}`"
              :rules="`min:5|short_text|trim|required|confirmed:@answer${index + 1}`"
            >
            </PasswordInput>
          </MCol>
        </MRow>
      </div>
      <template v-slot:actions="{ hide, submit }">
        <MButton variant="primary" :loading="processing" class="!ml-2" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="!ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import PasswordInput from '@components/password-input.vue'
import { getQuestionsApi } from '@modules/it-infrastructure/it-infrastructure-api'
import { updateUserProfileApi } from '@state/auth/api'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'SecurityQuestionAnswerDrawer',
})

const { t } = useI18n()

const props = defineProps({
  configuredQuestions: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['refresh'])

const isDrawerOpen = ref(false)
const questions = ref([])
const processing = ref(false)
const securityQuestions = ref([])

function trigger() {
  setTimeout(() => {
    getQuestions()
    isDrawerOpen.value = true
    securityQuestions.value = [
      {
        key: props.configuredQuestions.length ? props.configuredQuestions[0].name : '',
        value: '',
        confirm_answer: '',
      },
      {
        key: props.configuredQuestions.length ? props.configuredQuestions[1].name : '',
        value: '',
        confirm_answer: '',
      },
    ]
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function getQuestions() {
  getQuestionsApi().then((data) => {
    questions.value = (data.items || []).map((i) => ({ text: i.text, key: i.key }))
  })
}

function handleFormSubmit() {
  processing.value = true
  const payload = (securityQuestions.value || []).map((q) => ({ key: q.key, value: q.value }))
  updateUserProfileApi({
    securityQuestions: payload,
    displaySecurityPopup: false,
  })
    .then(() => {
      emit('refresh')
      isDrawerOpen.value = false
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
