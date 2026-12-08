export const calculateTableHeight = (length, defaultHeight = 350, initHeight = 80) => {
  let height = initHeight
  if (!length) {
    return height
  }
  if (length && length <= 7) {
    height = length * 43 + 50 > 150 ? length * 43 + 50 : 150
  } else {
    height = defaultHeight
  }
  return height
}
