<template>
  <FlotoContentLoader :loading="false">
    <MRow>
      <MCol :size="6">
        <h5>{{ t('security_question_answer') }}</h5>
      </MCol>
      <MCol :size="6" class="text-right">
        <SecurityQuestionAnswerDrawer
          :configured-questions="securityQuestions"
          @refresh="getQuestions"
        >
          <template #trigger>
            <MButton variant="default">
              {{ t('configure') }}
            </MButton>
          </template>
        </SecurityQuestionAnswerDrawer>
      </MCol>
    </MRow>
    <MDivider />
    <MRow v-if="securityQuestions.length">
      <MCol>
        <SortableListItem
          v-for="(item, index) of securityQuestions"
          :key="item.key"
          disabled
          use-margin
          :use-separator="true"
        >
          <strong>{{ t('question_count', { count: index + 1 }) }} : </strong>
          <Item :item="item" hide-default-action />
        </SortableListItem>
      </MCol>
    </MRow>
    <MRow v-else :gutter="0">
      <MCol>
        <component
          :is="'h5'"
          class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light"
        >
          <MIcon name="info-circle" class="mr-2" />
          <slot name="message">{{ t('no_question_answer_configured') }}</slot>
        </component>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Item from '@modules/organization/components/single-item.vue'
import SortableListItem from '@components/sortable/sortable-list-item.vue'
import SecurityQuestionAnswerDrawer from './security-question-answer-drawer.vue'
import { getUserProfileApi } from '@state/auth/api'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'SecurityQuestionAnswerList',
})

const { t } = useI18n()

const securityQuestions = ref([])

function getQuestions() {
  getUserProfileApi().then((data) => {
    securityQuestions.value = data.securityQuestions || []
  })
}

onMounted(() => {
  getQuestions()
})
</script>
