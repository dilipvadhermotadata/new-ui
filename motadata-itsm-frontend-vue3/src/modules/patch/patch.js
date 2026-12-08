import BaseModule from '../baseModules'
import routes from './patch-routes'
import config from './config'

class PatchModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default PatchModule
