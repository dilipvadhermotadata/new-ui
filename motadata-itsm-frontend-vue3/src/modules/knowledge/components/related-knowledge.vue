<template>
  <MRow class="flex-1" :gutter="0">
    <MCol :size="12" class="flex flex-col">
      <FlotoCrudContainer
        ref="realtedKbRef"
        :fetch-fn="fetchRelatedKb"
        :scrollable="false"
        as-table
        :columns="columns"
        hide-table-headers
        message-size="small"
      >
        <template v-slot:name="{ item }">
          <td>
            <ResourceListTitle
              :name="item.name"
              :subject="item.subject"
              :created-at="item.updatedAt"
              open-in-new-tab
              external-link
              :link="
                moduleManager.getModuleRoute(
                  isPortalLogin ? 'support-portal' : constants.KNOWLEDGE,
                  'read',
                  {
                    params: { id: item.id },
                  }
                )
              "
            />
          </td>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch } from 'vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { relatedKnowledgeForCreateTicketApi } from '@/modules/knowledge/knowledge-api'
import { useAuthComputed } from '@/state/auth/helpers'
import constants from '@/constants'
import moduleManager from '@/modules'

defineOptions({
  name: 'RelatedKnowledge',
})

// Props
const props = defineProps({
  relatedKnowledgeSearchText: {
    type: Object,
    default: () => ({}),
  },
})

// Auth
const { isPortalLogin } = useAuthComputed()

// Refs
const realtedKbRef = ref(null)

// Table columns (hidden via hide-table-headers but required by container)
const columns = [
  {
    name: '',
    key: 'name',
    resizable: false,
  },
]

// Fetcher (matches Vue 2 behavior)
const fetchRelatedKb = (limit, offset) => {
  if (props.relatedKnowledgeSearchText && Object.keys(props.relatedKnowledgeSearchText).length) {
    return relatedKnowledgeForCreateTicketApi(
      isPortalLogin.value,
      constants.REQUEST,
      props.relatedKnowledgeSearchText,
      offset,
      limit
    ).then((data) => data)
  }
  return Promise.resolve({ items: [], total: 0 })
}

const refresh = () => {
  realtedKbRef.value && realtedKbRef.value.refresh()
}
// Refresh when search text changes
watch(
  () => props.relatedKnowledgeSearchText,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      refresh()
    }
  },
  { deep: true }
)
</script>
