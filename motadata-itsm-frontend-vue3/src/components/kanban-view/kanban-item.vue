<template>
  <div
    id="kanban-item"
    class="single-kanban-item w-full"
    :class="{ 'cursor-pointer': !item.archived }"
    @click="handleEdit"
  >
    <ResourceListTitle :name="item.name" external-link :internal-link="false" :link="detailLink" />

    <div class="flex flex-1 items-center text-ellipsis mt-1">
      <small class="text-primary flex-1">
        {{ item.subject }}
      </small>
    </div>
    <div class="flex flex-1 items-center justify-between">
      <div class="flex">
        <FlotoPriorityPicker disabled placeholder="---" :model-value="item.priorityId" class="mx-1">
          <template #trigger="slotData">
            <FlotoDropdownTrigger
              :compact-view="true"
              :apply-color-in-compact-view="true"
              :show-lable-in-compact-view="true"
              v-bind="slotData"
              :lable="t('priority')"
              icon-name="priority"
              disabled
              @color="($event) => (color = $event)"
            />
          </template>
        </FlotoPriorityPicker>
        <FlotoDueDatePicker
          v-if="showDueBy(item)"
          class="mx-1"
          compact-view
          :model-value="
            moduleName === Constants.TASK ? (item.timeRange || {}).endTime || 0 : item.dueBy
          "
          disabled
          :module-name="moduleName"
          :status-id="item.statusId"
          icon-size="lg"
        >
          <template #after-text>
            <div class="w-full text-ellipsis">
              {{ datetime(dueByComputed) }}
            </div>
          </template>
        </FlotoDueDatePicker>
      </div>
      <div class="flex items-center">
        <div v-if="Constants.TASK && item.parentId" class="mx-1">
          <FlotoLink
            id="open-new-tab-link"
            target="_blank"
            :to="parentLink"
            :disabled="item.archived || isAutomationStatus"
          >
            {{ item.reference }}
          </FlotoLink>
        </div>
        <FlotoTechnicianPicker
          :size="35"
          :model-value="item.technicianId"
          disabled
          :group-id="item.groupId"
        >
          <template #trigger="slotData">
            <FlotoDropdownTrigger
              disabled
              compact-view
              v-bind="slotData"
              :lable="tc('assignee')"
              icon-name="vector"
            >
              <template #icon>
                <FlotoUserAvatar
                  :size="25"
                  :avatar="(slotData.currentItem || {}).avatar"
                  :style="{
                    minWidth: `${24}px`,
                  }"
                />
              </template>
            </FlotoDropdownTrigger>
          </template>
        </FlotoTechnicianPicker>
      </div>
    </div>
    <div v-if="isEditing" class="editing-item">
      <!-- <MIcon name="pencil" size="lg" /> -->
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStatusComputed } from '@/state/status/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { getDetailLinkForModule } from '@/utils/get-module-detail-link'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { getCurrentInstance } from 'vue'
import datetime from '@/filters/datetime'

const props = defineProps({
  item: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isEditing: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['edit', 'delete'])

const { t, tc } = useI18n()
const instance = getCurrentInstance()

const statusComputed = useStatusComputed()
const modulesStore = useModulesStore()

const color = ref(undefined)
const modules = computed(() => modulesStore.modules || modulesStore)

const dueByComputed = computed(() => {
  return Math.abs(props.item.dueBy)
})

// Computed for safe link generation
const detailLink = computed(() => {
  if (!props.item.archived && !isAutomationStatus.value && modules.value?.getModuleRoute) {
    try {
      return getDetailLinkForModule(
        props.moduleName,
        props.item.id,
        modules.value,
        props.moduleName
      ).link
    } catch (error) {
      return undefined
    }
  }
  return undefined
})

// Computed for parent link
const parentLink = computed(() => {
  if (props.item.parentId && modules.value?.getModuleRoute) {
    try {
      return getDetailLinkForModule(
        props.item.moduleName,
        props.item.parentId,
        modules.value,
        props.item.moduleName
      ).link
    } catch (error) {
      return undefined
    }
  }
  return undefined
})

const getItemStatus = computed(() => {
  const statuses = statusComputed[`${props.moduleName}Status`]?.value || []
  return (statuses.find((s) => s.key === props.item.statusId) || {}).systemName
})

const isAutomationStatus = computed(() => {
  if (props.item.moduleName !== Constants.PROJECT) {
    const statusName = getItemStatus.value
    return statusName === 'Not Started'
  }
  return false
})

const handleAction = (action) => {
  emit(action.key)
}

const handleEdit = () => {
  if (props.item.archived) {
    return
  }
  if (
    props.moduleName === Constants.TASK &&
    props.item.moduleName !== Constants.PROJECT &&
    isAutomationStatus.value
  ) {
    return
  }
  const editingItem = {
    ...props.item,
    ...(props.moduleName === Constants.REQUEST
      ? {
          requester: (props.item.requesterData || {}).name,
        }
      : {}),
  }
  emit('edit', editingItem)
}

const showDueBy = (item) => {
  if (props.moduleName === Constants.TASK) {
    return (
      !(
        item.closedAt &&
        getItemStatus.value === 'Closed' &&
        item.closedAt < item.timeRange.endTime
      ) && item.timeRange.endTime
    )
  } else {
    return true
  }
}
</script>

<style lang="less" scoped>
.single-kanban-item {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0.75rem;
  // padding-top: 1rem;
  border-radius: 0.35rem;
  // margin-bottom: 0.5rem;
  position: relative;
  background-color: var(--page-background-color);
  border: 1px solid var(--border-color);
  transition: box-shadow 0.2s linear;

  &:hover {
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
  }

  .editing-item {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    color: var(--primary);
    background-color: var(--extra-faded-page-background-color);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0.25rem;
  }
}
</style>
