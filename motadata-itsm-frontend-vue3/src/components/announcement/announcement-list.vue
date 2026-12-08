<template>
  <FlotoCrudContainer
    prepend-new-item
    :fetch-fn="getAnnouncements"
    as-table
    hide-table-headers
    :columns="columns"
    :scrollable="true"
    :use-padding="false"
  >
    <template v-slot:add-controls="{ refreshList }">
      <FlotoPageHeader use-divider :back-link="backLink" :title="t('announcement', 2)" />
      <MRow :gutter="0" class="my-2">
        <MCol :size="12">
          <FlotoSearchBar
            ref="searchBar"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            :exclude-search-params="announcementListExcludeSearchParams"
            prevent-supported-api
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header>
      <div class="flex items-center">
        <MIcon name="bullhorn" size="lg" class="mr-2" />
        {{ t('announcement') }}
      </div>
    </template>
    <template v-slot:form-items="{ item: announcement }">
      <FlotoFixedView>
        <AnnouncementView :announcement="announcement" />
      </FlotoFixedView>
    </template>
    <template v-slot:form-actions="{ cancel }">
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('close') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <a @click="edit">
          <ResourceListTitle
            :subject="item.name"
            :created-at="item.updatedAt"
            v-bind="showOwner ? { requesterName: (item.owner || {}).name } : {}"
          />
        </a>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import AnnouncementView from './announcement-view.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { announcementListExcludeSearchParams } from '@/components/search/sources'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
defineOptions({
  name: 'AnnouncementList',
})

// Props
const props = defineProps({
  fetchFn: { type: Function, required: true },
  backLink: { type: Object, default: undefined },
  showOwner: { type: Boolean, default: false },
})

// Composables
const { t } = useI18n()
const { technician } = useTechnicianComputed()

// Reactive data
const searchCriterias = ref({
  quals: [],
  type: 'FlatQualificationRest',
})

// Constants
const columns = [{ key: 'name' }]
const moduleName = Constants.ANNOUNCEMENT

// Methods
const owner = (id) => {
  return technician.value(id) || {}
}

const getAnnouncements = (limit, offset) => {
  return props.fetchFn(searchCriterias.value, limit, offset).then((data) => {
    return {
      ...data,
      items: data.items.map((x) => ({
        ...x,
        owner: owner(x.createdBy),
      })),
    }
  })
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}
</script>
