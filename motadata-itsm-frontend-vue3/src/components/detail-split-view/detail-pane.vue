<template>
  <div class="dsv-detail-pane">
    <FormRulesProvider :module-name="panel.moduleName">
      <component
        :is="resolvedComponent"
        v-if="resolvedComponent"
        :resource-id="panel.id"
        :module-name="panel.moduleName"
        :is-page="false"
        use-transition
      />
    </FormRulesProvider>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted } from 'vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import { resolvePanelComponent, ensurePanelModuleInit } from '@/composables/panel-modules-registry'

defineOptions({ name: 'DetailPane' })

const props = defineProps({
  panel: { type: Object, required: true },
})

// A panel can be for a module whose list view never mounted (cross-module open,
// or any panel restored after refresh), so its module stores would be
// un-initialized. Only the ACTIVE panel is mounted (KeepAlive), so this runs
// lazily — parked tabs init the first time they're activated. Deduped + cached
// in the registry, so this is a no-op once the module is ready.
onMounted(() => {
  ensurePanelModuleInit(props.panel.moduleName, props.panel.routeName)
})

// Module-level cache, NOT re-created per render: `defineAsyncComponent(loader)`
// must be called exactly once per moduleName. Whenever the open panel's own
// object gets replaced (e.g. setPanelName splices in a new object once the
// ticket's name loads), `props.panel` is a new reference, which previously
// re-ran a watchEffect that called defineAsyncComponent AGAIN — a fresh
// wrapper object every time, which <component :is> treats as an entirely
// different component, silently unmounting and remounting the whole detail
// view moments after it first rendered (the reported "flicker on open").
const resolvedComponentCache = new Map()
function getResolvedComponent(panel) {
  // Cache by route (all sub-types of a typeParam route share one component), or
  // moduleName for panels without a routeName.
  const key = panel.routeName || panel.moduleName
  if (!resolvedComponentCache.has(key)) {
    const loader = resolvePanelComponent(panel)
    resolvedComponentCache.set(key, loader ? defineAsyncComponent(loader) : null)
  }
  return resolvedComponentCache.get(key)
}

const resolvedComponent = computed(() => getResolvedComponent(props.panel))
</script>
