<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <Detail :resource-id="route.params.id" :module-name="Constants.OS_DEPLOYMENT" />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute } from 'vue-router'
import Constants from '@/constants'
import Detail from '../../components/detail.vue'

defineOptions({ name: 'DeploymentView' })

const route = useRoute()
</script>
