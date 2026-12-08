<template>
  <FormRulesProvider :module-name="Constants.CHANGE">
    <ChangeDetailView />
  </FormRulesProvider>
</template>

<script setup>
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import ChangeDetailView from './change-detail.vue'
import Constants from '@constants'
defineOptions({
  name: 'ChangeView',
})
</script>
