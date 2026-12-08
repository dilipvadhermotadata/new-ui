<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="remote-deployment"
    :route-params="{ configType: moduleName }"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #pill-prefix>
      <MIcon :name="deploymentIcon" size="lg" class="mr-1" />
    </template>
    <template #actions>
      <!-- Editing is only allowed while the deployment is still a draft, same
           as the legacy header's pencil. It navigates to the module's edit
           page rather than opening a drawer. -->
      <MTooltip v-if="resource.remoteDeployStage === 'draft'" placement="bottom">
        <template #trigger>
          <FlotoLink
            id="edit-btn"
            as-button
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :to="editRoute"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </FlotoLink>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'RemoteDeploymentDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const { t } = useI18n()
const { getModuleRoute } = useModulesStore()

const DEPLOYMENT_ICON = {
  [Constants.PATCH_REMOTE_DEPLOYMENT]: 'patch-deployment',
  [Constants.PACKAGES_REMOTE_DEPLOYMENT]: 'cube',
  [Constants.REGISTRY_REMOTE_DEPLOYMENT]: 'registry-deployment',
}

const deploymentIcon = computed(() => DEPLOYMENT_ICON[props.moduleName] || 'patch-deployment')

const editRoute = computed(() =>
  getModuleRoute('remote-deployment', 'edit', {
    params: { id: props.resource.id, configType: props.moduleName },
  })
)
</script>
