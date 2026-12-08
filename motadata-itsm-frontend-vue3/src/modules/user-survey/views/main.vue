<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useModulesStore } from '@/state/modulesStore'
import { useInitSurveyModule } from '../composables/useInitSurveyModule'

defineOptions({ name: 'UserSurveyMain' })

const modulesStore = useModulesStore()
modulesStore.setCurrentModule('user-survey')

const initSurveyModule = useInitSurveyModule()
initSurveyModule()
</script>
