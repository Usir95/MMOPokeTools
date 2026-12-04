<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { IonPage, IonContent, IonIcon, IonModal, IonSearchbar, IonSpinner } from '@ionic/vue';
import { peopleOutline, addOutline, closeOutline, shieldHalfOutline, flashOutline, analyticsOutline, trashOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import { dexList, getPokemon } from '@/lib/dex';
import { TYPES, TYPE_COLOR, TYPE_LABEL, defensiveMultiplier, effectiveness, type PokemonType } from '@/data/typeChart';

interface DexEntry { id: number; name: string }
interface Member {
  id: number; name: string;
  types: PokemonType[];
  stats: { base_stat: number; stat: { name: string } }[];
}

const KEY = 'poketools.team';
const team = ref<Member[]>([]);
const dex = ref<DexEntry[]>([]);
const pickerOpen = ref(false);
const pickerLoading = ref(false);
const q = ref('');
const visible = ref(60);
const loadingTeam = ref(true);

const sprite = (id: number) => `/sprites/pokemon/${id}.png`;
const pretty = (value: string) => value.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' ');
const stat = (member: Member, name: string) => member.stats.find((s) => s.stat.name === name)?.base_stat ?? 0;
const bst = (member: Member) => member.stats.reduce((sum, s) => sum + s.base_stat, 0);

const filteredDex = computed(() => {
  const needle = q.value.trim().toLowerCase();
  return dex.value.filter((p) => !team.value.some((m) => m.id === p.id)
    && (!needle || p.name.includes(needle) || String(p.id).includes(needle)));
});
const shownDex = computed(() => filteredDex.value.slice(0, visible.value));

const typeAnalysis = computed(() => TYPES.map((attack) => {
  const values = team.value.map((member) => defensiveMultiplier(attack, member.types));
  return {
    type: attack,
    weak: values.filter((v) => v > 1).length,
    resist: values.filter((v) => v < 1).length,
    neutral: values.filter((v) => v === 1).length,
  };
}));
const majorWeaknesses = computed(() => typeAnalysis.value.filter((r) => r.weak >= 2).sort((a,b) => b.weak-a.weak));
const teamTypes = computed(() => [...new Set(team.value.flatMap((member) => member.types))]);
const offensiveCoverage = computed(() => TYPES.filter((defense) =>
  teamTypes.value.some((attack) => effectiveness(attack, defense) > 1),
));
const balance = computed(() => ({
  physical: team.value.filter((m) => stat(m,'attack') > stat(m,'special-attack')).length,
  special: team.value.filter((m) => stat(m,'special-attack') > stat(m,'attack')).length,
  fast: team.value.filter((m) => stat(m,'speed') >= 100).length,
  bulky: team.value.filter((m) => stat(m,'defense') >= 100 || stat(m,'special-defense') >= 100).length,
}));

function role(member: Member): string {
  const attack = stat(member,'attack'); const special = stat(member,'special-attack');
  const speed = stat(member,'speed'); const bulk = Math.max(stat(member,'defense'),stat(member,'special-defense'));
  if (bulk >= 120 && Math.max(attack,special) < 110) return 'Muro';
  if (speed >= 100 && attack > special) return 'Atacante físico rápido';
  if (speed >= 100 && special >= attack) return 'Atacante especial rápido';
  return attack > special ? 'Atacante físico' : special > attack ? 'Atacante especial' : 'Equilibrado';
}

async function fetchMember(id: number): Promise<Member> {
  const data = await getPokemon<{ id:number; name:string; types:{type:{name:string}}[]; stats:Member['stats'] }>(id);
  return { id:data.id, name:data.name, types:data.types.map((t) => t.type.name as PokemonType), stats:data.stats };
}

async function addPokemon(entry: DexEntry) {
  if (team.value.length >= 6) return;
  pickerLoading.value = true;
  try { team.value.push(await fetchMember(entry.id)); pickerOpen.value = false; }
  finally { pickerLoading.value = false; }
}
function removePokemon(id: number) { team.value = team.value.filter((m) => m.id !== id); }
function openPicker() { if (team.value.length < 6) { q.value=''; visible.value=60; pickerOpen.value=true; } }

