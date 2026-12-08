import GenericForm from '../components/field-properties/generic-form.vue'

export function useBaseFieldProperties(props, emit) {
  const handleSubmit = () => {
    emit('submit')
  }

  return {
    GenericForm,
    handleSubmit,
  }
}
