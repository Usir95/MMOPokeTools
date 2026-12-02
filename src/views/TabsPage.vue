<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterOutlet, IonBadge, IonModal } from '@ionic/vue';
import {
  homeOutline, leafOutline, pawOutline, gridOutline, appsOutline,
  peopleOutline, barbellOutline, cashOutline, bookOutline, calculatorOutline,
  layersOutline, sunnyOutline, moonOutline, chevronForwardOutline, eggOutline,
} from 'ionicons/icons';
import { PLANT_BY_ID } from '@/data/plants';
import { plan } from '@/lib/timer';
import type { Crop } from '@/types';

const router = useRouter();
const route = useRoute();
const menuOpen = ref(false);
const lightMode = ref(false);
const goHome = () => router.push('/');
const menuModules = [
  { path: '/pokedex', title: 'Pokédex', description: 'Especies y estadísticas', icon: pawOutline, tone: 'red' },
  { path: '/tipos', title: 'Tipos', description: 'Debilidades y cobertura', icon: gridOutline, tone: 'cyan' },
  { path: '/crianza', title: 'Crianza', description: 'Planifica IVs y naturaleza', icon: eggOutline, tone: 'pink' },
  { path: '/equipo', title: 'Equipo', description: 'Planifica seis Pokémon', icon: peopleOutline, tone: 'purple' },
  { path: '/evs', title: 'Entrenamiento EV', description: 'Hordas por región', icon: barbellOutline, tone: 'green' },
  { path: '/dinero', title: 'Entrenadores', description: 'Farmeo de Pokéyen', icon: cashOutline, tone: 'gold' },
  { path: '/recetario', title: 'Recetario', description: 'Bayas y objetos', icon: bookOutline, tone: 'blue' },
  { path: '/calculadora', title: 'Calculadora', description: 'Materiales y parcelas', icon: calculatorOutline, tone: 'purple' },
  { path: '/cultivos', title: 'Cultivos', description: 'Riego y cosecha', icon: leafOutline, tone: 'green' },
  { path: '/sobrantes', title: 'Sobrantes', description: 'Optimiza tus semillas', icon: layersOutline, tone: 'orange' },
] as const;

function openModule(path: string) {
  menuOpen.value = false;
  void router.push(path);
}

function toggleTheme() {
  document.dispatchEvent(new Event('poketools:toggle-theme'));
  lightMode.value = document.documentElement.classList.contains('pk-light');
}

function handleMenuBack(event: Event) {
  if (!menuOpen.value) return;
  event.preventDefault();
  menuOpen.value = false;
}
const crops = ref<Crop[]>([]);
const now = ref(Date.now());

function readCrops() {
  try {
    const value = JSON.parse(localStorage.getItem('pokeapp.crops') || '[]');
    crops.value = Array.isArray(value) ? value : [];
  } catch {
    crops.value = [];
  }
}

const cropAlerts = computed(() => crops.value.filter((crop) => {
  const berry = PLANT_BY_ID.get(crop.berryId);
  if (!berry) return false;
  const schedule = plan(berry, crop.plantedAt);
  return now.value >= schedule.readyAt || (schedule.waterAt !== null && now.value >= schedule.waterAt);
}).length);

let refresh: number;
onMounted(() => {
  readCrops();
  lightMode.value = document.documentElement.classList.contains('pk-light');
  window.addEventListener('focus', readCrops);
  window.addEventListener('storage', readCrops);
  window.addEventListener('pokeapp:crops-changed', readCrops);
  document.addEventListener('poketools:back', handleMenuBack);
  refresh = window.setInterval(() => {
    now.value = Date.now();
    readCrops();
  }, 30_000);
});
onUnmounted(() => {
  clearInterval(refresh);
  window.removeEventListener('focus', readCrops);
  window.removeEventListener('storage', readCrops);
  window.removeEventListener('pokeapp:crops-changed', readCrops);
  document.removeEventListener('poketools:back', handleMenuBack);
});
</script>

