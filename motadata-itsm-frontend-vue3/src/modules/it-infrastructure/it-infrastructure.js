import BaseModule from '../baseModules'
import routes from './it-infrastructure-routes'
import config from './config'

class ITInfraStructureModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ITInfraStructureModule
