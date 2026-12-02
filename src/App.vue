<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { useRouter } from 'vue-router';
import { App as CapacitorApp } from '@capacitor/app';

type Theme = 'dark' | 'light';
const THEME_KEY = 'poketools.theme';
const theme = ref<Theme>('dark');
const router = useRouter();

let removeNativeBackListener: (() => Promise<void>) | undefined;

function applyTheme(value: Theme) {
  theme.value = value;
  document.documentElement.classList.toggle('pk-light', value === 'light');
  document.documentElement.style.colorScheme = value;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', value === 'light' ? '#eef3fb' : '#0b1220');
}

function toggleTheme() {
  const next = theme.value === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

function handleThemeRequest() {
  toggleTheme();
}

async function navigateBack() {
  const request = new CustomEvent('poketools:back', { cancelable: true });
  document.dispatchEvent(request);
  if (request.defaultPrevented) return;

  const overlays = Array.from(document.querySelectorAll(
    'ion-alert, ion-action-sheet, ion-modal, ion-popover, ion-picker, ion-loading',
  )) as Array<HTMLElement & { dismiss?: () => Promise<boolean> }>;
  const overlay = overlays.at(-1);
  if (overlay?.dismiss) {
    await overlay.dismiss();
    return;
  }
  if (router.currentRoute.value.path === '/') return;
  if (window.history.state?.back) router.back();
  else await router.replace('/');
}

onMounted(() => {
  const saved = localStorage.getItem(THEME_KEY);
  const preferred: Theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  applyTheme(saved === 'light' || saved === 'dark' ? saved : preferred);
  document.addEventListener('poketools:toggle-theme', handleThemeRequest);
  CapacitorApp.addListener('backButton', navigateBack).then((handle) => {
    removeNativeBackListener = () => handle.remove();
  });
});
onUnmounted(() => {
  document.removeEventListener('poketools:toggle-theme', handleThemeRequest);
  void removeNativeBackListener?.();
});
</script>

<template>
  <IonApp>
    <IonRouterOutlet />
  </IonApp>
</template>