onMounted(async () => {
  try {
    dex.value = dexList().map(({ id, name }) => ({ id, name }));
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    const ids = Array.isArray(stored) ? stored.filter((id): id is number => Number.isInteger(id) && id >= 1 && id <= 649).slice(0,6) : [];
    team.value = await Promise.all(ids.map(fetchMember));
  } catch { team.value=[]; }
  finally { loadingTeam.value=false; }
});
watch(team, (value) => localStorage.setItem(KEY, JSON.stringify(value.map((m) => m.id))), { deep:true });
</script>

<template>
  <IonPage><IonContent><div class="pk-pad team-page">
    <ModuleHero eyebrow="Construcción competitiva" title="Planificador de equipo" description="Forma un equipo de seis y analiza automáticamente su balance y cobertura." :icon="peopleOutline" tone="purple" />

    <div v-if="loadingTeam" class="loading"><IonSpinner name="crescent" /> Cargando equipo…</div>
    <template v-else>
      <section class="team-grid">
        <article v-for="member in team" :key="member.id" class="member-card">
          <button class="remove" aria-label="Quitar Pokémon" @click="removePokemon(member.id)"><IonIcon :icon="closeOutline" /></button>
          <span class="number">#{{ String(member.id).padStart(3,'0') }}</span>
          <img :src="sprite(member.id)" :alt="pretty(member.name)" />
          <h3>{{ pretty(member.name) }}</h3>
          <div class="member-types"><span v-for="type in member.types" :key="type" :style="{ '--type':TYPE_COLOR[type] }">{{ TYPE_LABEL[type] }}</span></div>
          <p>{{ role(member) }}</p><small>BST {{ bst(member) }}</small>
        </article>
        <button v-if="team.length < 6" class="add-member" @click="openPicker"><span><IonIcon :icon="addOutline" /></span><strong>Añadir Pokémon</strong><small>{{ team.length }}/6 seleccionados</small></button>
      </section>

      <template v-if="team.length">
        <section class="summary-row">
          <div><strong>{{ balance.physical }}</strong><span>Físicos</span></div><div><strong>{{ balance.special }}</strong><span>Especiales</span></div><div><strong>{{ balance.fast }}</strong><span>Rápidos</span></div><div><strong>{{ balance.bulky }}</strong><span>Resistentes</span></div>
        </section>

        <div class="analysis-cols">
          <section class="analysis-card">
            <header><span><IonIcon :icon="shieldHalfOutline" /></span><div><small>Análisis defensivo</small><h2>Debilidades compartidas</h2></div></header>
            <div v-if="majorWeaknesses.length" class="weakness-list"><div v-for="row in majorWeaknesses" :key="row.type"><span :style="{ '--type':TYPE_COLOR[row.type] }">{{ TYPE_LABEL[row.type] }}</span><strong>{{ row.weak }} débiles</strong><small>{{ row.resist }} resisten</small></div></div>
            <p v-else class="good">No hay debilidades compartidas entre dos o más miembros.</p>
            <div class="type-overview"><div v-for="row in typeAnalysis" :key="row.type" :title="`${row.weak} débiles, ${row.resist} resisten`"><i :style="{ '--type':TYPE_COLOR[row.type] }" /><span>{{ TYPE_LABEL[row.type].slice(0,3) }}</span><b :class="{ danger:row.weak>=2, safe:row.resist>row.weak }">{{ row.weak }}</b></div></div>
          </section>

          <section class="analysis-card">
            <header><span class="offense"><IonIcon :icon="flashOutline" /></span><div><small>Análisis ofensivo</small><h2>Cobertura por tipos STAB</h2></div></header>
            <div class="coverage-score"><strong>{{ offensiveCoverage.length }}/{{ TYPES.length }}</strong><div><i><b :style="{ width:`${offensiveCoverage.length/TYPES.length*100}%` }" /></i><span>{{ Math.round(offensiveCoverage.length/TYPES.length*100) }}% de tipos cubiertos</span></div></div>
            <div class="covered-types"><span v-for="type in offensiveCoverage" :key="type" :style="{ '--type':TYPE_COLOR[type] }">{{ TYPE_LABEL[type] }}</span></div>
            <p class="analysis-note">Este cálculo usa únicamente los tipos naturales del equipo. El resultado mejorará al configurar movimientos individuales.</p>
          </section>
        </div>
      </template>
      <section v-else class="empty"><span><IonIcon :icon="peopleOutline" /></span><h2>Construye tu primer equipo</h2><p>Añade Pokémon para descubrir debilidades compartidas y cobertura ofensiva.</p><button @click="openPicker"><IonIcon :icon="addOutline" /> Elegir Pokémon</button></section>
    </template>
  </div>

  <IonModal :is-open="pickerOpen" @did-dismiss="pickerOpen=false">
    <div class="picker">
      <header><div><small>Miembro {{ team.length+1 }} de 6</small><h2>Elige un Pokémon</h2></div><button @click="pickerOpen=false"><IonIcon :icon="closeOutline" /></button></header>
      <IonSearchbar v-model="q" placeholder="Buscar por nombre o número" @ion-input="visible=60" />
      <div v-if="pickerLoading" class="loading"><IonSpinner name="crescent" /></div>
      <div v-else class="picker-grid"><button v-for="entry in shownDex" :key="entry.id" @click="addPokemon(entry)"><span>#{{ String(entry.id).padStart(3,'0') }}</span><img :src="sprite(entry.id)" :alt="pretty(entry.name)" loading="lazy" /><strong>{{ pretty(entry.name) }}</strong></button></div>
      <button v-if="shownDex.length<filteredDex.length" class="more" @click="visible+=60">Mostrar más</button>
    </div>
  </IonModal>
  </IonContent></IonPage>
