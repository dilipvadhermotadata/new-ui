<template>
  <CsvBatchList view-route-name="view-import-csv-list" />
</template>

<script setup>
import CsvBatchList from '@modules/import-csv-batch/views/list.vue'

defineOptions({
  name: 'CportalCsvBatchList',
})
</script>
