<template>
  <div class="admin-page-header">
    <!-- The sidebar collapse toggle now lives inside the admin sidebar itself (on the
         search row), so it's no longer rendered here. -->
    <div class="admin-page-header__text">
      <h2 class="admin-page-header__title">{{ title }}</h2>
      <div v-if="description || guideLink" class="admin-page-header__meta">
        <p v-if="description" class="admin-page-header__desc">{{ description }}</p>
        <a
          v-if="guideLink"
          :href="guideLink"
          target="_blank"
          rel="noopener noreferrer"
          class="admin-page-header__guide-link"
        >
          {{ resolvedGuideText }}
          <MIcon name="external-link" size="sm" class="admin-page-header__guide-icon" />
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AdminPageHeader' })

const props = defineProps({
  title: { type: String, required: true },
  description: { type: String, default: undefined },
  guideLink: { type: String, default: undefined },
  guideLinkText: { type: String, default: undefined },
})

const { t } = useI18n()
const resolvedGuideText = computed(() => props.guideLinkText || t('doc'))
</script>
