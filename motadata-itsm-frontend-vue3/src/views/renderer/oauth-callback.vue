<template>
  <span>Loading...</span>
</template>
<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

defineOptions({
  name: 'OAuthCallback',
})

const route = useRoute()
const router = useRouter()

onMounted(() => {
  if (route.query.code) {
    localStorage.setItem('app:oauth.code', route.query.code)
    // Close the window if opened in popup
    if (window.opener) {
      window.close()
    }
  }
  if (route.query.error) {
    router.replace({
      path: '/404',
      query: { message: route.query.error },
    })
  }
})
</script>
