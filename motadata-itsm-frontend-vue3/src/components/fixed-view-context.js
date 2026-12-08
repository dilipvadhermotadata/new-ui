// Shared by FlotoFixedView and FlotoScrollView: a scroll view's height follows its content,
// so fixed views inside it must not collapse even when an outer fixed view allows it.
export const FIXED_VIEW_CONTEXT = Symbol('floto-fixed-view')
