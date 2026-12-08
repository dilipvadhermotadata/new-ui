<template>
  <ErrorPageShell
    code="408"
    :tag="t('error_timeout_tag', 'Connection timeout')"
    :heading="t('error_timeout_heading', 'This is taking too long')"
    :description="
      t(
        'error_timeout_description',
        `The page timed out while loading. Check your internet connection and try again.`
      )
    "
  />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ErrorPageShell from './components/error-page-shell.vue'

defineOptions({
  name: 'PageTimeout',
  page: {
    title: 'Page timeout',
    meta: [{ name: 'description', content: 'The page timed out while loading.' }],
  },
})

const { t } = useI18n()
</script>
