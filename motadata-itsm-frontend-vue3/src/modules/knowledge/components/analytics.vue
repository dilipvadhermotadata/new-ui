<template>
  <FlotoContentLoader :loading="loading">
    <MRow class="h-full" :gutter="0">
      <MCol :size="12" class="p-0">
        <!-- remove built-in padding/gutter -->
        <div class="px-2 flex flex-col flex-1 min-h-0 h-full">
          <span v-if="mostSearchKeyword.length">
            <h5 class="font-semibold">{{ __t('most_searched_keywords') }}</h5>
            <div class="flex flex-wrap gap-2 mt-2">
              <MTag
                v-for="(keyword, index) in mostSearchKeyword"
                :key="index"
                class="cursor-pointer mb-2"
                :closable="false"
                :variant="undefined"
                :style="{
                  ...currentStyle,
                }"
                @click="emit('keyword-selected', keyword)"
              >
                {{ keyword }}
              </MTag>
            </div>
            <MDivider />
          </span>

          <h5 class="font-semibold">
            {{ t('most_read') }}
          </h5>
          <FlotoCrudContainer
            :fetch-fn="fetchMostRead"
            :scrollable="false"
            as-table
            :columns="tableColumns"
          >
            <template #name="{ item }">
              <td style="padding: 12px !important">
                <ResourceListTitle
                  :name="item.name"
                  :user-id="!isPortalLogin ? item.createdById : undefined"
                  :link="getReadRoute(item.id)"
                />
              </td>
            </template>
            <template #updatedTime="{ item }">
              <td class="text-primary">{{ datetime(item.updatedTime) }}</td>
            </template>
            <template #thumbs="{ item }">
              <td>
                <FeedbackCount
                  :positive-feedback="item.positiveFeedback"
                  :negative-feedback="item.negativeFeedback"
                />
              </td>
            </template>
          </FlotoCrudContainer>
          <MDivider />
          <h5 class="font-semibold">
            {{ __t('most_helpful') }}
          </h5>
          <FlotoCrudContainer
            :fetch-fn="fetchMostHelpful"
            :scrollable="false"
            as-table
            :columns="tableColumns"
          >
            <template #name="{ item }">
              <td style="padding: 12px !important">
                <ResourceListTitle
                  :name="item.name"
                  :user-id="!isPortalLogin ? item.createdById : undefined"
                  :link="getReadRoute(item.id)"
                />
              </td>
            </template>
            <template #updatedTime="{ item }">
              <td class="text-primary">{{ datetime(item.updatedTime) }}</td>
            </template>
            <template #thumbs="{ item }">
              <td>
                <FeedbackCount
                  :positive-feedback="item.positiveFeedback"
                  :negative-feedback="item.negativeFeedback"
                />
              </td>
            </template>
          </FlotoCrudContainer>
        </div>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { knowledgeAnalyticsApi } from '../knowledge-api'
import FeedbackCount from './feedback-count.vue'
import { getTagStyleFromColor, colors } from '@utils/color'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'

defineOptions({ name: 'Analytics' })

const emit = defineEmits(['keyword-selected'])

const { t, __t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const { theme } = usePreferenceComputed()
const modulesStore = useModulesStore()

// Data properties
const loading = ref(true)
const mostSearchKeyword = ref([])
const mostRead = ref([])
const mostHelpful = ref([])

const columns = computed(() => {
  return [
    { name: tc('id'), key: 'name' },
    { name: tc('subject'), key: 'subject' },
    { name: tc('created_date'), key: 'updatedTime' },
  ]
})

// Computed properties
const currentStyle = computed(() => {
  return getTagStyleFromColor(colors.primary, theme.value) || {}
})

const tableColumns = computed(() => {
  const result = [...columns.value]
  if (!isPortalLogin.value) {
    result.push({
      name: tc('actions'),
      key: 'thumbs',
      width: '150px',
    })
  }
  return result
})

// Methods
const normalizeItems = (list) => {
  const items = Array.isArray(list) ? list : []
  return items.map((it) => ({
    id: it.id,
    name: it.name || it.title || it.subject || '',
    subject: it.subject || '',
    updatedTime:
      it.updatedTime ||
      it.updated_at ||
      it.modifiedAt ||
      it.modified_on ||
      it.createdTime ||
      it.created_at,
    createdById: it.createdById || it.ownerId || (it.owner && it.owner.id) || undefined,
    positiveFeedback: it.positiveFeedback ?? it.positive ?? it.likes ?? 0,
    negativeFeedback: it.negativeFeedback ?? it.negative ?? it.dislikes ?? 0,
    ...it,
  }))
}
const fetchMostRead = () => {
  return Promise.resolve({
    items: mostRead.value,
    total: mostRead.value.length,
  })
}

const fetchMostHelpful = () => {
  return Promise.resolve({
    items: mostHelpful.value,
    total: mostHelpful.value.length,
  })
}

// Lifecycle
onMounted(() => {
  knowledgeAnalyticsApi(isPortalLogin.value)
    .then((data) => {
      mostSearchKeyword.value = Array.isArray(data.mostSearchKeyword) ? data.mostSearchKeyword : []
      mostRead.value = normalizeItems(data.mostRead)
      mostHelpful.value = normalizeItems(data.mostHelpful)
    })
    .finally(() => (loading.value = false))
})

// helpers
const getReadRoute = (id) => {
  try {
    // Prefer modulesStore helper if available
    const route = modulesStore?.getRoute?.('read', {
      params: { id },
    })
    if (route) return route
  } catch (e) {
    
  }
}
</script>
