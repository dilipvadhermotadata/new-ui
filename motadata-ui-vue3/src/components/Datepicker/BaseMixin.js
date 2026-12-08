export default {
  placement: {
    type: String,
    default: 'rightBottom',
  },
  cancelText: {
    type: String,
    default: 'Cancel',
  },
  okText: {
    type: String,
    default: 'Yes',
  },
  okType: {
    type: String,
    default: 'danger',
  },
  overlayStyle: {
    type: Object,
    default: () => ({}),
  },
  getPopupContainer: {
    type: Function,
    default: null,
  },
  // Toggle props (from Vue 2 toggle.js mixin)
  defaultOpen: {
    type: Boolean,
    default: undefined,
  },
  open: {
    type: Boolean,
    default: undefined,
  },
}
