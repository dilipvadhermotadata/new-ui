<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center min-w-0">
      <div class="box-title flex pb-1 p-2">
        {{ tc('most_read') }}
      </div>
      <div class="box-action">
        <FlotoLink v-if="mostReadArticles.length > 3" :to="viewAllLink">
          <MIcon name="view-more" size="lg" class="text-light" />
        </FlotoLink>
        <MIcon v-else name="file-read" size="2x" />
      </div>
    </div>
    <MDivider class="!mt-1 !my-4 !lightest" />
    <MRow :gutter="0" class="flex-no-wrap flex-col min-w-0">
      <MCol
        v-for="(kb, index) in allMostReadArticles"
        :key="kb.id"
        class="flex-1 min-w-0 mb-4 flex flex-col read-item"
        :size="12"
      >
        <div class="flex min-w-0">
          <div class="kb-icon-conatiner">
            <MIcon name="newspaper" size="2x" />
          </div>
          <div class="flex flex-1 flex-col min-w-0 mx-2 mt-1">
            <ResourceListTitle
              :name="kb.name"
              :subject="kb.subject"
              :link="
                modulesStore.getRoute('read', {
                  params: { id: kb.id },
                })
              "
              open-in-new-tab
            />
            <small class="flex justify-between item-creater mt-1 pl-1 text-light text-ellipsis">
              {{ formatDatetime(kb.createdTime) }}
              <div
                class="text-primary resource-name-pill rounded p-1 text-ellipsis"
                :title="kb.folderName"
              >
                {{ kb.folderName }}
              </div>
            </small>
          </div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'MostReadCard',
})

// Props
const props = defineProps({
  mostReadArticles: { type: Array, required: true },
  viewAllLink: { type: Object, required: true },
})

// Composables
const { tc } = useI18n()
const modulesStore = useModulesStore()

// Computed properties
const allMostReadArticles = computed(() => {
  return props.mostReadArticles.slice(0, 3)
})

// Helper function to format datetime (replacing Vue 2 filter)
const formatDatetime = (value) => {
  return datetime(value)
}
</script>

<style lang="less" scoped>
.box-header {
  & .box-title {
    font-size: 0.898rem;
    font-weight: 500;
    color: var(--primary-alt);
  }

  & .box-action {
    color: var(--primary);
  }
}

.read-item {
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--neutral-lightest);
}

.item-name {
  font-size: 12px;
  font-weight: 400;
  color: var(--page-text-color);
}

.item-creater {
  align-items: center;
  font-size: 11px;
  font-weight: 300;
}

.kb-icon-conatiner {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  border-radius: 0.25rem;

  width: 45px;
  height: 45px;
  color: var(--primary-alt);
  background: var(--code-tag-background-color);
}

.folder-tag-bg {
  max-width: 50%;
  font-weight: 400;
  background-color: rgba(0, 157, 220, 0.2);
}
</style>
