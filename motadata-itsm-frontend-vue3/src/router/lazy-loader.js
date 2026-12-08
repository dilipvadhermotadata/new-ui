import { defineAsyncComponent } from 'vue'

export default function lazyLoadView(loader) {
  return defineAsyncComponent({
    loader,
    loadingComponent: () => import('@views/loading/_loading.vue'),
    errorComponent: () => import('@views/errors/_timeout.vue'),
    delay: 400,
    timeout: 10000,
  })
}
