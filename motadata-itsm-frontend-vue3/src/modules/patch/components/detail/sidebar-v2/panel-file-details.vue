<template>
  <FlotoScrollView class="h-full" suppress-x>
    <FlotoCardList
      :items="visibleItems"
      :loading="loading"
      no-border
      empty-icon="file-alt"
      :empty-title="t('no_files_found')"
      :empty-subtitle="compact ? undefined : t('no_files_found_subtitle')"
    >
      <template v-if="!compact" #header>
        <i18n-t keypath="files_count" :plural="files.length" tag="span">
          <template #count>
            <span class="detail-title">{{ files.length }}</span>
          </template>
        </i18n-t>
      </template>
      <template v-if="!compact" #actions>
        <PatchFileUploadBtn
          v-if="resource.status === 'draft' && resource.source === 'manual'"
          class="patch-panel-fd-upload"
          :resource-id="resourceId"
          :default-file-data="defaultFileData"
          @refresh="handleRefresh"
        />
      </template>

      <!-- Sidebar shows each file's full spec under a divider; the overview's
           compact preview folds the same specs into one subtitle line. -->
      <template #item="{ item: file }">
        <ResourceRowCard
          class="!mb-2 last:mb-0"
          :icon="file.icon"
          :icon-tone="file.iconTone"
          :title="file.title"
          :title-wrap="!compact"
          :open="!compact"
          no-border
        >
          <template v-if="compact" #subtitle>
            <template v-for="(spec, i) in file.summary" :key="spec.key">
              <span v-if="i" aria-hidden="true">·</span>
              <span v-if="spec.key === 'size'" class="text-[var(--detail-text)]">
                {{ spec.value }}
              </span>
              <span v-else>
                {{ spec.label }}:
                <span class="font-medium text-[var(--detail-text)]">{{ spec.value }}</span>
              </span>
            </template>
          </template>
          <template #actions>
            <MTooltip v-if="resource.source !== 'manual'">
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="cursor-pointer small-icon-button"
                  @mouseleave="copiedId = null"
                  @click="copyDownloadUrl(file)"
                >
                  <MIcon name="copy" size="md" />
                </MButton>
              </template>
              {{ copiedId === file.id ? `${t('url_copied')}!` : `${t('copy_url')}` }}
            </MTooltip>
            <FlotoDownloadLink
              v-if="resource.source === 'manual'"
              :file-name="file.fileName"
              :url="`download/file/${file.refFileName}`"
            >
              <template v-slot="{ downloading }">
                <MTooltip v-if="!downloading">
                  <template v-slot:trigger>
                    <MButton variant="transparent" class="cursor-pointer small-icon-button">
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ t('download') }}
                </MTooltip>
              </template>
            </FlotoDownloadLink>
            <a
              v-else-if="
                ['unix_red_hat', 'unix_open_suse', 'unix_suse'].indexOf(resource.platform) === -1
              "
              :href="file.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="cursor-pointer small-icon-button">
                    <MIcon name="download" size="md" />
                  </MButton>
                </template>
                {{ t('download') }}
              </MTooltip>
            </a>
            <!-- Destructive action is display:none until the row is hovered, so it
                 can't be hit by accident and reserves no gap while hidden.
                 `!` — unlayered .hidden/.inline-flex in utils.less otherwise wins. -->
            <span class="hidden! group-hover:inline-flex!">
              <FlotoDeleteBtn
                v-if="resource.source === 'manual'"
                only-icon
                :disabled="resource.status === 'published'"
                :message="t('confirm_delete_item', { item: tc('file') })"
                @confirm="handleFileDelete(file)"
              />
            </span>
          </template>
          <template #body>
            <dl class="m-0 grid grid-cols-2 gap-x-4 gap-y-2.5">
              <div v-for="spec in file.specs" :key="spec.key" class="min-w-0">
                <dt class="text-[length:var(--text-caption)] text-[var(--detail-text-muted)]">
                  {{ spec.label }}
                </dt>
                <dd
                  class="m-0 break-words text-[length:var(--text-body)] font-medium text-[var(--detail-text)]"
                >
                  {{ spec.value }}
                </dd>
              </div>
            </dl>
          </template>
        </ResourceRowCard>
      </template>
    </FlotoCardList>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getLanguageMap } from '@/modules/patch/patch-api'
import { generateId } from '@utils/id'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import bytes from '@filters/bytes'
import { architectureOptions } from '@modules/computer/helpers/options-map'
import ResourceRowCard from '@/components/detail-card/resource-row-card.vue'
import PatchFileUploadBtn from '@/modules/patch/components/patch-file-upload-btn.vue'

