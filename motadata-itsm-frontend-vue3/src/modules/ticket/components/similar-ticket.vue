<template>
  <MRow class="flex-1" :gutter="0">
    <MCol :size="12" class="flex flex-col">
      <FlotoCrudContainer
        ref="similarTicketRef"
        :fetch-fn="fetchSimilarTicketFn"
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
                modulesStore.getModuleRoute('ticket', 'view', {
                  params: { id: item.id, ticketType: moduleName },
                })
              "
            />
          </td>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthStore } from '@/state/auth/authStore'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { getSimilarTicketOnCreateApi } from '@components/similarity-tab/similarity-api'

defineOptions({
  name: 'SimilarTicket',
})

// Props
const props = defineProps({
  embeddingParametersRequestedData: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: { type: String, required: true },
})

// Composables
const modulesStore = useModulesStore()
const authStore = useAuthStore()

// Refs
const similarTicketRef = ref(null)
const loading = ref(true)

// Computed properties
const columns = computed(() => [
  {
    name: '',
    key: 'name',
    resizable: false,
  },
])

// Watchers
watch(
  () => props.embeddingParametersRequestedData,
  (newValue, preValue) => {
    refresh()
  }
)

// Methods
const fetchSimilarTicketFn = (limit, offset) => {
  if (props.embeddingParametersRequestedData) {
    return getSimilarTicketOnCreateApi(
      props.moduleName,
      props.embeddingParametersRequestedData,
      limit,
      offset
    ).then((data) => {
      loading.value = false
      return data
    })
  }
}

const refresh = () => {
  if (similarTicketRef.value) {
    similarTicketRef.value.refresh()
  }
}
</script>
