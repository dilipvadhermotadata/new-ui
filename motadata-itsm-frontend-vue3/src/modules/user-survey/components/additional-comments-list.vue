<template>
  <FlotoCrudContainer
    ref="crudContainerRef"
    :fetch-fn="getUserSurveyAdditionalComments"
    :columns="tableColumns"
    :scrollable="false"
    as-table
  >
    <template v-slot:before-list>
      <h4>
        {{ tc('additional_comments') }}
      </h4>
    </template>
    <template v-slot:form><span /></template>
    <template v-slot:additionalComments="{ item }">
      <td class="text-ellipsis">
        <span :title="item.additionalComments">
          {{ item.additionalComments || '---' }}
        </span>
      </td>
    </template>
    <template v-slot:userId="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer
          v-if="item.userId"
          :user-id="item.userId"
          disabled
          :trigger-class="{ 'cursor-text': true, 'text-neutral-darker': true }"
        />
        <span v-else :title="item.externalEmail">
          {{ item.externalEmail || '---' }}
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAdditionalCommentsApi } from '../user-survey-api'

defineOptions({ name: 'AdditionalCommentsList' })

const props = defineProps({
  resourceId: { type: Number, required: true },
})

const { tc } = useI18n()

const crudContainerRef = ref(null)

const tableColumns = computed(() => {
  return [
    {
      name: tc('additional_comments'),
      key: 'additionalComments',
    },
    {
      name: tc('user'),
      key: 'userId',
    },
  ]
})

function getUserSurveyAdditionalComments(limit, offset) {
  return getAdditionalCommentsApi(props.resourceId, limit, offset)
}
</script>
