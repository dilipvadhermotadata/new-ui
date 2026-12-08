<template>
  <ImageForm :default-value="defaultImage" :processing="processing" @submit="handleSave" />
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { createImageApi } from '../../os-deployment-api'
import ImageForm from '../../components/image-form.vue'

defineOptions({ name: 'AddImage' })

const router = useRouter()
const { getModuleRoute } = useModules()

const processing = ref(false)

const defaultImage = reactive({
  name: '',
  imagePath: '',
  pollerId: undefined,
})

function handleSave(data) {
  processing.value = true
  createImageApi(data)
    .then(() => {
      router.push(getModuleRoute('os-deployment', 'image-list'))
    })
    .finally(() => (processing.value = false))
}
</script>
