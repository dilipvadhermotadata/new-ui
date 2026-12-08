<template>
  <FlotoFixedView :gutter="0">
    <div class="flex flex-1 flex-col min-h-0">
      <FlotoCrudContainer
        :fetch-fn="fetchShortCutPreview"
        :columns="shortcutColumns"
        :scroll-show-duration="0"
        as-table
      >
        <template #add-controls="{ refreshList }">
          <FlotoPageHeader :back-link="backLink">
            <template #title> {{ shortcutDetails.name }} </template>
            <template #after-title>
              <MTooltip>
                <template #trigger>
                  <MButton
                    class="mx-1"
                    variant="neutral-lighter"
                    shape="circle"
                    :aria-label="t('refresh')"
                    :shadow="false"
                    @click="refreshList"
                  >
                    <MIcon name="sync" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
            </template>
          </FlotoPageHeader>
        </template>
        <template #form>
          <span />
        </template>
      </FlotoCrudContainer>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { useDashboardApi } from '../composables/useDashboardApi'

defineOptions({ name: 'ShortcutViewer' })

const route = useRoute()
const { t } = useI18n()

const { getShortcutPreviewApi } = useDashboardApi()

const shortcutColumns = ref([])
const shortcutDetails = ref({})

const backLink = computed(() => {
  return { name: 'dashboard', params: route.params }
})

const fetchShortCutPreview = (limit, offset) => {
  const filters = {
    startDate: route.query.startDate,
    endDate: route.query.endDate,
  }

  return getShortcutPreviewApi(route.params.id, undefined, filters, limit, offset).then((data) => {
    let columns = []
    if (data.items.length) {
      const item = data.items[0]
      columns = Object.keys(data.items[0])
      if (!('id' in item)) {
        data.items = data.items.map((i) => ({ ...i, id: generateId() }))
      }
    }
    shortcutColumns.value = columns.map((c) => ({ name: c, key: c }))
    shortcutDetails.value = data.shortcutDetails
    return data
  })
}
</script>
