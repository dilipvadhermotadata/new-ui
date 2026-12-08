<template>
  <div class="flex flex-col" style="height: calc(100vh - 220px)">
    <TicketList
      :fetch-fn="getRequests"
      :module-name="constants.REQUEST"
      :scrollable="false"
      :no-height="false"
      skip-init
    />
  </div>
</template>

<script setup>
import { getRequestsForUserApi } from '@/modules/ticket/ticket-api'
import TicketList from '@/components/item-selection-list/ticket-list.vue'
import { defineProps, onMounted } from 'vue'
import constants from '@/constants'

const props = defineProps({
  user: { type: Object, required: true },
})

const getRequests = (moduleName, criterias, limit, offset) => {
  return getRequestsForUserApi(props.user.id, limit, offset).then((response) => {
    return response
  })
}

onMounted(() => {})
</script>
