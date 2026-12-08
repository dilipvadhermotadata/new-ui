<template>
  <!-- Loading Spinner -->
  <MIcon
    id="loading-patch-btn"
    name="spinner-third"
    class="fa-spin"
    size="lg"
    style="margin-top: unset"
  />
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getRedirectionUrl } from '@/modules/project/project-api'
import { isLoggedIn } from '@/utils/auth'
import { useModulesStore } from '@/state/modulesStore'

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const redirectToAppropriateRoute = () => {
  const id = route.params.id
  const moduleName = route.params.moduleName

  if (!isLoggedIn()) {
    return router.replace(
      modulesStore.getModuleRoute('auth', 'login', {
        query: {
          redirectFrom: route.fullPath,
        },
      })
    )
  } else {
    getRedirectionUrl(moduleName, id)
      .then((url) => {
        if (url) {
          window.location.replace(url)
        } else {
          // in case of no url, redirect to 404
          router.replace({ name: '404' })
        }
      })
      .catch(() => {
        router.replace({ name: '404' })
      })
  }
}

onMounted(() => {
  redirectToAppropriateRoute()
})
</script>
