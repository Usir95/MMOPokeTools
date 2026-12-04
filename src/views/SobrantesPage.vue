<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import {
  IonPage, IonContent,
  IonInput, IonIcon, IonModal, IonSearchbar,
} from '@ionic/vue';
import { layersOutline, serverOutline, analyticsOutline, chevronDownOutline, closeOutline, checkmarkOutline } from 'ionicons/icons';
import { BERRIES, BERRY_BY_ID } from '@/data/berries';
import { FLAVORS, FLAVOR_LABEL, type Flavor } from '@/types';
import { leftovers, seedKey, keyOf, type SeedStock } from '@/lib/leftovers';
import { seedOptions } from '@/lib/seeds';
import { fmt } from '@/lib/calc';
import SeedChips from '@/components/SeedChips.vue';
import ModuleHero from '@/components/ModuleHero.vue';
import BerryIcon from '@/components/BerryIcon.vue';

const KEY = 'pokeapp.stock';
const berryId = ref('leppa');
const plots = ref(156);
const stock = ref<SeedStock>(JSON.parse(localStorage.getItem(KEY) || '{}'));

watch(stock, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true });

const berry = computed(() => BERRY_BY_ID.get(berryId.value)!);
const pickerOpen = ref(false);
const berryQuery = ref('');
const filteredBerries = computed(() => {
  const query = berryQuery.value.trim().toLocaleLowerCase('es');
  if (!query) return BERRIES;
  return BERRIES.filter((item) =>
    `${item.es} ${item.en}`.toLocaleLowerCase('es').includes(query),
  );
});

function selectBerry(id: string) {
  berryId.value = id;
  pickerOpen.value = false;
}

function handleBack(event: Event) {
  if (!pickerOpen.value) return;
  event.preventDefault();
  pickerOpen.value = false;
}

