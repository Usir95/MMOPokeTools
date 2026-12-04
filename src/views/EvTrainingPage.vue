<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, IonInput, IonToggle } from '@ionic/vue';
import { barbellOutline, locationOutline, waterOutline, leafOutline, calculatorOutline, informationCircleOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import { EV_SPOTS, EV_LABEL, REGION_LABEL, type EvStat, type Region } from '@/data/evSpots';

const regions: Region[] = ['kanto','johto','hoenn','sinnoh','unova'];
const stats: EvStat[] = ['hp','attack','defense','spAttack','spDefense','speed'];
const region = ref<Region>('kanto');
const stat = ref<EvStat>('hp');
const current = ref(0);
const target = ref(252);
const machoBrace = ref(true);

const spot = computed(() => EV_SPOTS.find((s) => s.region === region.value && s.stat === stat.value)!);
const remaining = computed(() => Math.max(0, Math.min(252, Number(target.value) || 0) - Math.max(0, Number(current.value) || 0)));
const perHorde = computed(() => spot.value.evs * (machoBrace.value ? 2 : 1));
const hordes = computed(() => Math.ceil(remaining.value / perHorde.value));
const sprite = (id: number) => `/sprites/pokemon/${id}.png`;
const methodIcon = computed(() => spot.value.method === 'Surf' ? waterOutline : leafOutline);
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad ev-page">
        <ModuleHero eyebrow="Entrenamiento competitivo" title="Entrenamiento EV" description="Encuentra hordas eficientes en cada región y calcula cuántos encuentros necesitas." :icon="barbellOutline" tone="green" />

        <section class="filter-card">
          <label>Región</label>
          <div class="region-tabs"><button v-for="r in regions" :key="r" :class="{ active: region === r }" @click="region = r">{{ REGION_LABEL[r] }}</button></div>
          <label>Estadística</label>
          <div class="stat-tabs"><button v-for="s in stats" :key="s" :class="{ active: stat === s }" @click="stat = s">{{ EV_LABEL[s] }}</button></div>
        </section>

        <section class="spot-card">
          <div class="spot-top">
            <div><p>Mejor horda en {{ REGION_LABEL[region] }}</p><h2>{{ spot.location }}</h2><span><IonIcon :icon="locationOutline" /> {{ spot.method }} · Horda de {{ spot.hordeSize }}</span></div>
            <span class="ev-badge">+{{ spot.evs }} EV</span>
          </div>
          <div class="pokemon-list">
            <div v-for="pokemon in spot.pokemon" :key="pokemon.id">
              <img :src="sprite(pokemon.id)" :alt="pokemon.name" />
              <span><strong>{{ pokemon.name }}</strong><small>×5 en la horda</small></span>
            </div>
          </div>
          <div class="method"><span><IonIcon :icon="methodIcon" /></span><div><strong>Cómo encontrarla</strong><small>Usa Dulce Aroma mientras estás en {{ spot.method === 'Surf' ? 'el agua' : spot.method === 'Cueva' ? 'la cueva' : 'la hierba' }}.</small></div></div>
        </section>

        <section class="calculator-card">
          <div class="calc-title"><span><IonIcon :icon="calculatorOutline" /></span><div><small>Planifica la sesión</small><h2>Calculadora de hordas</h2></div></div>
          <div class="inputs">
            <label><span>EV actuales</span><IonInput v-model="current" type="number" min="0" max="252" /></label>
            <label><span>Objetivo</span><IonInput v-model="target" type="number" min="0" max="252" /></label>
          </div>
          <label class="brace"><div><strong>Brazal Firme</strong><small>Duplica los EV recibidos en PokeMMO</small></div><IonToggle v-model="machoBrace" /></label>
          <div class="result">
            <div><small>Te faltan</small><strong>{{ remaining }} EV</strong></div>
            <span>÷</span>
            <div><small>Por horda</small><strong>{{ perHorde }} EV</strong></div>
            <span>=</span>
            <div class="hordes"><small>Necesitas</small><strong>{{ hordes }} {{ hordes === 1 ? 'horda' : 'hordas' }}</strong></div>
          </div>
        </section>

        <section class="tips-card">
          <h3><IonIcon :icon="informationCircleOutline" /> Antes de empezar</h3>
          <ul><li>Lleva un Pokémon con Dulce Aroma y otro con un movimiento que golpee a todos.</li><li>Usa Repartir Experiencia si el Pokémon entrenado no puede derrotar la horda.</li><li>Un Pokémon no puede superar 252 EV útiles por estadística ni 510 EV totales.</li><li>Comprueba los EV después de la última horda para evitar excederte.</li></ul>
        </section>
        <p class="source-note">Ubicaciones recomendadas por la comunidad de PokeMMO. Los encuentros pueden cambiar después de una actualización.</p>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.filter-card,.spot-card,.calculator-card,.tips-card { margin-bottom:13px; padding:18px; border:1px solid var(--pk-line); border-radius:20px; background:var(--pk-surface); box-shadow:0 13px 32px rgba(0,0,0,.16); }.filter-card label { display:block; margin:0 0 7px; color:var(--pk-faint); font-size:9px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }.filter-card label:not(:first-child){margin-top:15px}.region-tabs,.stat-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.region-tabs::-webkit-scrollbar,.stat-tabs::-webkit-scrollbar{display:none}.region-tabs button,.stat-tabs button{flex:1;min-width:max-content;padding:8px 11px;border:1px solid var(--pk-line);border-radius:10px;color:var(--pk-dim);background:var(--pk-surface-2);font:inherit;font-size:10px;font-weight:750;cursor:pointer}.region-tabs button.active,.stat-tabs button.active{color:#08130e;border-color:transparent;background:linear-gradient(145deg,#78e7ab,#36bd7a);box-shadow:0 7px 16px rgba(53,192,127,.2)}
.spot-card{overflow:hidden;background:radial-gradient(circle at 100% 0,rgba(67,214,138,.13),transparent 34%),var(--pk-surface)}.spot-top{display:flex;justify-content:space-between;gap:15px}.spot-top p{margin:0;color:var(--pk-ok);font-size:9px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.spot-top h2{margin:3px 0 5px;font-size:23px}.spot-top div>span{display:flex;align-items:center;gap:5px;color:var(--pk-dim);font-size:11px}.ev-badge{align-self:flex-start;padding:6px 10px;border-radius:999px;color:#8cebb7;background:rgba(53,192,127,.14);font-size:11px;font-weight:800}.pokemon-list{display:flex;gap:9px;margin:17px 0}.pokemon-list>div{display:flex;align-items:center;flex:1;padding:8px;border:1px solid var(--pk-line);border-radius:14px;background:var(--pk-bg)}.pokemon-list img{width:64px;height:64px;object-fit:contain;image-rendering:pixelated}.pokemon-list span{display:flex;flex-direction:column}.pokemon-list strong{font-size:14px}.pokemon-list small{color:var(--pk-faint);font-size:9px}.method{display:flex;align-items:center;gap:10px;padding:11px;border-radius:13px;background:rgba(109,166,255,.08)}.method>span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;color:#07131f;background:linear-gradient(145deg,#87d9ef,#49b8da)}.method strong,.method small{display:block}.method strong{font-size:11px}.method small{margin-top:2px;color:var(--pk-faint);font-size:9.5px}
.calc-title{display:flex;align-items:center;gap:10px;margin-bottom:14px}.calc-title>span{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;color:#08130e;background:linear-gradient(145deg,#82edb3,#43d68a)}.calc-title small{color:var(--pk-ok);font-size:8px;font-weight:800;text-transform:uppercase}.calc-title h2{margin:1px 0 0;font-size:19px}.inputs{display:grid;grid-template-columns:1fr 1fr;gap:9px}.inputs label>span{display:block;margin:0 0 5px;color:var(--pk-faint);font-size:9px;font-weight:800;text-transform:uppercase}.inputs ion-input{--background:var(--pk-surface-2);--color:var(--pk-text);--padding-start:12px;border:1px solid var(--pk-line);border-radius:11px;font-weight:750}.brace{display:flex;align-items:center;justify-content:space-between;margin:13px 0;padding:11px 12px;border:1px solid var(--pk-line);border-radius:12px;background:var(--pk-bg)}.brace strong,.brace small{display:block}.brace strong{font-size:12px}.brace small{margin-top:2px;color:var(--pk-faint);font-size:9px}.result{display:grid;grid-template-columns:1fr auto 1fr auto 1.2fr;align-items:center;gap:9px;padding:13px;border-radius:14px;background:linear-gradient(135deg,rgba(67,214,138,.12),rgba(109,166,255,.08))}.result div{display:flex;flex-direction:column}.result small{color:var(--pk-faint);font-size:8px;text-transform:uppercase}.result strong{font-size:14px}.result>span{color:var(--pk-faint)}.result .hordes strong{color:#78e7ab;font-size:17px}
.tips-card h3{display:flex;align-items:center;gap:6px;margin:0 0 9px;font-size:14px}.tips-card h3 ion-icon{color:var(--pk-accent)}.tips-card ul{margin:0;padding-left:18px;color:var(--pk-dim);font-size:11px;line-height:1.65}.source-note{margin:12px 5px 0;color:var(--pk-faint);font-size:9px;text-align:center}@media(max-width:480px){.filter-card,.spot-card,.calculator-card,.tips-card{padding:15px}.region-tabs button,.stat-tabs button{flex:none}.pokemon-list{flex-direction:column}.result{grid-template-columns:1fr auto 1fr}.result>span:nth-of-type(2){display:none}.result .hordes{grid-column:1/-1;padding-top:8px;border-top:1px solid var(--pk-line);text-align:center}.spot-top h2{font-size:20px}}

/* Pantallas anchas: la horda a la izquierda y la calculadora a la derecha. */
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .ev-page { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 14px; align-items: start; }
  .ev-page > * { min-width: 0; }
  .ev-page > .module-hero, .ev-page > .filter-card, .ev-page > .tips-card { grid-column: 1 / -1; }
}
</style>
