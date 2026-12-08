<template>
  <FlotoContentLoader :loading="loading">
    <MRow
      v-for="(relation, index) in relations"
      :key="relation.id"
      :gutter="0"
      class="mb-4 items-center relationship-container"
    >
      <MCol :size="4" class="!flex items-center">
        <span class="mr-2">{{ index + 1 }}.</span>
        <div class="party-box flex flex-1 min-w-0">
          <AssetTypeIcon
            v-bind="{
              ...(source.model === Constants.CMDB
                ? {
                    ciTypeId: source.assetTypeId,
                  }
                : {
                    assetTypeId: source.assetTypeId,
                  }),
            }"
            class="mr-3"
            size="lg"
          />
          <div class="min-w-0 flex-1 text-ellipsis">
            {{ source.name }}: {{ source.displayName }}
          </div>
        </div>
      </MCol>
      <MCol :size="4" class="relation-name-col !flex justify-center">
        <div class="relation-name-container min-w-0">
          <div class="relation-name text-ellipsis">
            {{ relation.relation }}
          </div>
        </div>
      </MCol>
      <MCol :size="4" class="!flex items-center">
        <div class="party-box flex flex-1 min-w-0">
          <AssetTypeIcon
            v-if="relation.assetTypeId"
            v-bind="{
              ...(relation.model === Constants.CMDB
                ? {
                    ciTypeId: relation.assetTypeId,
                  }
                : {
                    assetTypeId: relation.assetTypeId,
                  }),
            }"
            class="mr-3"
            size="lg"
          />
          <MIcon
            v-else
            size="lg"
            class="mr-3 text-neutral-light"
            :name="getIconForResource(relation.model)"
          />
          <div class="min-w-0 flex-1 text-ellipsis">
            {{ relation.name }}
            {{ relation.displayName ? `: ${relation.displayName}` : '' }}
          </div>
        </div>
        <FlotoDeleteBtn
          class="ml-2"
          :message="t('confirm_remove_item', { item: tc('relationship') })"
          @confirm="removeRelationship(relation)"
        />
      </MCol>
    </MRow>
    <DetailEmptyState
      v-if="relations.length === 0"
      icon="lucide-link"
      :title="t('no_relationships_yet')"
      :subtitle="t('no_relationships_yet_subtitle')"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Constants from '@/constants'
import AssetTypeIcon from '@components/custom-icon/asset-type-icon.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { getAssetRelationshipsApi, deleteAssetRelationshipApi } from '../../asset-api.js'
import { useI18n } from '@/composables/useI18n'
import { getIcon } from '@/utils/get-icon'

// Same rows serve both the drawer and the graph's list view mode.
defineOptions({ name: 'RelationshipList' })

const props = defineProps({
  source: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['remove'])

const { t, tc } = useI18n()

const loading = ref(true)
const relations = ref([])

// `user` is special-cased: get-icon's `user` key is the tab icon (plural 'users').
const getIconForResource = (model) => (model === 'user' ? 'user' : getIcon(model, 'otherIcon'))

function getRelations() {
  getAssetRelationshipsApi(props.source.model, props.source.resourceId, props.moduleName).then(
    (data) => {
      relations.value = data
      loading.value = false
    }
  )
}

function removeRelationship(relation) {
  deleteAssetRelationshipApi(relation.id, props.moduleName).then(() => {
    emit('remove')
    relations.value = relations.value.filter((r) => r.id !== relation.id)
  })
}

onMounted(() => {
  getRelations()
})
</script>

<style lang="less" scoped>
.relationship-container {
  position: relative;

  .party-box {
    border-radius: 8px;
    padding: 8px;

    background-color: var(--page-background-color);
    border: 1px solid var(--border-color);
  }

  .relation-name-col {
    position: relative;

    &::before {
      position: absolute;
      top: 50%;
      right: 0;
      left: 0;
      height: 1px;
      content: ' ';
      background: @neutral-light;
    }
  }

  .relation-name-container {
    width: 70%;
    display: inline-block;
    position: relative;

    .relation-name {
      border-radius: 8px;
      padding: 8px 24px;
      background-color: var(--neutral-darker);
      color: var(--white-regular);
      text-align: center;
    }
  }
}
</style>
