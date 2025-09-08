import type { ThemeTypes } from '@/types/themeTypes/ThemeType';

const azViewerTheme: ThemeTypes = {
  name: 'azViewerTheme',
  dark: false,
  variables: {
    'border-color': '#1e88e5',
    'carousel-control-size': 10
  },
  colors: {
    primary: '#3F51B5',                    // Azul cobalto (nova primária)
    secondary: '#F57C00',                  // Laranja vibrante (nova secundária)
    info: '#00ACC1',                       // Azul ciano técnico
    success: '#43A047',                    // Verde médio funcional
    accent: '#FFB74D',                     // Laranja queimado (botões/ações)
    warning: '#FFC107',                    // Amarelo alerta
    error: '#D32F2F',                      // Vermelho erro
    lightprimary: '#E8EAF6',               // Azul claro para tons suaves
    lightsecondary: '#FFF3E0',             // Laranja claro para hover, contraste
    lightsuccess: '#C8E6C9',
    lighterror: '#FFCDD2',
    lightwarning: '#FFF8E1',
    darkText: '#212121',
    lightText: '#616161',
    darkprimary: '#303F9F',                // Tom escuro da nova primária
    darksecondary: '#E65100',              // Tom escuro da nova secundária
    borderLight: '#D0D0D0',
    inputBorder: '#787878',
    containerBg: '#FAFAFA',
    surface: '#FFFFFF',
    'on-surface-variant': '#FFFFFF',
    facebook: '#4267b2',
    twitter: '#1da1f2',
    linkedin: '#0e76a8',
    gray100: '#FAFAFA',
    primary200: '#9FA8DA',                 // Azul intermediário (hover, etc)
    secondary200: '#FFCC80'                // Laranja intermediário
  }
};

export { azViewerTheme };
