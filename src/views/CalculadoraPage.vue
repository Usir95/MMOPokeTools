<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonContent,
  IonSelect, IonSelectOption, IonInput, IonIcon,
} from '@ionic/vue';
import {
  calculatorOutline, sparklesOutline, leafOutline, bagHandleOutline,
  flaskOutline,
} from 'ionicons/icons';
import { CRAFTS, MATERIAL_BY_ID } from '@/data/crafts';
import { BERRY_BY_ID } from '@/data/berries';
import { expand, nameOf, fmt } from '@/lib/calc';
import ModuleHero from '@/components/ModuleHero.vue';

const target = ref('pp_max');
const qty = ref(10);

const craft = computed(() => CRAFTS.find((c) => c.id === target.value)!);
const n = computed(() => Math.max(1, Math.floor(Number(qty.value) || 1)));
const needs = computed(() => expand(target.value, n.value));

/** Bayas a cultivar, con sus horas de crecimiento. */
const toGrow = computed(() =>
  [...needs.value.berries].map(([id, amount]) => ({ berry: BERRY_BY_ID.get(id)!, amount })),
);
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Taller de fabricación" title="Calculadora"
          description="Elige un objeto y descubre materiales, bayas y parcelas necesarias."
          :icon="calculatorOutline" tone="purple"
        />

        <div class="pk-card form">
          <label class="pk-label"><IonIcon :icon="flaskOutline" /> Quiero fabricar</label>
          <div class="pair">
            <IonInput v-model="qty" type="number" inputmode="numeric" min="1" class="num" />
            <IonSelect v-model="target" interface="action-sheet" placeholder="Objeto">
              <IonSelectOption v-for="c in CRAFTS" :key="c.id" :value="c.id">
                {{ c.es }}
              </IonSelectOption>
            </IonSelect>
          </div>

        </div>

        <div v-if="craft.warn" class="pk-warn">
          <span>⚠</span><span>{{ craft.warn }}</span>
        </div>

        <div class="res-grid">
          <section class="res-block">
            <h2 class="pk-h pk-section-title">
              <span class="pk-section-icon need-icon"><IonIcon :icon="sparklesOutline" /></span>
              Necesitas
            </h2>
            <div class="pk-card result-card needs-card">
              <div v-if="needs.powder" class="pk-row">
                <span class="k">Polvo de Baya</span>
                <span class="v big">{{ fmt(needs.powder) }}</span>
              </div>
              <div v-for="[id, amount] in needs.berries" :key="id" class="pk-row">
                <span class="k">{{ nameOf(id) }}</span>
                <span class="v big">{{ fmt(amount) }}</span>
              </div>
              <div v-for="[id, amount] in needs.materials" :key="id" class="pk-row">
                <span class="k">{{ nameOf(id) }}</span>
                <span class="v big">{{ fmt(amount) }}</span>
              </div>
            </div>
          </section>
          <section class="res-block">
            <h2 class="pk-h pk-section-title">
              <span class="pk-section-icon grow-icon"><IonIcon :icon="leafOutline" /></span>
              A plantar
            </h2>
            <div class="pk-card result-card grow-card">
              <div v-if="needs.powder" class="pk-row">
                <span class="k">Bayas cualesquiera<i>de 16 h · para el polvo</i></span>
                <span class="v big">{{ fmt(needs.powder) }}</span>
              </div>
              <div v-for="g in toGrow" :key="g.berry.id" class="pk-row">
                <span class="k">{{ g.berry.es }}<i>de {{ g.berry.hours }} h</i></span>
                <span class="v big">{{ fmt(g.amount) }}</span>
              </div>
            </div>
          </section>
          <section v-if="needs.materials.size" class="res-block">
            <h2 class="pk-h pk-section-title">
              <span class="pk-section-icon material-icon"><IonIcon :icon="bagHandleOutline" /></span>
              A conseguir
            </h2>
            <div class="pk-card result-card material-card">
              <div v-for="[id, amount] in needs.materials" :key="id" class="src">
                <strong>{{ fmt(amount) }} × {{ nameOf(id) }}</strong>
                <span>{{ MATERIAL_BY_ID.get(id)?.source ?? '—' }}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.form { padding-bottom: 15px; }
.form .pk-label { display: flex; align-items: center; gap: 6px; color: #aebfe0; }
.form .pk-label ion-icon { color: var(--pk-accent-2); font-size: 14px; }
.pair { display: flex; gap: 9px; align-items: stretch; }
ion-input, ion-select {
  --background: var(--pk-surface-2);
  --color: var(--pk-text);
  --padding-start: 12px;
  --padding-end: 12px;
  background: var(--pk-surface-2);
  border: 1px solid var(--pk-line);
  border-radius: 10px;
  font-weight: 650;
  min-height: 44px;
}
ion-input.num { flex: 0 0 108px; font-variant-numeric: tabular-nums; }
ion-select { flex: 1; }

.v.big { font-size: 18px; }
.result-card { position: relative; overflow: hidden; border-left-width: 3px; }
.needs-card { border-left-color: var(--pk-accent-2); }
.grow-card { border-left-color: var(--pk-ok); }
.material-card { border-left-color: var(--pk-gold); }
.need-icon { background: linear-gradient(145deg, #c29aff, #9169e8); }
.grow-icon { background: linear-gradient(145deg, #76e8aa, #35ba78); }
.material-icon { background: linear-gradient(145deg, #ffd77e, #f2a943); }
.k i {
  display: block; font-style: normal; margin-top: 2px;
  font-size: 11.5px; color: var(--pk-faint);
}

.src { padding: 8px 0; font-size: 13.5px; }
.src + .src { border-top: 1px solid var(--pk-line); }
.src strong { display: block; font-weight: 650; margin-bottom: 2px; }
.src span { color: var(--pk-dim); }

@media (max-width: 520px) {
}

/* Resultados en columnas cuando hay ancho: Necesitas | A plantar | A conseguir. */
.res-grid { display: grid; gap: 0 14px; }
.res-block { min-width: 0; display: flex; flex-direction: column; }
.res-block > .pk-card { flex: 1; }
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .res-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {
  .res-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
