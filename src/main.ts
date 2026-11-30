import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import { Icon } from '@iconify/vue';
import moment from 'moment';
import 'moment/dist/locale/it.js';
import { definePreset } from '@primeuix/themes';
import Lara from '@primeuix/themes/lara';
import 'primeicons/primeicons.css';
import './style.css';
import './pwa';
import { warmUpServer } from '@/services/serverWakeUp';
import App from './App.vue';
import router from './router';

// Italian is the application locale; call sites may still pass it explicitly.
moment.locale('it');

const TlaLara = definePreset(Lara, {
  semantic: {
    primary: {
      50: '#edf8f4',
      100: '#d4eee4',
      200: '#a9deca',
      300: '#72c7aa',
      400: '#38a886',
      500: '#075b46',
      600: '#064e3b',
      700: '#063b30',
      800: '#052f27',
      900: '#04261f',
      950: '#021713',
    },
  },
  components: {
    button: {
      colorScheme: {
        light: {
          root: {
            secondary: {
              background: '{surface.100}',
              hoverBackground: '{surface.200}',
              activeBackground: '{surface.300}',
              borderColor: '{surface.300}',
              hoverBorderColor: '{surface.400}',
              activeBorderColor: '{surface.500}',
              color: '{surface.700}',
              hoverColor: '{surface.800}',
              activeColor: '{surface.900}',
            },
          },
          outlined: {
            secondary: {
              hoverBackground: '{surface.50}',
              activeBackground: '{surface.100}',
              borderColor: '{surface.300}',
              color: '{surface.700}',
            },
          },
          text: {
            secondary: {
              hoverBackground: '{surface.100}',
              activeBackground: '{surface.200}',
              color: '{surface.700}',
            },
          },
        },
      },
    },
    card: {
      root: {
        shadow: 'none',
      },
    },
    // Lara's tags are saturated filled pills; TLA uses quiet tinted labels
    // with a soft corner so status reads as metadata, not as a button.
    tag: {
      root: {
        fontSize: '0.75rem',
        fontWeight: '600',
        padding: '0.125rem 0.5rem',
        gap: '0.25rem',
        borderRadius: '6px',
        roundedBorderRadius: '6px',
      },
      icon: {
        size: '0.7rem',
      },
      colorScheme: {
        light: {
          primary: { background: '{primary.50}', color: '{primary.600}' },
          secondary: { background: '{surface.100}', color: '{surface.600}' },
          success: { background: '{primary.50}', color: '{primary.600}' },
          info: { background: '{sky.50}', color: '{sky.700}' },
          warn: { background: '{amber.50}', color: '{amber.700}' },
          danger: { background: '{red.50}', color: '{red.700}' },
          contrast: { background: '{surface.900}', color: '{surface.0}' },
        },
        dark: {
          primary: { background: 'color-mix(in srgb, {primary.400}, transparent 85%)', color: '{primary.300}' },
          secondary: { background: '{surface.800}', color: '{surface.300}' },
          success: { background: 'color-mix(in srgb, {primary.400}, transparent 85%)', color: '{primary.300}' },
          info: { background: 'color-mix(in srgb, {sky.400}, transparent 85%)', color: '{sky.300}' },
          warn: { background: 'color-mix(in srgb, {amber.400}, transparent 85%)', color: '{amber.300}' },
          danger: { background: 'color-mix(in srgb, {red.400}, transparent 85%)', color: '{red.300}' },
          contrast: { background: '{surface.0}', color: '{surface.900}' },
        },
      },
    },
  },
});

async function enableMocking(): Promise<void> {
  if (
    import.meta.env.PROD ||
    import.meta.env.VITE_DISABLE_MSW === 'true' ||
    import.meta.env.VITE_API_URL
  ) {
    return;
  }
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

await enableMocking();
// Start booting a sleeping API machine before the first real request needs it.
warmUpServer();

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(PrimeVue, {
  theme: {
    preset: TlaLara,
    options: {
      darkModeSelector: '.app-dark',
      cssLayer: {
        name: 'primevue',
        order: 'theme, base, primevue',
      },
    },
  },
});
app.use(ConfirmationService);
app.use(ToastService);
app.component('IconifyIcon', Icon);

app.mount('#app');
