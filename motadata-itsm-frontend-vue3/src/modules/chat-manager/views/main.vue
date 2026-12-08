<template>
  <FlotoModule>
    <router-view />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
// import { loadModuleTranslations } from '@/i18n'
import config from '../config'

defineOptions({
  name: 'ChatManagerContainer',
})

onMounted(async () => {
  // Load module translations
  // await loadModuleTranslations(config.translationKey || config.name)
})
</script>
