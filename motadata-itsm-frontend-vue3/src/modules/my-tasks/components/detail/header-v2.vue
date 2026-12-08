<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :route-name="isPortalLogin ? 'support-portal' : 'my-tasks'"
    :route-action="isPortalLogin ? 'view-task' : 'view'"
    :pill-text="resource.name"
    :title-text="resource.subject"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <MTooltip v-if="!disabled && canUpdateTask(resource.moduleName)">
        <template #trigger>
          <MButton
            variant="neutral-lighter"
            :shadow="false"
            shape="circle"
            :aria-label="t('edit')"
            @click="router.push(editRoute)"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useAuthComputed } from '@/state/auth/helpers'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'MyTaskHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { canUpdateTask } = useTaskPermissions()
const { isPortalLogin } = useAuthComputed()

// The portal has its own edit page, and its task list passes moduleName the same way.
const editRoute = computed(() =>
  isPortalLogin.value
    ? modulesStore.getModuleRoute('support-portal', 'edit-task', {
        params: { id: props.resource.id },
        ...(props.resource.moduleName ? { query: { moduleName: props.resource.moduleName } } : {}),
      })
    : modulesStore.getModuleRoute('my-tasks', 'edit', { params: { id: props.resource.id } })
)
</script>
