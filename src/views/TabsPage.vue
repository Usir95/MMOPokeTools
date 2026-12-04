<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterOutlet, IonBadge } from '@ionic/vue';
import { leafOutline, peopleOutline, eggOutline, trophyOutline } from 'ionicons/icons';
import { badges, badgeText, refreshBadges, BADGES_EVENT } from '@/lib/badges';

const route = useRoute();

let refresh: number;
onMounted(() => {
  refreshBadges();
  window.addEventListener('focus', refreshBadges);
  window.addEventListener('storage', refreshBadges);
  window.addEventListener('pokeapp:crops-changed', refreshBadges);
  window.addEventListener(BADGES_EVENT, refreshBadges);
  refresh = window.setInterval(refreshBadges, 30_000);
});
onUnmounted(() => {
  clearInterval(refresh);
  window.removeEventListener('focus', refreshBadges);
  window.removeEventListener('storage', refreshBadges);
  window.removeEventListener('pokeapp:crops-changed', refreshBadges);
  window.removeEventListener(BADGES_EVENT, refreshBadges);
});
watch(() => route.path, refreshBadges);
</script>

<template>
  <IonTabs>
    <IonRouterOutlet />
    <IonTabBar slot="bottom">
      <IonTabButton tab="crianza" href="/crianza" class="breed-tab">
        <span class="icon-wrap">
          <IonIcon :icon="eggOutline" />
          <IonBadge v-if="badges.crianza" class="alert-badge">{{ badgeText(badges.crianza) }}</IonBadge>
        </span>
        <IonLabel>Crianza</IonLabel>
      </IonTabButton>
      <IonTabButton tab="equipo" href="/equipo" class="team-tab">
        <span class="icon-wrap"><IonIcon :icon="peopleOutline" /></span>
        <IonLabel>Equipo</IonLabel>
      </IonTabButton>
      <IonTabButton tab="inicio" href="/" class="ball-tab">
        <span class="ball" aria-hidden="true"><i /></span>
        <IonLabel>Inicio</IonLabel>
      </IonTabButton>
      <IonTabButton tab="revanchas" href="/revanchas" class="rematch-tab">
        <span class="icon-wrap">
          <IonIcon :icon="trophyOutline" />
          <IonBadge v-if="badges.revanchas" class="alert-badge">{{ badgeText(badges.revanchas) }}</IonBadge>
        </span>
        <IonLabel>Revanchas</IonLabel>
      </IonTabButton>
      <IonTabButton tab="cultivos" href="/cultivos" class="crop-tab">
        <span class="icon-wrap">
          <IonIcon :icon="leafOutline" />
          <IonBadge v-if="badges.cultivos" class="alert-badge">{{ badgeText(badges.cultivos) }}</IonBadge>
        </span>
        <IonLabel>Cultivos</IonLabel>
      </IonTabButton>
    </IonTabBar>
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
  overflow: visible;
  contain: none;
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
.breed-tab .icon-wrap { background: linear-gradient(145deg, #ffb3d9, #f27fb8); }
.team-tab .icon-wrap { background: linear-gradient(145deg, #c0a7ff, #8b78ee); }
.rematch-tab .icon-wrap { background: linear-gradient(145deg, #ffd078, #f2a84a); }
.crop-tab .icon-wrap { background: linear-gradient(145deg, #78e7ab, #36bd7a); }
ion-tab-button.ball-tab { overflow: visible; }
ion-tab-button.ball-tab::part(native) { overflow: visible; }
.ball {
  position: relative;
  width: 58px;
  height: 58px;
  margin: -30px 0 3px;
  flex: none;
  border: 3px solid #0b0f19;
  border-radius: 50%;
  background: linear-gradient(#9c7cff 0 46%, #0b0f19 46% 54%, #c9d4ee 54%);
  box-shadow: 0 10px 24px rgba(0,0,0,.4);
  transition: transform .2s ease, box-shadow .2s ease;
}
.ball i {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 18px;
  height: 18px;
  border: 3px solid #0b0f19;
  border-radius: 50%;
  background: #e8eefc;
  transform: translate(-50%, -50%);
}
.ball-tab.tab-selected .ball { transform: translateY(-2px) scale(1.05); box-shadow: 0 12px 28px rgba(156,124,255,.45); }
ion-tab-button.tab-selected .icon-wrap {
  transform: translateY(-1px) scale(1.06);
  filter: saturate(1.08) brightness(1.06);
  box-shadow: 0 9px 22px color-mix(in srgb, currentColor 22%, transparent), inset 0 1px rgba(255,255,255,.45);
}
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
@media (min-width: 760px) {
  ion-tab-bar { margin-bottom: 14px; }
}

/* Celular en horizontal: barra baja y solo íconos para dejar espacio al contenido. */
@media (orientation: landscape) and (max-height: 500px) {
  ion-tab-bar { height: 54px; max-width: 420px; padding: 5px; margin-bottom: calc(6px + env(safe-area-inset-bottom)); border-radius: 18px; }
  ion-tab-button { min-height: 44px; border-radius: 13px; }
  ion-tab-button ion-label { display: none; }
  .icon-wrap { width: 32px; height: 32px; margin: 0; border-radius: 10px; }
  ion-icon { font-size: 18px; }
  .ball { width: 44px; height: 44px; margin: -16px 0 0; }
  .ball i { width: 13px; height: 13px; border-width: 2.5px; }
}
</style>