</template>

<style scoped>
.loading{display:flex;align-items:center;justify-content:center;gap:9px;min-height:220px;color:var(--pk-dim);font-size:12px}.team-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.member-card,.add-member{position:relative;min-height:205px;padding:13px;border:1px solid var(--pk-line);border-radius:19px;background:radial-gradient(circle at 50% 35%,rgba(173,131,255,.12),transparent 40%),var(--pk-surface);text-align:center;color:var(--pk-text);box-shadow:0 12px 28px rgba(0,0,0,.15)}.member-card img{width:92px;height:92px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 7px 6px rgba(0,0,0,.25))}.member-card h3{margin:-4px 0 6px;font-size:16px}.member-card p{margin:7px 0 1px;color:var(--pk-dim);font-size:9px}.member-card>small{color:var(--pk-faint);font-size:8px}.number{position:absolute;top:10px;left:11px;color:var(--pk-faint);font-size:8px;font-weight:800}.remove{position:absolute;z-index:2;top:7px;right:7px;display:grid;place-items:center;width:27px;height:27px;border:0;border-radius:9px;color:var(--pk-faint);background:var(--pk-surface-2);cursor:pointer}.member-types{display:flex;justify-content:center;gap:4px}.member-types span,.covered-types span,.weakness-list span{padding:3px 7px;border-radius:7px;color:#fff;background:var(--type);font-size:7px;font-weight:800;text-transform:uppercase}.add-member{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:5px;font:inherit;cursor:pointer;border-style:dashed;color:var(--pk-dim)}.add-member>span{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;color:#150c22;background:linear-gradient(145deg,#d0a5ff,#9b73ef)}.add-member>span ion-icon{font-size:25px}.add-member strong{font-size:13px}.add-member small{color:var(--pk-faint);font-size:9px}.summary-row{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:13px 0}.summary-row div{display:flex;align-items:center;flex-direction:column;padding:11px;border:1px solid var(--pk-line);border-radius:13px;background:var(--pk-surface)}.summary-row strong{font-size:19px;color:#c9a8ff}.summary-row span{color:var(--pk-faint);font-size:8px;text-transform:uppercase}.analysis-card{margin-bottom:13px;padding:18px;border:1px solid var(--pk-line);border-radius:20px;background:var(--pk-surface);box-shadow:0 12px 30px rgba(0,0,0,.15)}.analysis-card header{display:flex;align-items:center;gap:10px;margin-bottom:14px}.analysis-card header>span{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;color:#170b0e;background:linear-gradient(145deg,#ff9ca3,#e95f69)}.analysis-card header>span.offense{background:linear-gradient(145deg,#ffd27e,#eda044)}.analysis-card header small{color:var(--pk-faint);font-size:8px;text-transform:uppercase}.analysis-card h2{margin:1px 0 0;font-size:18px}.weakness-list{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}.weakness-list>div{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 7px;padding:9px;border:1px solid var(--pk-line);border-radius:12px;background:var(--pk-bg)}.weakness-list span{grid-row:span 2;justify-self:start}.weakness-list strong{font-size:10px;color:#ff8d94}.weakness-list small{color:var(--pk-faint);font-size:8px}.good{color:var(--pk-ok);font-size:11px}.type-overview{display:grid;grid-template-columns:repeat(17,1fr);gap:3px;margin-top:14px;overflow-x:auto}.type-overview>div{display:flex;align-items:center;flex-direction:column;gap:3px;min-width:25px}.type-overview i{width:16px;height:5px;border-radius:99px;background:var(--type)}.type-overview span{color:var(--pk-faint);font-size:6px}.type-overview b{font-size:9px}.type-overview b.danger{color:#ff787f}.type-overview b.safe{color:var(--pk-ok)}.coverage-score{display:flex;align-items:center;gap:13px}.coverage-score>strong{font-size:25px;color:#ffd27e}.coverage-score>div{flex:1}.coverage-score i{display:block;height:7px;overflow:hidden;border-radius:99px;background:var(--pk-surface-2)}.coverage-score i b{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#f2a84a,#ad83ff)}.coverage-score span{color:var(--pk-faint);font-size:8px}.covered-types{display:flex;flex-wrap:wrap;gap:5px;margin-top:12px}.analysis-note{margin:12px 0 0;color:var(--pk-faint);font-size:9px}.empty{display:flex;align-items:center;flex-direction:column;padding:50px 20px;text-align:center}.empty>span{display:grid;place-items:center;width:75px;height:75px;border-radius:24px;color:#160c24;background:linear-gradient(145deg,#d0a5ff,#9270ed)}.empty>span ion-icon{font-size:37px}.empty h2{margin:16px 0 5px}.empty p{max-width:390px;margin:0 0 18px;color:var(--pk-dim);font-size:12px}.empty button{display:flex;align-items:center;gap:6px;padding:10px 16px;border:0;border-radius:12px;color:#160c24;background:#ad83ff;font:inherit;font-weight:800;cursor:pointer}
.picker{height:100%;padding:22px;overflow-y:auto}.picker>header{display:flex;align-items:center;justify-content:space-between}.picker header small{color:#c9a8ff;font-size:8px;font-weight:800;text-transform:uppercase}.picker h2{margin:2px 0;font-size:22px}.picker header button{display:grid;place-items:center;width:37px;height:37px;border:1px solid var(--pk-line);border-radius:50%;color:var(--pk-text);background:var(--pk-surface-2)}.picker ion-searchbar{--background:var(--pk-surface-2);--box-shadow:none;--border-radius:12px;padding:13px 0}.picker-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:8px}.picker-grid button{display:flex;align-items:center;flex-direction:column;padding:8px;color:var(--pk-text);font:inherit;border:1px solid var(--pk-line);border-radius:15px;background:var(--pk-surface);cursor:pointer}.picker-grid img{width:75px;height:75px;image-rendering:pixelated}.picker-grid span{align-self:flex-start;color:var(--pk-faint);font-size:7px}.picker-grid strong{font-size:10px}.more{display:block;margin:15px auto;padding:8px 15px;border:1px solid var(--pk-line);border-radius:99px;color:var(--pk-text);background:var(--pk-surface-2)}@media(max-width:560px){.team-grid{grid-template-columns:repeat(2,1fr)}.member-card,.add-member{min-height:185px}.summary-row{grid-template-columns:repeat(2,1fr)}.weakness-list{grid-template-columns:1fr}.picker{padding:17px}.picker-grid{grid-template-columns:repeat(3,1fr)}}
.picker { padding-bottom: calc(22px + env(safe-area-inset-bottom)); }
@media(max-width:560px){.picker{padding-bottom:calc(17px + env(safe-area-inset-bottom))}}

/* Pantallas anchas: los seis en una fila y los dos análisis lado a lado. */
.analysis-cols { display: grid; gap: 0 14px; align-items: start; }
.analysis-cols > * { min-width: 0; }
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .analysis-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px), (orientation: landscape) and (max-height: 500px) {
  .team-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
</style>
