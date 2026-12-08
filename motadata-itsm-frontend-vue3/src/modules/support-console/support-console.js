import BaseModule from '../baseModules'
import routes from './support-console-routes'
import config from './config'

class SupportConsoleModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default SupportConsoleModule
