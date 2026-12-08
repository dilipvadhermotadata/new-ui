<template>
  <FlowBuilder :chat-flow-data="chatFlowData" />
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import FlowBuilder from '@/components/flowbuilder/builder.vue'
import { getChatFlowDetailApi } from '../../../../api/ai-bot-api.js'

defineOptions({ name: 'ChatFlowDetail' })

const route = useRoute()
const chatFlowData = ref({})

getChatFlowDetailApi(route.params.id).then((data) => {
  chatFlowData.value = data
})
</script>