<template>
  <IonTabs>
    <IonRouterOutlet />
    <IonTabBar slot="bottom">
      <IonTabButton tab="inicio" href="/" class="home-tab" @click.prevent="goHome">
        <span class="icon-wrap"><IonIcon :icon="homeOutline" /></span>
        <IonLabel>Inicio</IonLabel>
      </IonTabButton>
      <IonTabButton tab="pokedex" href="/pokedex" class="pokedex-tab">
        <span class="icon-wrap"><IonIcon :icon="pawOutline" /></span>
        <IonLabel>Pokédex</IonLabel>
      </IonTabButton>
      <IonTabButton tab="tipos" href="/tipos" class="types-tab">
        <span class="icon-wrap"><IonIcon :icon="gridOutline" /></span>
        <IonLabel>Tipos</IonLabel>
      </IonTabButton>
      <IonTabButton tab="cultivos" href="/cultivos" class="crop-tab">
        <span class="icon-wrap crop-icon">
          <IonIcon :icon="leafOutline" />
          <IonBadge v-if="cropAlerts" class="alert-badge">{{ cropAlerts > 9 ? '9+' : cropAlerts }}</IonBadge>
        </span>
        <IonLabel>Cultivos</IonLabel>
      </IonTabButton>
      <IonTabButton tab="mas" class="more-tab" :class="{ 'menu-selected': menuOpen || !['/','/pokedex','/tipos','/cultivos'].includes(route.path) }" @click="menuOpen = true">
        <span class="icon-wrap"><IonIcon :icon="appsOutline" /></span>
        <IonLabel>Más</IonLabel>
      </IonTabButton>
    </IonTabBar>

    <IonModal :is-open="menuOpen" :initial-breakpoint="0.82" :breakpoints="[0, 0.82, 1]" @did-dismiss="menuOpen = false">
      <section class="more-menu">
        <header><div><small>Navegación</small><h2>Todas las herramientas</h2></div><span>{{ menuModules.length }} módulos</span></header>
        <div class="module-menu-grid">
          <button v-for="item in menuModules" :key="item.path" :class="item.tone" @click="openModule(item.path)">
            <span class="menu-icon"><IonIcon :icon="item.icon" /></span>
            <span class="menu-copy"><strong>{{ item.title }}</strong><small>{{ item.description }}</small></span>
            <IonIcon class="menu-arrow" :icon="chevronForwardOutline" />
          </button>
        </div>
        <button class="theme-setting" type="button" @click="toggleTheme">
          <span><IonIcon :icon="lightMode ? moonOutline : sunnyOutline" /></span>
          <div><strong>{{ lightMode ? 'Activar modo oscuro' : 'Activar modo claro' }}</strong><small>La preferencia se guarda automáticamente</small></div>
          <i :class="{ active: lightMode }"><b /></i>
        </button>
      </section>
    </IonModal>
  </IonTabs>
</template>

