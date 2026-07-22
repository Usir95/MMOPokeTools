<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonSelect, IonSelectOption, IonInput,
} from '@ionic/vue';
import { BERRIES, BERRY_BY_ID } from '@/data/berries';
import { FLAVORS, FLAVOR_LABEL, type Flavor } from '@/types';
import { leftovers, seedKey, keyOf, type SeedStock } from '@/lib/leftovers';
import { seedOptions } from '@/lib/seeds';
import { fmt } from '@/lib/calc';
import SeedChips from '@/components/SeedChips.vue';

const KEY = 'pokeapp.stock';
const berryId = ref('leppa');
const plots = ref(156);
const stock = ref<SeedStock>(JSON.parse(localStorage.getItem(KEY) || '{}'));

watch(stock, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true });

const berry = computed(() => BERRY_BY_ID.get(berryId.value)!);

/** Solo las semillas que alguna combinación válida de esa baya llega a usar. */
const slots = computed(() => {
  const keys = new Set<string>();
  for (const opt of seedOptions(berry.value.flavors)) {
    for (const s of opt) keys.add(keyOf(s));
  }
  const out: { key: string; flavor: Flavor; muy: boolean }[] = [];
  for (const f of FLAVORS) {
    for (const muy of [false, true]) {
      const key = seedKey(f, muy);
      if (keys.has(key)) out.push({ key, flavor: f, muy });
    }
  }
  return out;
});

const target = computed(() => Math.max(1, Math.floor(Number(plots.value) || 1)));
const result = computed(() => leftovers(berry.value, target.value, stock.value));

const num = (k: string) => Number(stock.value[k] ?? 0);
const set = (k: string, v: unknown) => {
  stock.value = { ...stock.value, [k]: Math.max(0, Math.floor(Number(v) || 0)) };
};

const label = (k: string) => {
  const [flavor, muy] = k.split('_');
  return `${muy ? 'Muy ' : ''}${FLAVOR_LABEL[flavor as Flavor]}`;
};
</script>

<template>
  <IonPage>
    <IonHeader class="ion-no-border">
      <IonToolbar><IonTitle>Sobrantes</IonTitle></IonToolbar>
    </IonHeader>

    <IonContent>
      <div class="pk-pad">
        <div class="pk-card">
          <label class="pk-label">Qué quieres plantar</label>
          <div class="pair">
            <IonInput v-model="plots" type="number" inputmode="numeric" min="1" class="num" />
            <IonSelect v-model="berryId" interface="action-sheet">
              <IonSelectOption v-for="b in BERRIES" :key="b.id" :value="b.id">{{ b.es }}</IonSelectOption>
            </IonSelect>
          </div>
          <p class="pk-muted hint">parcelas de {{ berry.es }}</p>
        </div>

        <h2 class="pk-h">Semillas que tienes</h2>
        <div class="pk-card">
          <div v-for="s in slots" :key="s.key" class="seed-row">
            <span class="dot" :class="{ muy: s.muy }" :style="{ background: `var(--pk-${s.flavor})` }" />
            <span class="nm">{{ s.muy ? 'Muy ' : '' }}{{ FLAVOR_LABEL[s.flavor] }}</span>
            <IonInput
              type="number" inputmode="numeric" min="0"
              :value="num(s.key)"
              @ion-input="set(s.key, $event.detail.value)"
            />
          </div>
        </div>

        <h2 class="pk-h">Resultado</h2>

        <div class="pk-card verdict" :class="{ short: result.missing > 0 }">
          <span class="big">{{ fmt(result.plots) }}</span>
          <span class="cap">parcelas de {{ berry.es }}</span>
          <p v-if="result.missing" class="miss">
            Te faltan {{ fmt(result.missing) }} para llegar a {{ fmt(target) }}.
            La semilla que te corta es <strong>{{ label(result.limiting!) }}</strong>.
          </p>
          <p v-else class="ok">Te alcanza para las {{ fmt(target) }} que pediste.</p>
        </div>

        <div class="pk-card">
          <p class="pk-label">Combinación por parcela</p>
          <SeedChips :seeds="result.option" />
        </div>

        <div class="pk-card">
          <p class="pk-label">Cosecha estimada</p>
          <div class="pk-row">
            <span class="k">Mínima</span><span class="v">{{ fmt(result.harvestMin) }}</span>
          </div>
          <div class="pk-row">
            <span class="k">Máxima</span><span class="v">{{ fmt(result.harvestMax) }}</span>
          </div>
        </div>

        <div class="pk-card">
          <p class="pk-label">Semillas que sobran</p>
          <div v-for="s in slots" :key="s.key" class="pk-row">
            <span class="k">{{ s.muy ? 'Muy ' : '' }}{{ FLAVOR_LABEL[s.flavor] }}</span>
            <span class="v">{{ fmt(result.leftover[s.key] ?? 0) }}</span>
          </div>
          <p class="pk-muted note">Lo que sobra se guarda para el siguiente ciclo o se vende en el GTL.</p>
        </div>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.pair { display: flex; gap: 9px; }
ion-input, ion-select {
  --background: var(--pk-surface-2);
  --color: var(--pk-text);
  --padding-start: 12px;
  --padding-end: 12px;
  background: var(--pk-surface-2);
  border: 1px solid var(--pk-line);
  border-radius: 10px;
  min-height: 42px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
ion-input.num { flex: 0 0 104px; }
ion-select { flex: 1; }
.hint { margin: 9px 0 0; }

.seed-row { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.seed-row + .seed-row { border-top: 1px solid var(--pk-line); }
.seed-row .dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.seed-row .dot.muy { box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 0%, transparent); outline: 2px solid var(--pk-line); }
.seed-row .nm { font-size: 14px; }
.seed-row ion-input { margin-left: auto; flex: 0 0 96px; text-align: right; --padding-end: 12px; }

.verdict { text-align: center; padding: 22px 16px; }
.verdict .big { display: block; font-size: 42px; font-weight: 780; line-height: 1; font-variant-numeric: tabular-nums; color: var(--pk-ok); }
.verdict.short .big { color: var(--pk-warn); }
.verdict .cap { display: block; margin-top: 7px; font-size: 13px; color: var(--pk-dim); }
.verdict .miss, .verdict .ok { margin: 14px 0 0; font-size: 13px; line-height: 1.5; color: var(--pk-dim); }
.verdict .miss strong { color: var(--pk-warn); }

.note { margin: 12px 0 0; }
</style>
