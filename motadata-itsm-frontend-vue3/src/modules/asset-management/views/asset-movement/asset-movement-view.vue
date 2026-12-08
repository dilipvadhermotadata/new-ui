<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView :module-name="moduleName" :resource-id="route.params.id" is-page />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute } from 'vue-router'
import DetailView from '../../components/asset-movement-detail.vue'
import Constants from '@/constants'
import { useFormMethods } from '@/state/form/helpers'

defineOptions({
  name: 'AssetMovementView',
})

const route = useRoute()

// Fetch the asset_movement form so custom fields render on a fresh reload.
// This route is a top-level sibling of main.vue, so the form would otherwise
// never be fetched when the detail page is loaded directly.
const { fetchForm } = useFormMethods()
fetchForm(Constants.ASSET_MOVEMENT)

const moduleName = Constants.ASSET_MOVEMENT
</script>
