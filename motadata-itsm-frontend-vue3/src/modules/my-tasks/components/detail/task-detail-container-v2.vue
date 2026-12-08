<template>
  <div v-if="relatedResourceType" class="flex flex-wrap items-center gap-2">
    <span class="text-body font-500 text-detail">{{ t('linked') }} :</span>
    <LinkedResourceChip
      :resource="relatedResource"
      :module-name="relatedResourceType"
      :link="resourceLink"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getTaskResourceDetailApi } from '@/modules/ticket/ticket-api'
import constants from '@/constants'
import { useTaskReferenceLink } from '@/modules/my-tasks/composables/useTaskReferenceLink'
import LinkedResourceChip from '@/components/resource/linked-resource-chip.vue'

defineOptions({ name: 'TaskDetailContainerV2' })

const { t } = useI18n()

// Props
const props = defineProps({
  resource: { type: Object, default: undefined },
})

// State
const relatedResource = ref({})
const relatedResourceType = ref('')

// Computed
const resourceLink = useTaskReferenceLink(() => props.resource)

// Methods
const getRelatedResource = () => {
  if (props.resource?.parentId) {
    getTaskResourceDetailApi(props.resource.moduleName, props.resource.parentId).then((data) => {
      relatedResource.value = data
      relatedResourceType.value = props.resource.moduleName || constants.REQUEST
    })
  }
}

// Lifecycle
onMounted(() => {
  getRelatedResource()
})
</script>
