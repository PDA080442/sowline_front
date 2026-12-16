import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

const light = {
  dark: false,
  colors: {
    background: '#F6F5F3',
    surface: '#FFFFFF',
    primary: '#15803D',
    secondary: '#44403C',
    error: '#B91C1C',
    success: '#15803D',
    info: '#1D4ED8',
    warning: '#A16207',
    'on-primary': '#FFFFFF',
    'on-background': '#1C1917',
    'on-surface': '#1C1917',
    muted: '#57534E',
  },
}

const dark = {
  dark: true,
  colors: {
    background: '#1C1917',
    surface: '#292524',
    primary: '#4ADE80',
    secondary: '#D6D3D1',
    error: '#FCA5A5',
    success: '#4ADE80',
    info: '#93C5FD',
    warning: '#FACC15',
    'on-primary': '#052E16',
    'on-background': '#FAFAF9',
    'on-surface': '#FAFAF9',
    muted: '#D6D3D1',
  },
}

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'sowline',
    themes: {
      sowline: light,
      sowlineDark: dark,
    },
  },
  defaults: {
    VBtn: {
      rounded: 'lg',
      elevation: 0,
    },
    VTextField: {
      variant: 'outlined',
      density: 'comfortable',
      rounded: 'lg',
      color: 'primary',
    },
    VSelect: {
      variant: 'outlined',
      density: 'comfortable',
      rounded: 'lg',
      color: 'primary',
    },
    VCheckbox: {
      color: 'primary',
      density: 'comfortable',
    },
    VCard: {
      rounded: 'lg',
      elevation: 0,
    },
  },
})

export default vuetify
