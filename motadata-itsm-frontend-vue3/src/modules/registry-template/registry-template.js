import BaseModule from '../baseModules'
import routes from './registry-template-routes'
import config from './config'

class RegistryTemplateModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default RegistryTemplateModule
