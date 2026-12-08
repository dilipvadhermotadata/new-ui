<template>
  <FormRulesProvider :module-name="Constants.REQUEST">
    <DetailView />
  </FormRulesProvider>
</template>

<script setup>
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import DetailView from './request-detail.vue'
import Constants from '@constants'
defineOptions({
  name: 'RequestView',
})
</script>
