<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonContent, IonSearchbar,
  IonSegment, IonSegmentButton, IonLabel,
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { BERRIES } from '@/data/berries';
import { CRAFTS, NPC_LABEL } from '@/data/crafts';
import { seedOptions } from '@/lib/seeds';
import { nameOf, norm } from '@/lib/calc';
import SeedChips from '@/components/SeedChips.vue';
import BerryIcon from '@/components/BerryIcon.vue';
import ModuleHero from '@/components/ModuleHero.vue';
import { bookOutline } from 'ionicons/icons';

const router = useRouter();
const tab = ref<'bayas' | 'objetos'>('bayas');
const q = ref('');

const berries = computed(() => {
  const needle = norm(q.value);
  return BERRIES.filter(
    (b) => !needle || norm(b.es).includes(needle) || norm(b.en).includes(needle) || norm(b.effect).includes(needle),
  );
});

const crafts = computed(() => {
  const needle = norm(q.value);
  return CRAFTS.filter(
    (c) => !needle || norm(c.es).includes(needle) || norm(c.en).includes(needle) || norm(c.effect).includes(needle),
  );
});

const bestSeeds = (id: string) => {
  const b = BERRIES.find((x) => x.id === id)!;
  return seedOptions(b.flavors)[0] ?? [];
};
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Guía de fabricación" title="Recetario"
          description="Explora todas las bayas, sus semillas, efectos y objetos fabricables."
          :icon="bookOutline" tone="blue"
        />

        <section class="browser-controls">
        <IonSegment v-model="tab">
          <IonSegmentButton value="bayas"><IonLabel>Bayas</IonLabel></IonSegmentButton>
          <IonSegmentButton value="objetos"><IonLabel>Objetos</IonLabel></IonSegmentButton>
        </IonSegment>
        <IonSearchbar v-model="q" placeholder="Buscar por nombre o efecto" />
        </section>
        <template v-if="tab === 'bayas'">
          <div class="row-list">
          <button v-for="b in berries" :key="b.id" class="row" @click="router.push(`/baya/${b.id}`)">
            <BerryIcon :id="b.id" :name="b.es" />
            <div class="row-body">
              <div class="top">
                <span class="name">{{ b.es }}</span>
                <span class="en">{{ b.en }}</span>
                <span class="time">{{ b.hours }} h</span>
              </div>
              <SeedChips :seeds="bestSeeds(b.id)" />
              <div class="sub">{{ b.effect }} · da {{ b.yieldMin }}–{{ b.yieldMax }}</div>
            </div>
          </button>
          </div>
          <p v-if="!berries.length" class="pk-empty">Ninguna baya coincide.</p>
        </template>

        <template v-else>
          <div class="row-list">
          <button v-for="c in crafts" :key="c.id" class="row" @click="router.push(`/objeto/${c.id}`)">
            <div class="top">
              <span class="name">{{ c.es }}</span>
              <span class="en">{{ c.en }}</span>
            </div>
            <div class="recipe">
              <span v-if="c.powder" class="pk-chip">{{ c.powder }} Polvo</span>
              <span v-for="i in c.ingredients" :key="i.id" class="pk-chip">
                {{ i.qty }} {{ nameOf(i.id) }}
              </span>
            </div>
            <div class="sub">{{ NPC_LABEL[c.npc] }}</div>
          </button>
          </div>
          <p v-if="!crafts.length" class="pk-empty">Ningún objeto coincide.</p>
        </template>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.row {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  width: 100%;
  text-align: left;
  background:
    radial-gradient(circle at 100% 0, rgba(109,166,255,.09), transparent 40%),
    linear-gradient(145deg, color-mix(in srgb, var(--pk-surface) 94%, white), var(--pk-surface));
  border: 1px solid var(--pk-line);
  border-radius: var(--pk-radius);
  padding: 13px;
  margin-bottom: 9px;
  color: var(--pk-text);
  font: inherit;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(0,0,0,.12);
  transition: transform .16s ease, border-color .16s ease, background .16s ease;
}
.browser-controls {
  margin-bottom: 15px;
  padding: 8px;
  border: 1px solid var(--pk-line);
  border-radius: 18px;
  background: var(--pk-surface);
  box-shadow: 0 12px 30px rgba(0,0,0,.16), inset 0 1px rgba(255,255,255,.04);
}
.row:active {
  background: var(--pk-surface-2);
  transform: scale(.985);
}
.row:hover { border-color: color-mix(in srgb, var(--pk-accent) 42%, var(--pk-line)); }
.row-body { flex: 1; min-width: 0; padding: 1px 2px 0 0; }
.top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 9px;
}
.name {
  font-size: 17px;
  font-weight: 650;
}
.en {
  font-size: 12px;
  color: var(--pk-faint);
}
.time {
  margin-left: auto;
  font-size: 13px;
  font-weight: 650;
  color: var(--pk-accent);
  background: color-mix(in srgb, var(--pk-accent) 11%, transparent);
  border-radius: 999px;
  padding: 2px 8px;
  font-variant-numeric: tabular-nums;
}
.recipe {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.sub {
  margin-top: 9px;
  font-size: 12.5px;
  color: var(--pk-dim);
  line-height: 1.35;
}
ion-searchbar {
  --background: var(--pk-surface);
  --color: var(--pk-text);
  --placeholder-color: var(--pk-faint);
  --border-radius: 11px;
  --box-shadow: none;
  padding: 7px 2px 0;
}
ion-segment {
  --background: var(--pk-surface);
  margin: 0;
  border-radius: 10px;
}
ion-segment-button {
  --color: var(--pk-dim);
  --color-checked: var(--pk-text);
  --indicator-color: var(--pk-surface-2);
  --border-radius: 8px;
  min-height: 34px;
  font-size: 13px;
  font-weight: 600;
}

/* Lista en columnas cuando hay ancho; las tarjetas de una fila miden lo mismo. */
.row-list { display: grid; gap: 9px; }
.row-list > .row { margin-bottom: 0; }
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .row-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {
  .row-list { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