defineOptions({ name: 'PatchPanelFileDetails' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  updateApi: { type: Function, required: true },
  // When set, only the first `limit` items render — used by the overview
  // card's compact preview; the sidebar panel itself omits this to show the
  // full list.
  limit: { type: Number, default: undefined },
  // Suppresses the "N files" header and the upload action — the overview
  // card's compact preview has its own card title and isn't a management UI.
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])
const { t, tc } = useI18n()

const loading = ref(true)
const languageMap = ref({})
const files = ref([])
const copiedId = ref(null)
const defaultFileData = ref([])

const ARCH_LABEL = Object.fromEntries(architectureOptions().map((o) => [o.key, o.text]))

const cardItems = computed(() =>
  files.value.map((file) => {
    const specs = [
      // bytes() already returns '---' for a missing size, which would slip past
      // the summary's "drop what's missing" filter.
      {
        key: 'size',
        label: tc('size'),
        value: file.size ? bytes(file.size, undefined, true) : null,
      },
      { key: 'language', label: tc('language'), value: file.language },
      { key: 'osName', label: tc('os_version'), value: file.osName },
      { key: 'arch', label: tc('architecture'), value: ARCH_LABEL[file.arch] || file.arch },
    ]
    return {
      ...file,
      icon: 'file-text',
      iconTone: 'info',
      title: file.fileName,
      // The grid keeps every cell so the columns line up; the one-line summary
      // drops what's missing instead of printing "Language: ---".
      specs: specs.map((spec) => ({ ...spec, value: spec.value || '---' })),
      summary: specs.filter((spec) => spec.value),
    }
  })
)

const visibleItems = computed(() =>
  props.limit ? cardItems.value.slice(0, props.limit) : cardItems.value
)
const extraCount = computed(() => Math.max(0, cardItems.value.length - (props.limit || 0)))

function buildFiles() {
  const fileDetails = (props.resource.downloadFileDetails || []).filter(
    (item) => item && Object.keys(item).length > 0
  )
  files.value = fileDetails.map((item, index) => ({
    id: generateId(),
    url: item.url,
    name: index + 1,
    fileName: item.fileName,
    refFileName: item.inStoreFileName,
    size: item.size,
    arch: item.arch,
    osName: item.osName,
    language: languageMap.value[item.langCode],
  }))
}

onMounted(() => {
  if (((props.resource || {}).downloadFileDetails || []).length > 0) {
    props.resource.downloadFileDetails.forEach((file) =>
      defaultFileData.value.push({
        realName: file.fileName,
        refFileName: file.inStoreFileName,
      })
    )
  }
  getLanguageMap()
    .then((data) => {
      languageMap.value = data.languageMap
      buildFiles()
    })
    .finally(() => {
      loading.value = false
    })
})

// The panel stays mounted across an upload/delete-triggered resource refetch
// (no :key in sidebar-v2/index.vue), so the file list needs its own watcher
// to pick up the new downloadFileDetails rather than only building it once.
watch(() => props.resource.downloadFileDetails, buildFiles)

function handleFileDelete(file) {
  const temp = ((props.resource || {}).downloadFileDetails || []).filter(
    (f) => f.inStoreFileName !== file.refFileName
  )
  return props
    .updateApi({
      id: props.resourceId,
      downloadFileDetails: temp,
    })
    .then(() => handleRefresh())
}

function handleRefresh() {
  emit('refresh', ['download_url'])
}

function copyDownloadUrl(file) {
  copyToClipboard(file.url)
  copiedId.value = file.id
}

defineExpose({ extraCount, loading })
</script>

<style scoped>
/* PatchFileUploadBtn renders its own primary text button ("Upload File") —
   restyled here to the reference's compact circular icon-only trigger,
   scoped to this one usage site so the component's default look (used
   elsewhere as a full-width form action) is untouched. Not Tailwind-able:
   :deep() reaches into a child component's internal markup. */
.patch-panel-fd-upload :deep(.ant-btn) {
  width: 28px !important;
  height: 28px !important;
  min-width: 28px !important;
  padding: 0 !important;
  border-radius: 4px !important;
  font-size: 0 !important;
  box-shadow: none !important;
}
.patch-panel-fd-upload :deep(.ant-btn)::before {
  content: '+';
  font-size: var(--text-regular);
  font-weight: 400;
  line-height: 1;
}
</style>
