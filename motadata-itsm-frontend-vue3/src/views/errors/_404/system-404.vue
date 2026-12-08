<template>
  <ErrorPageShell
    code="404"
    :tag="t('error_404_tag', 'Page not found')"
    :heading="t('error_404_heading', `You've reached the edge`)"
    :description="
      t(
        'error_404_description',
        `This route doesn't exist in our system. The page may have been removed or the link is incorrect.`
      )
    "
  />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ErrorPageShell from '../components/error-page-shell.vue'

defineOptions({
  name: 'SystemError404',
  page: {
    title: '404NotFound',
    meta: [{ name: 'description', content: '404' }],
  },
})

defineProps({
  resource: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()
</script>
