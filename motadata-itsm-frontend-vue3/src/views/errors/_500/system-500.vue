<template>
  <ErrorPageShell
    code="500"
    :heading="t('oops')"
    :description="route.query.message ? route.query.message : t('500_message')"
    :cta-text="t('go_to_home')"
  />
</template>

<script setup>
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import ErrorPageShell from '../components/error-page-shell.vue'

defineOptions({
  name: 'System500',
  page: {
    title: '500',
    meta: [{ name: 'description', content: '500' }],
  },
})

defineProps({
  resource: {
    type: String,
    default: '',
  },
})

const route = useRoute()
const { t } = useI18n()
</script>
