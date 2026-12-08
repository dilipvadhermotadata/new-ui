<template>
  <!-- A parent/linked record as a one-line chip; hovering it previews the record. -->
  <HoverCard placement="bottomLeft" flush>
    <template #trigger>
      <component
        :is="link ? ResourceLinkWrapper : 'span'"
        v-bind="link ? { link, openInNewTab: true } : {}"
        class="inline-flex min-w-0 items-center gap-1.5 rounded border border-line bg-page-bg px-2.5 py-1 text-sm font-500 text-detail transition-colors hover:border-page-link hover:bg-page-link/5"
      >
        <MIcon :name="icon" size="md" class="shrink-0 text-neutral-regular" />
        <span class="shrink-0 font-semibold text-page-link">{{ resource.name }}</span>
        <span class="max-w-60 truncate">{{ resource.subject }}</span>
      </component>
    </template>
    <template #content>
      <div class="w-70 text-sm text-detail">
        <div class="flex items-center gap-2 border-b border-line px-3 py-2">
          <span class="resource-name-pill shrink-0">{{ resource.name }}</span>
          <span class="min-w-0 truncate font-500">{{ resource.subject }}</span>
        </div>
        <div class="flex flex-col gap-2 px-3 py-2.5">
          <div v-if="resource.requesterId" class="flex items-center gap-2">
            <span class="w-15 shrink-0 text-caption text-neutral-regular">{{
              tc('requester')
            }}</span>
            <FlotoUserDrawer
              show-avatar
              :size="20"
              :user-id="resource.requesterId"
              :disabled="true"
              class="min-w-0 truncate font-500 text-detail"
            />
          </div>
          <div v-if="resource.createdAt" class="flex items-center gap-2">
            <span class="w-15 shrink-0 text-caption text-neutral-regular">{{
              t('created_on')
            }}</span>
            <span class="font-500">{{ datetime(resource.createdAt) }}</span>
          </div>
          <div v-if="status.name" class="flex items-center gap-2">
            <span class="w-15 shrink-0 text-caption text-neutral-regular">{{ t('status') }}</span>
            <FlotoDot :size="8" :bg="status.color" />
            <span class="font-500">{{ status.name }}</span>
          </div>
          <div v-if="priority.name" class="flex items-center gap-2">
            <span class="w-15 shrink-0 text-caption text-neutral-regular">{{ t('priority') }}</span>
            <FlotoDot :size="8" :bg="priority.color" />
            <span class="font-500">{{ priority.name }}</span>
          </div>
        </div>
      </div>
    </template>
  </HoverCard>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed, useStatusMethods } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import projectStatusOptions from '@modules/project/helpers/status'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import ResourceLinkWrapper from './resource-link-wrapper.vue'
import HoverCard from '@/components/hover-card.vue'

defineOptions({ name: 'LinkedResourceChip' })

const props = defineProps({
  /** The linked record: name, subject, requesterId, createdAt, statusId, priorityId. */
  resource: { type: Object, required: true },
  /** request / problem / change / release / project — picks the status source. */
  moduleName: { type: String, default: constants.REQUEST },
  /** Route to open the record in a new tab; omit to render a plain chip. */
  link: { type: Object, default: undefined },
  icon: { type: String, default: 'lucide-ticket' },
})

const { t, tc } = useI18n()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()
const { priorities } = usePriorityComputed()

const isProject = computed(() => props.moduleName === constants.PROJECT)

// Projects keep a fixed status key on `projectStatus`; the ticket modules keep a
// configurable statusId resolved against their own status list.
const status = computed(() => {
  if (isProject.value) {
    const s = projectStatusOptions().find((o) => o.id === props.resource.projectStatus)
    return s ? { name: s.text, color: s.color } : {}
  }
  const list = statusComputed[`${props.moduleName}Status`]?.value || []
  return list.find((s) => s.id === props.resource.statusId) || {}
})

onMounted(() => {
  if (!isProject.value) statusMethods.fetch(props.moduleName)
})

const priority = computed(
  () => (priorities.value || []).find((p) => p.id === props.resource.priorityId) || {}
)
</script>
