<template>
  <div :key="item.id" class="request-item">
    <div class="flex flex-col min-w-0">
      <div class="item-title">
        <ResourceListTitle
          :name="item.name"
          :subject="item.subject"
          :link="
            modulesStore.getModuleRoute('support-portal', 'view-request', {
              params: { id: props.item.id },
            })
          "
          open-in-new-tab
        />
      </div>
      <div class="item-sub-title mt-2 text-light">
        {{ formatDatetime(item.createdAt) }}
      </div>
    </div>
    <div class="flex items-center justify-end pl-4">
      <FlotoStatusPicker :module-name="moduleName" :model-value="item.statusId" as-tag disabled />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStatusComputed } from '@state/status/helpers'
import { useCurrentModule } from '@/composables/useCurrentModule'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import datetime from '@/filters/datetime'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'RequestItem',
})

// Props
const props = defineProps({
  item: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

// Composables
const router = useRouter()
const currentModule = useCurrentModule()
const { statuses } = useStatusComputed()
const modulesStore = useModulesStore()

// Computed properties
const color = computed(() => {
  const moduleStatuses = statuses.value[props.moduleName]
  if (moduleStatuses) {
    return (moduleStatuses.find((s) => s.key === props.item.statusId) || {}).color
  }
  return undefined
})

const formatDatetime = (value) => {
  return datetime(value)
}
</script>

<style lang="less" scoped>
.request-item {
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 1rem;
  padding-right: 1rem;
  display: flex;
  margin-bottom: 0.5rem;
  justify-content: space-between;

  // background: var(--neutral-lightest);
  border-bottom: 1px solid var(--neutral-lightest);

  .item-title {
    font-size: 0.813rem;
    font-weight: 400;

    & a {
      color: var(--page-text-color);
    }
  }

  .item-sub-title {
    font-size: 0.688rem;
    font-weight: 300;
  }
}
</style>
