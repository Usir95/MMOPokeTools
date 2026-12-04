<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, IonSegment, IonSegmentButton, IonLabel } from '@ionic/vue';
import { gridOutline, shieldHalfOutline, flashOutline, checkmarkCircleOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import { TYPES, TYPE_COLOR, TYPE_LABEL, defensiveMultiplier, effectiveness, type PokemonType } from '@/data/typeChart';

const mode = ref<'defense' | 'coverage' | 'chart'>('defense');
const defenseOne = ref<PokemonType>('grass');
const defenseTwo = ref<PokemonType | null>('poison');
const moveTypes = ref<PokemonType[]>(['fire', 'water', 'grass']);

const defenses = computed(() => [defenseOne.value, defenseTwo.value]
  .filter((value, index, values): value is PokemonType => !!value && values.indexOf(value) === index));
const defensiveGroups = computed(() => {
  const groups = new Map<number, PokemonType[]>();
  for (const attack of TYPES) {
    const multiplier = defensiveMultiplier(attack, defenses.value);
    groups.set(multiplier, [...(groups.get(multiplier) ?? []), attack]);
  }
  return groups;
});

const coverage = computed(() => TYPES.map((defense) => ({
  defense,
  multiplier: Math.max(...moveTypes.value.map((attack) => effectiveness(attack, defense)), 1),
})));
const covered = computed(() => coverage.value.filter((r) => r.multiplier > 1));
const uncovered = computed(() => coverage.value.filter((r) => r.multiplier <= 1));

function choosePrimary(type: PokemonType) {
  defenseOne.value = type;
  if (defenseTwo.value === type) defenseTwo.value = null;
}
function chooseSecondary(type: PokemonType) {
  defenseTwo.value = defenseTwo.value === type ? null : type === defenseOne.value ? null : type;
}
function toggleMove(type: PokemonType) {
  moveTypes.value = moveTypes.value.includes(type)
    ? moveTypes.value.filter((t) => t !== type)
    : [...moveTypes.value, type];
}
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad types-page">
        <ModuleHero eyebrow="Combate y estrategia" title="Tipos y cobertura" description="Analiza debilidades, resistencias y cobertura ofensiva con las mecánicas de PokeMMO." :icon="gridOutline" tone="blue" />

        <IonSegment v-model="mode" class="mode-tabs">
          <IonSegmentButton value="defense"><IonIcon :icon="shieldHalfOutline" /><IonLabel>Defensa</IonLabel></IonSegmentButton>
          <IonSegmentButton value="coverage"><IonIcon :icon="flashOutline" /><IonLabel>Cobertura</IonLabel></IonSegmentButton>
          <IonSegmentButton value="chart"><IonIcon :icon="gridOutline" /><IonLabel>Tabla</IonLabel></IonSegmentButton>
        </IonSegment>

        <section v-if="mode === 'defense'" class="tool-panel defense">
          <div class="section-copy"><small>Calculadora defensiva</small><h2>Elige uno o dos tipos</h2><p>Toca arriba para el tipo principal y abajo para añadir o quitar el segundo.</p></div>
          <div class="selected-types">
            <span :style="{ '--type': TYPE_COLOR[defenseOne] }">{{ TYPE_LABEL[defenseOne] }}</span>
            <b>+</b>
            <span v-if="defenseTwo" :style="{ '--type': TYPE_COLOR[defenseTwo] }">{{ TYPE_LABEL[defenseTwo] }}</span>
            <span v-else class="empty-type">Sin segundo tipo</span>
          </div>
          <p class="picker-label">Tipo principal</p>
          <div class="type-picker"><button v-for="type in TYPES" :key="type" :class="{ selected: defenseOne === type }" :style="{ '--type': TYPE_COLOR[type] }" @click="choosePrimary(type)">{{ TYPE_LABEL[type] }}</button></div>
          <p class="picker-label">Segundo tipo <em>opcional</em></p>
          <div class="type-picker"><button v-for="type in TYPES" :key="type" :disabled="defenseOne === type" :class="{ selected: defenseTwo === type }" :style="{ '--type': TYPE_COLOR[type] }" @click="chooseSecondary(type)">{{ TYPE_LABEL[type] }}</button></div>

          <div class="results-grid">
            <div v-for="multiplier in [4, 2, 1, 0.5, 0.25, 0]" :key="multiplier" v-show="defensiveGroups.get(multiplier)?.length" class="result-group" :class="`m-${String(multiplier).replace('.', '-')}`">
              <header><strong>{{ multiplier === 0 ? 'Inmune' : `×${multiplier}` }}</strong><span>{{ multiplier > 1 ? 'Recibe más daño' : multiplier < 1 ? 'Recibe menos daño' : 'Daño normal' }}</span></header>
              <div><span v-for="type in defensiveGroups.get(multiplier)" :key="type" :style="{ '--type': TYPE_COLOR[type] }">{{ TYPE_LABEL[type] }}</span></div>
            </div>
          </div>
        </section>

        <section v-else-if="mode === 'coverage'" class="tool-panel coverage">
          <div class="section-copy"><small>Cobertura ofensiva</small><h2>Selecciona tipos de movimiento</h2><p>Descubre contra cuántos tipos puedes golpear de forma supereficaz.</p></div>
          <div class="type-picker moves"><button v-for="type in TYPES" :key="type" :class="{ selected: moveTypes.includes(type) }" :style="{ '--type': TYPE_COLOR[type] }" @click="toggleMove(type)">{{ TYPE_LABEL[type] }}</button></div>
          <div class="coverage-score"><div><strong>{{ covered.length }}</strong><span>tipos cubiertos</span></div><i><b :style="{ width: `${covered.length / TYPES.length * 100}%` }" /></i><span>{{ Math.round(covered.length / TYPES.length * 100) }}%</span></div>
          <div class="coverage-columns">
            <div><h3><IonIcon :icon="checkmarkCircleOutline" /> Supereficaz</h3><span v-for="row in covered" :key="row.defense" :style="{ '--type': TYPE_COLOR[row.defense] }">{{ TYPE_LABEL[row.defense] }}</span></div>
            <div><h3>Sin cobertura</h3><span v-for="row in uncovered" :key="row.defense" :style="{ '--type': TYPE_COLOR[row.defense] }">{{ TYPE_LABEL[row.defense] }}</span></div>
          </div>
        </section>

        <section v-else class="tool-panel chart-panel">
          <div class="section-copy"><small>Referencia rápida</small><h2>Tabla completa de tipos</h2><p>Las filas atacan y las columnas defienden. Desliza horizontalmente para consultar toda la tabla.</p></div>
          <div class="chart-scroll"><table><thead><tr><th>ATQ \ DEF</th><th v-for="defense in TYPES" :key="defense" :style="{ '--type': TYPE_COLOR[defense] }">{{ TYPE_LABEL[defense].slice(0, 3) }}</th></tr></thead><tbody><tr v-for="attack in TYPES" :key="attack"><th :style="{ '--type': TYPE_COLOR[attack] }">{{ TYPE_LABEL[attack] }}</th><td v-for="defense in TYPES" :key="defense" :class="`value-${String(effectiveness(attack, defense)).replace('.', '-')}`">{{ effectiveness(attack, defense) === 1 ? '·' : effectiveness(attack, defense) }}</td></tr></tbody></table></div>
          <div class="legend"><span><b class="v2">2</b> Supereficaz</span><span><b class="v05">½</b> Poco eficaz</span><span><b class="v0">0</b> Sin efecto</span></div>
        </section>
        <p class="generation-note">Tabla basada en las mecánicas de la quinta generación. El tipo Hada no forma parte de PokeMMO.</p>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.mode-tabs { margin-bottom: 14px; padding: 5px; border: 1px solid var(--pk-line); border-radius: 16px; background: var(--pk-surface); }.mode-tabs ion-segment-button { --color: var(--pk-faint); --color-checked: #fff; --indicator-color: rgba(109,166,255,.22); min-height: 48px; font-size: 11px; }.mode-tabs ion-icon { margin-bottom: 2px; font-size: 17px; }
.tool-panel { padding: 20px; border: 1px solid var(--pk-line); border-radius: 21px; background: var(--pk-surface); box-shadow: 0 14px 34px rgba(0,0,0,.16); }.section-copy small { color: var(--pk-accent); font-size: 9px; font-weight: 800; letter-spacing: .11em; text-transform: uppercase; }.section-copy h2 { margin: 3px 0 3px; font-size: 22px; }.section-copy p { margin: 0 0 17px; color: var(--pk-dim); font-size: 12px; }
.selected-types { display: flex; align-items: center; justify-content: center; gap: 9px; margin: 8px 0 20px; }.selected-types span,.type-picker button,.result-group div span,.coverage-columns > div > span { color: white; background: var(--type); }.selected-types span { padding: 8px 17px; border-radius: 999px; font-size: 12px; font-weight: 800; text-transform: uppercase; box-shadow: 0 7px 16px color-mix(in srgb,var(--type) 25%,transparent); }.selected-types b { color: var(--pk-faint); }.selected-types .empty-type { color: var(--pk-faint); background: var(--pk-surface-2); box-shadow: none; }
.picker-label { margin: 13px 0 7px; color: var(--pk-faint); font-size: 9px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; }.picker-label em { font-style: normal; font-weight: 500; }.type-picker { display: flex; flex-wrap: wrap; gap: 6px; }.type-picker button { padding: 6px 10px; opacity: .42; border: 1px solid transparent; border-radius: 9px; font: inherit; font-size: 10px; font-weight: 800; cursor: pointer; filter: saturate(.7); transition: opacity .15s,transform .15s,filter .15s; }.type-picker button:hover { opacity: .75; }.type-picker button.selected { opacity: 1; border-color: rgba(255,255,255,.35); filter: none; transform: translateY(-1px); box-shadow: 0 6px 13px color-mix(in srgb,var(--type) 25%,transparent); }.type-picker button:disabled { opacity: .12; cursor: not-allowed; }
.results-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; margin-top: 22px; }.result-group { overflow: hidden; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-bg); }.result-group header { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: var(--pk-surface-2); }.result-group header strong { font-size: 14px; }.result-group header span { color: var(--pk-faint); font-size: 8px; }.result-group.m-4 header strong,.result-group.m-2 header strong { color:#ff7c84 }.result-group.m-0-5 header strong,.result-group.m-0-25 header strong,.result-group.m-0 header strong { color:#65d99b }.result-group div { display:flex; flex-wrap:wrap; gap:5px; padding:9px; }.result-group div span,.coverage-columns > div > span { padding:4px 7px; border-radius:7px; font-size:8px; font-weight:800; text-transform:uppercase; }
.coverage-score { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:13px; margin:22px 0; padding:15px; border:1px solid var(--pk-line); border-radius:15px; background:var(--pk-bg); }.coverage-score div { display:flex; flex-direction:column; }.coverage-score strong { font-size:25px; line-height:1; color:var(--pk-accent); }.coverage-score div span { color:var(--pk-faint); font-size:8px; }.coverage-score > i { height:8px; overflow:hidden; border-radius:99px; background:var(--pk-surface-2); }.coverage-score > i b { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#6da6ff,#ad83ff); }.coverage-score > span { font-size:11px; font-weight:800; }.coverage-columns { display:grid; grid-template-columns:1fr 1fr; gap:10px; }.coverage-columns > div { display:flex; align-content:flex-start; flex-wrap:wrap; gap:5px; padding:12px; border:1px solid var(--pk-line); border-radius:14px; background:var(--pk-bg); }.coverage-columns h3 { display:flex; align-items:center; gap:5px; width:100%; margin:0 0 6px; font-size:12px; }.coverage-columns h3 ion-icon { color:var(--pk-ok); }
.chart-scroll { overflow:auto; border:1px solid var(--pk-line); border-radius:14px; }.chart-scroll table { width:max-content; border-collapse:collapse; background:var(--pk-bg); font-size:9px; }.chart-scroll th,.chart-scroll td { width:38px; height:34px; border:1px solid var(--pk-line); text-align:center; }.chart-scroll thead th { position:sticky; top:0; z-index:2; color:white; background:var(--type,var(--pk-surface-2)); }.chart-scroll tbody th { position:sticky; left:0; z-index:1; width:72px; padding:0 7px; color:white; background:var(--type); text-align:left; }.chart-scroll td { color:var(--pk-faint); }.chart-scroll .value-2 { color:#fff; background:rgba(61,190,118,.32); font-weight:900; }.chart-scroll .value-0-5 { color:#ffd6d8; background:rgba(229,72,77,.2); font-weight:800; }.chart-scroll .value-0 { color:#788397; background:#111928; }.legend { display:flex; flex-wrap:wrap; gap:12px; margin-top:11px; color:var(--pk-faint); font-size:9px; }.legend span { display:flex; align-items:center; gap:5px; }.legend b { display:grid; place-items:center; width:20px; height:20px; border-radius:6px; color:#fff; }.legend .v2 { background:rgba(61,190,118,.7); }.legend .v05 { background:rgba(229,72,77,.55); }.legend .v0 { background:#202c40; }.generation-note { margin:14px 4px 0; color:var(--pk-faint); font-size:9.5px; text-align:center; }
@media(max-width:520px){.tool-panel{padding:15px}.results-grid,.coverage-columns{grid-template-columns:1fr}.section-copy h2{font-size:19px}.type-picker button{padding:6px 8px;font-size:9px}}

/* Tableta horizontal y PC: los selectores a la izquierda y el resultado a la derecha. */
@media (min-width: 1024px), (orientation: landscape) and (max-height: 500px) {
  .tool-panel.defense, .tool-panel.coverage { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); column-gap: 22px; align-items: start; }
  .tool-panel.defense > *, .tool-panel.coverage > * { grid-column: 1; min-width: 0; }
  .tool-panel.defense > .results-grid { grid-column: 2; grid-row: 1 / span 6; margin-top: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tool-panel.coverage > .coverage-columns { grid-column: 2; grid-row: 1 / span 4; }
}
</style>