onMounted(() => document.addEventListener('poketools:back', handleBack));
onUnmounted(() => document.removeEventListener('poketools:back', handleBack));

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
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Planificador de semillas" title="Sobrantes"
          description="Calcula cuántas parcelas puedes plantar con las semillas que ya tienes."
          :icon="layersOutline" tone="orange"
        />

        <div class="two">
          <div class="col">
            <div class="pk-card">
              <label class="pk-label">Qué quieres plantar</label>
              <div class="pair">
                <IonInput v-model="plots" type="number" inputmode="numeric" min="1" class="num" />
                <button class="berry-trigger" type="button" @click="pickerOpen = true">
                  <BerryIcon :id="berry.id" :name="berry.es" size="sm" />
                  <span><strong>{{ berry.es }}</strong><small>{{ berry.en }} · {{ berry.hours }} h</small></span>
                  <IonIcon :icon="chevronDownOutline" />
                </button>
              </div>
              <p class="pk-muted hint">parcelas de {{ berry.es }}</p>
            </div>

            <h2 class="pk-h pk-section-title">
              <span class="pk-section-icon stock-icon"><IonIcon :icon="serverOutline" /></span>
              Semillas que tienes
            </h2>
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
          </div>
          <div class="col">
            <h2 class="pk-h pk-section-title">
              <span class="pk-section-icon result-icon"><IonIcon :icon="analyticsOutline" /></span>
              Resultado
            </h2>

            <div class="pk-card verdict" :class="{ short: result.missing > 0 }">
              <BerryIcon :id="berry.id" :name="berry.es" size="md" />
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
        </div>
      </div>

      <IonModal :is-open="pickerOpen" @did-dismiss="pickerOpen = false">
        <section class="berry-picker">
          <header><div><small>Planificador de semillas</small><h2>Elige una baya</h2></div><button type="button" aria-label="Cerrar selector" @click="pickerOpen = false"><IonIcon :icon="closeOutline" /></button></header>
          <IonSearchbar v-model="berryQuery" placeholder="Buscar por nombre…" />
          <div class="berry-grid">
            <button v-for="item in filteredBerries" :key="item.id" type="button" :class="{ selected: item.id === berryId }" @click="selectBerry(item.id)">
              <BerryIcon :id="item.id" :name="item.es" size="sm" />
              <span><strong>{{ item.es }}</strong><small>{{ item.en }} · {{ item.hours }} h</small></span>
              <IonIcon v-if="item.id === berryId" class="check" :icon="checkmarkOutline" />
            </button>
            <p v-if="!filteredBerries.length" class="no-results">No encontramos una baya con ese nombre.</p>
          </div>
        </section>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.stock-icon { background: linear-gradient(145deg, #ffd47e, #ed9b46); }
.result-icon { background: linear-gradient(145deg, #80e8b0, #38bd7c); }

.pair { display: flex; gap: 9px; }
ion-input {
  --background: var(--pk-surface-2);
  --color: var(--pk-text);
  --placeholder-color: var(--pk-faint);
  --highlight-color-focused: var(--pk-accent);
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
.berry-trigger { display:flex;align-items:center;gap:9px;min-width:0;flex:1;padding:7px 9px;color:var(--pk-text);text-align:left;font:inherit;cursor:pointer;border:1px solid var(--pk-line);border-radius:12px;background:var(--pk-surface-2) }.berry-trigger>span:not(.berry-icon){display:flex;min-width:0;flex:1;flex-direction:column}.berry-trigger strong{font-size:13px}.berry-trigger small{margin-top:2px;overflow:hidden;color:var(--pk-dim);font-size:9px;white-space:nowrap;text-overflow:ellipsis}.berry-trigger>ion-icon{flex:none;color:var(--pk-dim)}
.hint { margin: 9px 0 0; }

.seed-row { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.seed-row + .seed-row { border-top: 1px solid var(--pk-line); }
.seed-row .dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.seed-row .dot.muy { box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 0%, transparent); outline: 2px solid var(--pk-line); }
.seed-row .nm { font-size: 14px; }
.seed-row ion-input { margin-left: auto; flex: 0 0 96px; text-align: right; --padding-end: 12px; }

.verdict { display:flex;align-items:center;flex-direction:column;text-align: center; padding: 22px 16px; }
.verdict .berry-icon { margin-bottom:10px }
.verdict .big { display: block; font-size: 42px; font-weight: 780; line-height: 1; font-variant-numeric: tabular-nums; color: var(--pk-ok); }
.verdict.short .big { color: var(--pk-warn); }
.verdict .cap { display: block; margin-top: 7px; font-size: 13px; color: var(--pk-dim); }
.verdict .miss, .verdict .ok { margin: 14px 0 0; font-size: 13px; line-height: 1.5; color: var(--pk-dim); }
.verdict .miss strong { color: var(--pk-warn); }

.note { margin: 12px 0 0; }

.berry-picker{height:100%;padding:22px max(16px,env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));overflow-y:auto;color:var(--pk-text);background:var(--pk-bg)}.berry-picker header{display:flex;align-items:center;justify-content:space-between;gap:12px}.berry-picker header small{color:var(--pk-warn);font-size:9px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}.berry-picker h2{margin:2px 0;font-size:23px}.berry-picker header button{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--pk-line);border-radius:12px;color:var(--pk-text);background:var(--pk-surface-2)}.berry-picker ion-searchbar{--background:var(--pk-surface-2);--color:var(--pk-text);--placeholder-color:var(--pk-dim);--icon-color:var(--pk-dim);--clear-button-color:var(--pk-text);--box-shadow:none;--border-radius:13px;padding:14px 0 10px}.berry-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.berry-grid>button{display:flex;align-items:center;gap:9px;min-width:0;padding:9px;color:var(--pk-text);text-align:left;font:inherit;border:1px solid var(--pk-line);border-radius:14px;background:var(--pk-surface)}.berry-grid>button.selected{border-color:var(--pk-warn);background:color-mix(in srgb,var(--pk-warn) 10%,var(--pk-surface))}.berry-grid>button>span{display:flex;min-width:0;flex:1;flex-direction:column}.berry-grid strong{font-size:12px}.berry-grid small{margin-top:2px;overflow:hidden;color:var(--pk-dim);font-size:8.5px;white-space:nowrap;text-overflow:ellipsis}.berry-grid .check{padding:3px;flex:none;border-radius:50%;color:#151006;background:var(--pk-warn);font-size:14px}.no-results{grid-column:1/-1;margin:45px 10px;color:var(--pk-dim);font-size:13px;text-align:center}

@media (max-width: 520px) {
  .pair { align-items:stretch }.pair ion-input.num{flex-basis:82px}.berry-grid{grid-template-columns:1fr}
}

/* Pantallas anchas: tus semillas a la izquierda y el resultado a la derecha. */
.two { display: grid; gap: 0 16px; align-items: start; }
.two > .col { min-width: 0; }
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
