import BaseModule from '../baseModules'
import config from './config'

class DigitalSignatureModule extends BaseModule {
  constructor() {
    super('digital-signature', config)
    this.routes = []
  }
}

export default DigitalSignatureModule