<style scoped>
ion-tab-bar {
  --border: 0;
  position: relative;
  width: calc(100% - 24px);
  max-width: 520px;
  height: 74px;
  margin: 0 auto calc(9px + env(safe-area-inset-bottom));
  padding: 7px;
  border: 1px solid color-mix(in srgb, var(--pk-line) 82%, white);
  border-radius: 23px;
  background: rgba(17, 25, 37, .9);
  box-shadow: 0 16px 38px rgba(0, 0, 0, .38), inset 0 1px rgba(255,255,255,.05);
  backdrop-filter: blur(22px) saturate(135%);
  overflow: hidden;
}
ion-tab-button {
  --background: transparent;
  --color: var(--pk-faint);
  --color-selected: #f6f8ff;
  font-size: 11px;
  font-weight: 700;
  --padding-start: 3px;
  --padding-end: 3px;
  min-height: 58px;
  min-width: 0;
  border-radius: 17px;
  transition: background .2s ease, transform .2s ease, color .2s ease;
}
ion-tab-button.tab-selected {
  background: linear-gradient(135deg, rgba(122,162,255,.24), rgba(156,124,255,.18));
  box-shadow: inset 0 0 0 1px rgba(146,166,255,.15);
}
ion-tab-button:active { transform: scale(.96); }
.icon-wrap {
  position: relative;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  margin-bottom: 3px;
  border-radius: 13px;
  color: #07111b;
  box-shadow: 0 7px 17px rgba(0,0,0,.22), inset 0 1px rgba(255,255,255,.35);
  transition: transform .2s ease, box-shadow .2s ease, filter .2s ease;
}
ion-icon {
  font-size: 21px;
}
.home-tab .icon-wrap {
  background: linear-gradient(145deg, #87d9ef, #49b8da);
}
.pokedex-tab .icon-wrap {
  background: linear-gradient(145deg, #ff9ca3, #e85f69);
}
.types-tab .icon-wrap {
  background: linear-gradient(145deg, #87d9ef, #49b8da);
}
.more-tab .icon-wrap {
  background: linear-gradient(145deg, #c0a7ff, #8872e8);
}
.crop-tab .icon-wrap {
  background: linear-gradient(145deg, #78e7ab, #36bd7a);
}
ion-tab-button.tab-selected .icon-wrap {
  transform: translateY(-1px) scale(1.06);
  filter: saturate(1.08) brightness(1.06);
  box-shadow: 0 9px 22px color-mix(in srgb, currentColor 22%, transparent), inset 0 1px rgba(255,255,255,.45);
}
.more-tab.menu-selected { background: linear-gradient(135deg, rgba(122,162,255,.24), rgba(156,124,255,.18)); }
.more-tab.menu-selected .icon-wrap { transform: translateY(-1px) scale(1.06); }
.alert-badge {
  position: absolute;
  top: -6px;
  right: -7px;
  min-width: 18px;
  height: 18px;
  padding: 2px 5px;
  border: 2px solid #111925;
  border-radius: 999px;
  font-size: 9px;
  font-weight: 800;
  line-height: 10px;
  --background: var(--pk-danger);
  --color: white;
}
.more-menu { min-height: 100%; padding: 22px max(16px,env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left)); color: var(--pk-text); background: var(--pk-bg); }
.more-menu header { display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px }.more-menu header small{color:var(--pk-accent);font-size:9px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.more-menu header h2{margin:2px 0 0;font-size:23px}.more-menu header>span{padding:5px 9px;border:1px solid var(--pk-line);border-radius:99px;color:var(--pk-dim);background:var(--pk-surface);font-size:9px}
.module-menu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.module-menu-grid>button{--tone:#6da6ff;display:flex;align-items:center;gap:9px;min-width:0;padding:11px;color:var(--pk-text);text-align:left;font:inherit;cursor:pointer;border:1px solid var(--pk-line);border-radius:16px;background:var(--pk-surface)}.module-menu-grid>button.red{--tone:#f06972}.module-menu-grid>button.cyan{--tone:#49b8da}.module-menu-grid>button.purple{--tone:#9b7af0}.module-menu-grid>button.green{--tone:#43d68a}.module-menu-grid>button.gold{--tone:#f2a84a}.module-menu-grid>button.orange{--tone:#ef9343}.module-menu-grid>button.pink{--tone:#f27fb8}.menu-icon{display:grid;place-items:center;width:39px;height:39px;flex:none;border-radius:12px;color:#08111f;background:var(--tone)}.menu-icon ion-icon{font-size:20px}.menu-copy{display:flex;min-width:0;flex:1;flex-direction:column}.menu-copy strong{font-size:12px}.menu-copy small{margin-top:2px;overflow:hidden;color:var(--pk-dim);font-size:8.5px;white-space:nowrap;text-overflow:ellipsis}.menu-arrow{flex:none;color:var(--pk-faint);font-size:14px}
.theme-setting{display:flex;align-items:center;gap:11px;width:100%;margin-top:13px;padding:12px;color:var(--pk-text);text-align:left;font:inherit;cursor:pointer;border:1px solid var(--pk-line);border-radius:16px;background:var(--pk-surface)}.theme-setting>span{display:grid;place-items:center;width:39px;height:39px;flex:none;border-radius:12px;color:#161006;background:linear-gradient(145deg,#ffe28d,#f2a84a)}.theme-setting>div{display:flex;min-width:0;flex:1;flex-direction:column}.theme-setting strong{font-size:12px}.theme-setting small{margin-top:2px;color:var(--pk-dim);font-size:9px}.theme-setting i{display:flex;width:38px;height:22px;padding:3px;border-radius:99px;background:var(--pk-surface-3);transition:background .2s}.theme-setting i b{width:16px;height:16px;border-radius:50%;background:var(--pk-text);transition:transform .2s}.theme-setting i.active{background:var(--pk-accent)}.theme-setting i.active b{transform:translateX(16px)}

@media (min-width: 760px) {
  ion-tab-bar { margin-bottom: 14px; }
}
</style>
