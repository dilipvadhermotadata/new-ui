import { Form, Field, ErrorMessage } from 'vee-validate'
import { RecycleScroller, DynamicScroller, DynamicScrollerItem } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'

// Store components to register later when app is available
const componentsToRegister = {
  VForm: Form,
  VField: Field,
  VErrorMessage: ErrorMessage,
  RecycleScroller: RecycleScroller,
  DynamicScroller: DynamicScroller,
  DynamicScrollerItem: DynamicScrollerItem,
}

// Export a function to register components
export function registerPluginComponents(app) {
  // Register all components
  Object.entries(componentsToRegister).forEach(([name, component]) => {
    app.component(name, component)
  })
}

export default { registerPluginComponents }
