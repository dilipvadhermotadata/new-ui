<template>
  <FlotoCrudContainer
    as-table
    :columns="columns"
    :fetch-fn="getTemplates"
    :create-fn="createTemplate"
    :update-fn="updateTemplate"
    :delete-fn="deleteTemplate"
    :show-no-data="false"
    :immediate="true"
    form-width="450px"
    default-sort="name"
    class="!h-full resource-list-table-layout"
  >
    <template #add-controls="{ create, refreshList }">
      <div class="py-2 flex items-center justify-between gap-2 overflow-visible">
        <div class="flex-1">
          <MInput
            id="search-box"
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </div>
        <div class="flex items-center gap-2">
          <MButton
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            :aria-label="t('help')"
            @click="openHelp"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="info-circle" size="md" />
              </template>
              {{ t('help') }}
            </MTooltip>
          </MButton>
          <MButton
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            :aria-label="t('refresh')"
            @click="refreshList"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="sync" size="md" @click="refreshList" />
              </template>
              {{ t('refresh') }}
            </MTooltip>
          </MButton>
          <MButton
            variant="primary"
            @click="
              () =>
                router.push({
                  name: 'digital-signature-template-builder',
                  state: { module: currentModule },
                })
            "
          >
            {{ t('create_template') }}
          </MButton>
        </div>
      </div>

      <!-- Module Tabs as per design -->
      <div class="mt-1">
        <MTab v-model:activeKey="currentModule" class="module-tabs" @change="refreshList">
          <MTabPane key="request" tab="Request" />
          <MTabPane key="service_catalog" tab="Service Request" />
          <MTabPane key="change" tab="Change" />
          <MTabPane key="purchase" tab="Purchase" />
          <MTabPane key="contract" tab="Contract" />
        </MTab>
      </div>
    </template>

    <template #list-items="listSlotData">
      <div class="w-full flex flex-col flex-1">
        <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
          <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
            <FlotoFixedView :no-height="listSlotData.items.length !== 0">
              <FlotoScrollView class="h-full">
                <div
                  class="flex flex-col min-w-0"
                  :class="{
                    'flex-1 h-full': listSlotData.items.length === 0,
                  }"
                >
                  <ListTable
                    v-if="listSlotData.items.length >= 0"
                    :key="`${columns.length}`"
                    :shrink-table="false"
                    :selectable="false"
                    :resource-name="t('signature_templates')"
                    :columns="columns"
                    class="resource-list-table"
                    view="list"
                    show-no-data
                    v-bind="listSlotData"
                    @update="listSlotData.update"
                    @item-click="
                      (item) =>
                        router.push({
                          name: 'digital-signature-template-builder',
                          params: { id: item.id },
                        })
                    "
                  >
                    <template #row="rowSlotData">
                      <TemplateListTableRow
                        v-bind="rowSlotData"
                        :edit="
                          (item) =>
                            router.push({
                              name: 'digital-signature-template-builder',
                              params: { id: item.id },
                            })
                        "
                        :clone="
                          (item) =>
                            router.push({
                              name: 'digital-signature-template-builder',
                              state: {
                                cloningId: item.id,
                                module: currentModule,
                              },
                            })
                        "
                        :show-clone="true"
                      />
                    </template>
                  </ListTable>
                </div>
              </FlotoScrollView>
            </FlotoFixedView>
          </MCol>
        </MRow>
      </div>
    </template>

    <template #form>
      <span />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import emitter from '@utils/emitter'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@/data/qualification'
import ListTable from '@/components/table/list-table.vue'
import TemplateListTableRow from '../components/template-list-table-row.vue'
import {
  searchTemplatesApi,
  saveTemplateApi,
  updateTemplateApi,
  deleteTemplateApi,
  getTemplateByIdApi,
} from '../digital-signature-api'
import {
  useDigitalSignatureComputed,
  useDigitalSignatureMethods,
} from '@/state/digital-signature/helpers'
import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'
import Constants from '@/constants'

defineOptions({ name: 'DigitalSignatureTemplateList' })

const VALID_MODULE_KEYS = ['request', 'service_catalog', 'change', 'purchase', 'contract']

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const { providers } = useDigitalSignatureComputed()
const { fetchProviders } = useDigitalSignatureMethods()
const currentModule = ref(Constants.REQUEST)
const searchTerm = ref('')

const stateModule = window.history.state?.module

const emit = defineEmits(['open-help'])

const openHelp = () => {
  emit('open-help')
  emitter.emit('digital-signature:help:open')
}

const columns = computed(() => {
  const base = [
    { key: 'name', name: t('name'), sortable: true, width: 250, resizable: true },
    {
      key: 'description',
      name: t('description'),
      sortable: false,
      width: 350,
      resizable: true,
    },
  ]
  if (currentModule.value === Constants.SERVICE_CATALOG) {
    base.push({
      key: 'serviceCatalogName',
      name: t('service_catalog'),
      sortable: false,
      width: 200,
      resizable: true,
    })
  }
  base.push(
    {
      key: 'provider',
      name: t('provider'),
      sortable: true,
      width: 150,
      resizable: true,
    },
    {
      key: 'enabled',
      name: t('enabled'),
      sortable: true,
      width: 100,
      resizable: true,
    },
    {
      key: 'action',
      name: t('action'),
      sortable: false,
      width: 100,
      align: 'left',
    }
  )
  return base
})

const providersReady = providers.value.length ? Promise.resolve() : fetchProviders()

// ponytail: miss cached as '' — deleted catalog ids don't return, so no perpetual refetch.
// Delete this whole block once the template search API returns serviceCatalogName inline.
const serviceCatalogNameMap = ref(null)
const loadServiceCatalogNameMap = async () => {
  try {
    const { items } = await getServiceCatalogsApi({})
    const map = {}
    ;(items || []).forEach((c) => {
      map[c.id] = c.name
    })
    serviceCatalogNameMap.value = map
  } catch {
    serviceCatalogNameMap.value = {}
  }
}

const getTemplates = async (limit, offset, sortedColumn) => {
  await providersReady
  const trimmedSearch = searchTerm.value.trim()
  const qualifications = buildFlatQualificationStructure(
    trimmedSearch ? [buildNameFilterQuery(trimmedSearch)] : []
  )
  const result = await searchTemplatesApi(
    { ...qualifications, module: currentModule.value },
    limit,
    offset,
    sortedColumn
  )
  if (currentModule.value === Constants.SERVICE_CATALOG) {
    const needsRefetch =
      !serviceCatalogNameMap.value ||
      (result.items || []).some(
        (i) => i.serviceCatalogId && serviceCatalogNameMap.value[i.serviceCatalogId] == null
      )
    if (needsRefetch) await loadServiceCatalogNameMap()
    result.items = (result.items || []).map((i) => {
      const id = i.serviceCatalogId
      if (id && serviceCatalogNameMap.value[id] == null) {
        serviceCatalogNameMap.value[id] = ''
      }
      return { ...i, serviceCatalogName: id ? serviceCatalogNameMap.value[id] : '' }
    })
  }
  return result
}

const createTemplate = (data) => {
  return saveTemplateApi(data)
}

const updateTemplate = async (data) => {
  const full = await getTemplateByIdApi(data.id)
  return updateTemplateApi({
    ...full,
    enabled: data.enabled,
  })
}

const deleteTemplate = (item) => {
  return deleteTemplateApi(item.id)
}

onMounted(() => {
  currentModule.value = stateModule ?? Constants.REQUEST
})
</script>

<style scoped>
.module-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 0;
}
</style>
