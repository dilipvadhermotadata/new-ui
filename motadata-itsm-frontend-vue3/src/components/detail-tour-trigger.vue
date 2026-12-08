<template>
  <MTooltip v-if="startDetailTour" placement="left">
    <template #trigger>
      <MButton
        class="sidebar-v2-shell-icon-btn"
        variant="transparent"
        :shadow="false"
        :aria-label="t('in_app_user_guide')"
        data-tour-skip
        @click="startDetailTour"
      >
        <template #icon>
          <MIcon name="lucide-book-open" size="lg" />
        </template>
      </MButton>
    </template>
    {{ t('in_app_user_guide') }}
  </MTooltip>
</template>

<script setup>
import { inject } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DetailTourTrigger' })

const { t } = useI18n()
// Provided by useDetailTour; absent where the tour isn't mounted.
const startDetailTour = inject('startDetailTour', null)
</script>
