/**
 * Frontend fallback translation keys
 * These keys are used when the translation API fails to load
 * Ported from Vue2 implementation
 */
export const constantsLocale = () => {
  return {
    // Validation messages
    veevalidaion_messages: {
      required: '{field} field is required',
      email: '{field} field must be a valid email',
      min: '{field} field must be at least {length} characters',
      max: '{field} field may not be greater than {length} characters',
      numeric: '{field} field may only contain numeric characters',
      confirmed: '{field} field confirmation does not match',
      url: '{field} must be valid URL',
      password: "{field} doesn't match the required criterias.",
      contact_number: '{field} must be valid',
    },

    // Common keys
    email: 'Email | Emails',
    username: 'Username',
    password: 'Password',
    current_password: 'Current Password',
    new_password: 'New Password',
    name: 'Name',
    login: 'Login',
    reset_password: 'Reset Password',
    change_password: 'Change Password',
    signup: 'Signup',
    first_name: 'First Name',
    last_name: 'Last Name',
    company_name: 'Company Name',
    confirm_password: 'Confirm Password',
    back: 'Back',
    submit: 'Submit',
    error: 'Error',
    success: 'Success',

    // Auth module specific keys
    'auth-module': {
      register: 'Register',
      registered_successfully:
        'You have been registered successfully. Please check your email {email} for activation link.',
      failed_registration: 'Registration Failed',
      personlize_url: 'Personalize URL',
      invalid_credentials: 'Invalid Credentials',
      too_many_requests_try_after_sometimes: 'Too many requests, please try after some time',
      check_email: 'Please check your email for password reset link',
      invalid_token: 'Invalid or expired token',
      registration_failed: 'Registration failed',
      technician_signup_success: 'Technician signup successful',
    },

    // Success messages
    updated_successfully: '{resource} has been updated successfully.',
    created_successfully: '{resource} has been created successfully.',
    added_successfully: '{resource} has been added successfully.',
    saved_successfully: '{resource} has been saved successfully.',
    deleted_successfully: '{resource} has been deleted successfully.',

    // Common UI
    loading_error: 'Unable to load, Please try again',
    no_data: 'No Data Found',
    validation_failed_message:
      'Form fields contain one or more errors, Please correct errors and try again.',

    // Timezone
    timezone: 'Time Zone',

    // Email
    email_or_logon: 'Email or Logon Name',
    logon_name: 'Logon Name',

    // Contact
    contact_no: 'Contact No.',

    // Tenant registration module
    'tenant-registration-module': {
      register: 'Register',
      registered_successfully:
        'You have been registered successfully. Please check your email {email} for activation link.',
      failed_registration: 'Registration Failed',
    },
  }
}
