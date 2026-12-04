<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { trophyOutline, flameOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import RedGuide from '@/components/RedGuide.vue';
import HoohGuide from '@/components/HoohGuide.vue';

type Boss = 'red' | 'hooh';
const KEY = 'pokeapp.revanchas.tab';
const route = useRoute();

const fromQuery = (): Boss | null => (route.query.b === 'red' || route.query.b === 'hooh' ? route.query.b : null);
const boss = ref<Boss>(fromQuery() ?? (() => {
  try { return localStorage.getItem(KEY) === 'hooh' ? 'hooh' : 'red'; } catch { return 'red'; }
})());

watch(boss, (b) => { try { localStorage.setItem(KEY, b); } catch { /* sin almacenamiento */ } });
watch(() => route.query.b, () => { const q = fromQuery(); if (q) boss.value = q; });
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Combates difíciles" title="Revanchas"
          description="Estrategias paso a paso para Red y Ho-Oh."
          :icon="trophyOutline" tone="orange"
        />

        <nav class="boss" role="tablist" aria-label="Revancha">
          <button type="button" role="tab" :aria-selected="boss === 'red'" :class="{ on: boss === 'red' }" @click="boss = 'red'">
            <IonIcon :icon="trophyOutline" /> Red
          </button>
          <button type="button" role="tab" :aria-selected="boss === 'hooh'" :class="{ on: boss === 'hooh' }" @click="boss = 'hooh'">
            <IonIcon :icon="flameOutline" /> Ho-Oh
          </button>
        </nav>

        <RedGuide v-if="boss === 'red'" />
        <HoohGuide v-else />
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.boss {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px;
  margin-bottom: 14px; padding: 4px; border: 1px solid var(--pk-line); border-radius: 15px;
  background: var(--pk-surface);
}
.boss button {
  display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 42px;
  border: 0; border-radius: 11px; color: var(--pk-dim); background: transparent;
  font: inherit; font-size: 14px; font-weight: 800; cursor: pointer;
}
.boss button ion-icon { font-size: 17px; }
.boss button.on { color: #1d1303; background: linear-gradient(135deg, #ffd27e, #f2a84a); }
@media (orientation: landscape) and (max-height: 500px) {
  .boss { margin-bottom: 8px; padding: 3px; }
  .boss button { min-height: 32px; font-size: 13px; }
}
</style>
