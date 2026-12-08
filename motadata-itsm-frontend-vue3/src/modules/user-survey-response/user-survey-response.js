import BaseModule from '../baseModules'
import Routes from './user-survey-response-routes.js'
import configs from './config'

class UserSurveyResponseModule extends BaseModule {
  constructor(config = configs) {
    super(config.name, config)
    this.translationKey = config.translationKey || config.name
  }

  getRoutes() {
    return Routes
  }
}

export default UserSurveyResponseModule
