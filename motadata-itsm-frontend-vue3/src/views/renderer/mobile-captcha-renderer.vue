<template>
  <div></div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { load } from 'recaptcha-v3'

defineOptions({ name: 'MobileCaptchaRenderer' })

const route = useRoute()
const token = ref('')
const recaptcha = ref(undefined)

const getCaptchaToken = (key) => {
  load(key).then((recaptchaInstance) => {
    recaptcha.value = recaptchaInstance
    recaptchaInstance.execute('submit').then((t) => {
      token.value = t
      if (window.Recaptcha) {
        window.Recaptcha.postMessage(t)
      }
      return t
    })
  })
}

onMounted(() => {
  if (route.query.site_key) {
    getCaptchaToken(route.query.site_key)
  }
})
</script>
