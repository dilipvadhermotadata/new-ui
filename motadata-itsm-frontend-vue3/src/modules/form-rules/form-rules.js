import BaseModule from '../baseModules'
import routes from './form-rules-routes'
import config from './config'

class FormRulesModule extends BaseModule {
  constructor() {
    super('form-rules', config)
    this.routes = routes
  }
}

export default FormRulesModule
