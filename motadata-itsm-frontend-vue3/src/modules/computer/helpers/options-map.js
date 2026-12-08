// import { getRootPluaralTranslator } from '@utils/get-module-translator'
// const __rootTc = getRootPluaralTranslator()

export const osPlatformOptions = () => [
  { text: 'Windows', key: 'windows' },
  { text: 'MAC', key: 'mac' },
  // { text: 'Unix', key: 'unix' },
  { text: 'Linux Ubuntu', key: 'unix_ubuntu' },
  { text: 'Linux Mint', key: 'unix_mint' },
  { text: 'Linux Centos', key: 'unix_centos' },
  { text: 'Linux Redhat', key: 'unix_red_hat' },
  { text: 'Linux Opensuse', key: 'unix_open_suse' },
  { text: 'Linux Suse', key: 'unix_suse' },
  { text: 'Linux Debian', key: 'unix_debian' },
  { text: 'Linux Pardus', key: 'unix_pardus' },
  { text: 'Linux Oracle', key: 'unix_oracle_linux' },
  { text: 'Linux Rocky', key: 'unix_rocky_linux' },
  { text: 'Linux Alma', key: 'unix_alma_linux' },
  // { text: 'Unix Fedora', key: 'unix_fedora' },
  // { text: 'Unix Solaris', key: 'unix_solaris' },
]
export const architectureOptions = () => [
  { text: 'All', key: 'all' },
  { text: '64 BIT', key: 'bit_64' },
  { text: '32 BIT', key: 'bit_32' },
  { text: 'ARM64', key: 'arm64' },
  { text: 'None', key: 'none' },
]

export const systemHealthSettingOptions = () => [
  { text: 'Healthy', key: 'healthy', color: '#3CB371' },
  { text: 'Vulnerable', key: 'vulnerable', color: '#f58518' },
  { text: 'Highly Vulnerable', key: 'highly_vulnerable', color: '#ff3636' },
]

// Dot colors for the detail-v2 meta strip and sidebar field row. The option
// list above carries raw hex for pickers/badges elsewhere; the detail UI uses
// the same semantic --secondary-* tokens every other module's meta strip does.
// Shared by primary-row-v2.vue and useComputerFields.js so the two can't
// render the same health state in two different colors.
export const systemHealthColor = () => ({
  healthy: 'var(--secondary-green)',
  vulnerable: 'var(--secondary-orange)',
  highly_vulnerable: 'var(--secondary-red)',
})
