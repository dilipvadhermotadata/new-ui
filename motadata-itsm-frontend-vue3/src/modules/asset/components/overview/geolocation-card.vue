<template>
  <div class="w-full">
    <DetailCard variant="section" icon="map-pin" :title="t('current_location')" class="mb-0!">
      <template #header-actions>
        <MTooltip>
          <template #trigger>
            <MButton
              variant="transparent"
              shape="circle"
              size="small"
              :shadow="false"
              :aria-label="t('view_history')"
              @click="historyOpen = true"
            >
              <MIcon name="lucide-history" size="md" class="text-primary-on-hover" />
            </MButton>
          </template>
          {{ t('view_history') }}
        </MTooltip>
        <!-- The empty state carries its own Edit button; one entry point. -->
        <MTooltip v-if="!showEmptyState">
          <template #trigger>
            <MButton
              variant="transparent"
              shape="circle"
              size="small"
              :shadow="false"
              :disabled="disabled"
              :aria-label="tc('edit_geolocation')"
              @click="editOpen = true"
            >
              <MIcon name="lucide-square-pen" size="md" class="text-primary-on-hover" />
            </MButton>
          </template>
          {{ tc('edit_geolocation') }}
        </MTooltip>
      </template>

      <!-- The reported position, not the asset's Location field (that one is
           in the sidebar). The map has nothing to centre on without it. -->
      <!-- The map stays mounted to fetch; it is hidden, not dropped, when the
           agent sent a place name but no coordinates for it. -->
      <LocateOnMap
        v-if="hasLocation"
        v-show="!mapEmpty"
        :resource="resource"
        :disabled="disabled"
        @loaded="mapEmpty = $event === 0"
      />
      <DetailEmptyState
        v-if="showEmptyState"
        icon="map-pin"
        :title="t('no_type_yet', { type: tc('geolocation') })"
        :subtitle="t('no_type_yet_subtitle', { type: tc('geolocation') })"
      >
        <template v-if="!disabled" #actions>
          <MButton class="w-auto! min-w-max" variant="outline" @click="editOpen = true">
            <MIcon name="lucide-square-pen" size="sm" />
            <span>{{ tc('edit_geolocation') }}</span>
          </MButton>
        </template>
      </DetailEmptyState>
    </DetailCard>

    <FlotoDrawer :open="historyOpen" width="50%" @hide="historyOpen = false">
      <template v-slot:title>{{ tc('geolocation_history') }}</template>
      <GeolocationHistory
        v-if="historyOpen"
        :resource-id="resourceId"
        :disabled="disabled"
        :module-name="constants.ASSET_GEOLOCATION"
      />
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">{{ t('close') }}</MButton>
      </template>
    </FlotoDrawer>

    <GeolocationEditDrawer
      v-model:open="editOpen"
      :resource="resource"
      :module-name="moduleName"
      :disabled="disabled"
      @refresh="emit('refresh', $event)"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import DetailCard from '@/components/detail-card/detail-card.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import LocateOnMap from '../locate-on-map.vue'
import GeolocationHistory from '../geolocation-history.vue'
import GeolocationEditDrawer from './geolocation-edit-drawer.vue'

// The Geolocation tab's body: the map itself, with history and edit in the
// card header. detail.vue only shows the tab when geolocation is permitted.
defineOptions({ name: 'AssetGeolocationCard' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const historyOpen = ref(false)
const editOpen = ref(false)

// The agent reports an address even when no Location record is assigned; an
// assigned Location id alone is a site, not a position.
const hasLocation = computed(() => !!props.resource.defaultLocationName)

// True once the map fetched and found no coordinates for the reported place.
const mapEmpty = ref(false)
const showEmptyState = computed(() => !hasLocation.value || mapEmpty.value)
watch(
  () => props.resource.id,
  () => {
    mapEmpty.value = false
  }
)
</script>
