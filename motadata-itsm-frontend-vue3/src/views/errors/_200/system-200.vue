<template>
  <ErrorPageShell
    code="200"
    :heading="t('success')"
    :description="route.query.message ? route.query.message : t('operation_completed')"
    :cta-text="t('go_to_home')"
  />
</template>

<script setup>
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import ErrorPageShell from '../components/error-page-shell.vue'

defineOptions({
  name: 'System200',
  page: {
    title: '200',
    meta: [{ name: 'description', content: '200' }],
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
