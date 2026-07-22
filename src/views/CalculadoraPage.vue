<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonSelect, IonSelectOption, IonInput,
} from '@ionic/vue';
import { CRAFTS, MATERIAL_BY_ID } from '@/data/crafts';
import { BERRY_BY_ID } from '@/data/berries';
import { expand, nameOf, fmt } from '@/lib/calc';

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
    <IonHeader class="ion-no-border">
      <IonToolbar><IonTitle>Calculadora</IonTitle></IonToolbar>
    </IonHeader>

    <IonContent>
      <div class="pk-pad">
        <div class="pk-card form">
          <label class="pk-label">Quiero fabricar</label>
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

        <h2 class="pk-h">Necesitas</h2>
        <div class="pk-card">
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

        <h2 class="pk-h">A plantar</h2>
        <div class="pk-card">
          <div v-if="needs.powder" class="pk-row">
            <span class="k">Bayas cualesquiera<i>de 16 h · para el polvo</i></span>
            <span class="v big">{{ fmt(needs.powder) }}</span>
          </div>
          <div v-for="g in toGrow" :key="g.berry.id" class="pk-row">
            <span class="k">{{ g.berry.es }}<i>de {{ g.berry.hours }} h</i></span>
            <span class="v big">{{ fmt(g.amount) }}</span>
          </div>
        </div>

        <template v-if="needs.materials.size">
          <h2 class="pk-h">A conseguir</h2>
          <div class="pk-card">
            <div v-for="[id, amount] in needs.materials" :key="id" class="src">
              <strong>{{ fmt(amount) }} × {{ nameOf(id) }}</strong>
              <span>{{ MATERIAL_BY_ID.get(id)?.source ?? '—' }}</span>
            </div>
          </div>
        </template>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.form { padding-bottom: 15px; }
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
.k i {
  display: block; font-style: normal; margin-top: 2px;
  font-size: 11.5px; color: var(--pk-faint);
}

.src { padding: 8px 0; font-size: 13.5px; }
.src + .src { border-top: 1px solid var(--pk-line); }
.src strong { display: block; font-weight: 650; margin-bottom: 2px; }
.src span { color: var(--pk-dim); }
</style>
