import BrainForm from '../components/brain-properties/forms/brain-form.vue'

export function useBaseBrainProperties(emit) {
  function handleSubmit() {
    emit('submit')
  }
  return { handleSubmit, BrainForm }
}

// Common props for brain property components
export const baseBrainProps = {
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  chatFlowData: { type: Object, default: () => ({}) },
}
