<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :pill-text="resource.name"
    :title-text="resource.displayName"
    :route-name="isPortalLogin ? 'support-portal' : moduleName"
    :route-action="isPortalLogin ? 'view-project' : 'view'"
    :is-portal="isPortal"
  >
    <template #pill-prefix>
      <MIcon name="project-diagram" size="sm" class="mr-1" />
    </template>
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <MTooltip v-if="!disabled" placement="bottom">
        <template #trigger>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <!-- Same split button purchase and asset carry; the Relations tab's own
           add control stays for users already on that tab. -->
      <AddRelationAction
        v-if="!isPortal"
        :module-name="moduleName"
        :resource-id="resource.id"
        :disabled="disabled"
        @added="emit('relation-added', $event)"
      />
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import AddRelationAction from '@/components/relation/add-relation-action.vue'

defineOptions({ name: 'ProjectDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'relation-added'])

const { t } = useI18n()
// The portal page does not pass isPortal, so the copy link keys off the login, as the list rows do.
const { isPortalLogin } = useAuthComputed()
</script>
