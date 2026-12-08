export function transformBarcode(barcode) {
  return {
    id: barcode.id,
    autoGenerationStrategy: barcode.autoGenerationStrategy,
    startedFrom: barcode.startedFrom,
    prefix: barcode.prefix,
    currentValue: barcode.currentValue,
    printFrom: barcode.printFrom,
    printTo: barcode.printTo,
    barcodeData: barcode.barcodeData,
  }
}

export function transformBarcodeForServer(barcode) {
  return {
    id: barcode.id,
    autoGenerationStrategy: barcode.autoGenerationStrategy,
    startedFrom: barcode.startedFrom,
    prefix: barcode.prefix,
    currentValue: barcode.currentValue,
    printFrom: Number(barcode.printFrom),
    printTo: Number(barcode.printTo),
    barcodeData: barcode.barcodeData,
  }
}
// Renderers lay out labels in inches, so an mm config is converted once on read.
export function toInchDimensions(barcodeConfiguration) {
  if (!barcodeConfiguration || barcodeConfiguration.measurementUnit !== 'mm') {
    return barcodeConfiguration
  }
  return {
    ...barcodeConfiguration,
    width: barcodeConfiguration.width / 25.4,
    height: barcodeConfiguration.height / 25.4,
  }
}

export function transformBarcodeConfigurationForServer(barcodeConfiguration) {
  return {
    id: barcodeConfiguration.id,
    width: barcodeConfiguration.width,
    height: barcodeConfiguration.height,
    measurementUnit: barcodeConfiguration.measurementUnit || 'inch',
    printerResolution: barcodeConfiguration.printerResolution,
    labelsPerRow: barcodeConfiguration.labelsPerRow,
    gap: barcodeConfiguration.gap,
    barcodeCustomfieldKeys: barcodeConfiguration.barcodeCustomfieldKeys,
    barcodeMandatoryPropKeys: barcodeConfiguration.barcodeMandatoryPropKeys,
  }
}
export function transformBarcodeConfiguration(barcodeConfiguration) {
  return {
    width: barcodeConfiguration.width,
    height: barcodeConfiguration.height,
    measurementUnit: barcodeConfiguration.measurementUnit || 'inch',
    printerResolution: barcodeConfiguration.printerResolution,
    labelsPerRow: barcodeConfiguration.labelsPerRow,
    gap: barcodeConfiguration.gap,
  }
}
