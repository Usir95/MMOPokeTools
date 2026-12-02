<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonPage, IonContent, IonIcon, IonSearchbar, IonSegment, IonSegmentButton,
  IonLabel, IonModal, IonSpinner, IonButton,
} from '@ionic/vue';
import {
  pawOutline, closeOutline, speedometerOutline, gitNetworkOutline,
  eggOutline, schoolOutline, informationCircleOutline, chevronBackOutline,
  chevronForwardOutline,
} from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';

interface DexEntry { name: string; url: string; id: number }
interface PokemonDetail {
  id: number;
  name: string;
  height: number;
  weight: number;
  base_experience: number;
  types: { type: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  abilities: { is_hidden: boolean; ability: { name: string } }[];
  moves: { move: { name: string }; version_group_details: { level_learned_at: number; move_learn_method: { name: string }; version_group: { name: string } }[] }[];
}
interface SpeciesDetail {
  names: { name: string; language: { name: string } }[];
  flavor_text_entries: { flavor_text: string; language: { name: string }; version: { name: string } }[];
  egg_groups: { name: string }[];
  gender_rate: number;
  capture_rate: number;
  base_happiness: number;
  hatch_counter: number;
  growth_rate: { name: string };
  habitat: { name: string } | null;
  generation: { name: string };
  evolution_chain: { url: string };
}
interface ChainNode {
  species: { name: string; url: string };
  evolution_details: { min_level: number | null; min_happiness: number | null; item: { name: string } | null; trigger: { name: string }; time_of_day: string; held_item: { name: string } | null }[];
  evolves_to: ChainNode[];
}
interface EvolutionStage { id: number; name: string; depth: number; requirement: string }

const q = ref('');
const generation = ref('all');
const entries = ref<DexEntry[]>([]);
const loading = ref(true);
const error = ref(false);
const visible = ref(60);
const selected = ref<PokemonDetail | null>(null);
const species = ref<SpeciesDetail | null>(null);
const evolutions = ref<EvolutionStage[]>([]);
const detailLoading = ref(false);
const adjacentLoading = ref(false);
const detailEl = ref<HTMLElement | null>(null);
const activeSection = ref('summary');

const detailSections = [
  { id: 'summary', label: 'Resumen', icon: informationCircleOutline },
  { id: 'breeding', label: 'Crianza', icon: eggOutline },
  { id: 'evolution', label: 'Evolución', icon: gitNetworkOutline },
  { id: 'stats', label: 'Stats', icon: speedometerOutline },
  { id: 'moves', label: 'Movimientos', icon: schoolOutline },
];

const generations = [
  { id: 'all', label: 'Todos', min: 1, max: 649 },
  { id: 'kanto', label: 'Kanto', min: 1, max: 151 },
  { id: 'johto', label: 'Johto', min: 152, max: 251 },
  { id: 'hoenn', label: 'Hoenn', min: 252, max: 386 },
  { id: 'sinnoh', label: 'Sinnoh', min: 387, max: 493 },
  { id: 'unova', label: 'Teselia', min: 494, max: 649 },
];

const filtered = computed(() => {
  const region = generations.find((g) => g.id === generation.value)!;
  const needle = q.value.trim().toLowerCase();
  return entries.value.filter((p) =>
    p.id >= region.min && p.id <= region.max
    && (!needle || p.name.includes(needle) || String(p.id).includes(needle)),
  );
});
const shown = computed(() => filtered.value.slice(0, visible.value));
const sprite = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const artwork = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const pretty = (value: string) => value.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join(' ');
const pokemonName = computed(() => species.value?.names.find((n) => n.language.name === 'es')?.name ?? (selected.value ? pretty(selected.value.name) : ''));
const description = computed(() => species.value?.flavor_text_entries.find((f) => f.language.name === 'es')?.flavor_text.replace(/[\n\f]/g, ' ') ?? '');
const levelMoves = computed(() => {
  if (!selected.value) return [];
  return selected.value.moves.flatMap((entry) => entry.version_group_details
    .filter((v) => v.version_group.name === 'black-white' && v.move_learn_method.name === 'level-up')
    .map((v) => ({ name: pretty(entry.move.name), level: v.level_learned_at })))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
});
const genderText = computed(() => {
  const rate = species.value?.gender_rate ?? -1;
  if (rate < 0) return 'Sin género';
  return `${(8 - rate) * 12.5}% ♂ · ${rate * 12.5}% ♀`;
});

function evolutionRequirement(details: ChainNode['evolution_details']): string {
  const d = details[0];
  if (!d) return 'Forma base';
  if (d.min_level) return `Nivel ${d.min_level}${d.time_of_day ? ` · ${pretty(d.time_of_day)}` : ''}`;
  if (d.item) return `Usar ${pretty(d.item.name)}`;
  if (d.held_item) return `${pretty(d.held_item.name)} equipado`;
  if (d.min_happiness) return `Amistad ${d.min_happiness}+`;
  return pretty(d.trigger.name);
}

function flattenChain(node: ChainNode, depth = 0, out: EvolutionStage[] = []): EvolutionStage[] {
  const id = Number(node.species.url.split('/').filter(Boolean).pop());
  out.push({ id, name: pretty(node.species.name), depth, requirement: evolutionRequirement(node.evolution_details) });
  node.evolves_to.forEach((child) => flattenChain(child, depth + 1, out));
  return out;
}

async function loadDex() {
  try {
    const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=649');
    if (!response.ok) throw new Error('pokedex');
    const data = await response.json() as { results: { name: string; url: string }[] };
    entries.value = data.results.map((p, index) => ({ ...p, id: index + 1 }));
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

async function openPokemon(entry: DexEntry, preserveCurrent = false) {
  if (preserveCurrent) adjacentLoading.value = true;
  else {
    detailLoading.value = true;
    selected.value = null;
    species.value = null;
    evolutions.value = [];
    activeSection.value = 'summary';
  }
  try {
    const [pokemonResponse, speciesResponse] = await Promise.all([
      fetch(`https://pokeapi.co/api/v2/pokemon/${entry.id}`),
      fetch(`https://pokeapi.co/api/v2/pokemon-species/${entry.id}`),
    ]);
    if (!pokemonResponse.ok || !speciesResponse.ok) throw new Error('pokemon');
    const [pokemonData, speciesData] = await Promise.all([
      pokemonResponse.json() as Promise<PokemonDetail>,
      speciesResponse.json() as Promise<SpeciesDetail>,
    ]);
    const chainResponse = await fetch(speciesData.evolution_chain.url);
    if (!chainResponse.ok) throw new Error('evolution');
    const chainData = await chainResponse.json() as { chain: ChainNode };
    selected.value = pokemonData;
    species.value = speciesData;
    evolutions.value = flattenChain(chainData.chain);
  } finally {
    detailLoading.value = false;
    adjacentLoading.value = false;
  }
}

function selectSection(id: string) {
  const container = detailEl.value;
  activeSection.value = id;
  container?.scrollTo({ top: window.innerWidth <= 420 ? 106 : 265, behavior: 'smooth' });
}

function sectionCount(id: string): number | null {
  if (id === 'evolution') return evolutions.value.length;
  if (id === 'moves') return levelMoves.value.length;
  return null;
}

function adjacentPokemon(delta: number) {
  if (!selected.value) return;
  const id = Math.min(649, Math.max(1, selected.value.id + delta));
  if (id === selected.value.id) return;
  openPokemon({ id, name: '', url: '' }, true);
}

function chooseGeneration(value: string | number | undefined) {
  generation.value = String(value ?? 'all');
  visible.value = 60;
}

onMounted(loadDex);
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad dex-page">
        <ModuleHero
          eyebrow="Generaciones I–V" title="Pokédex"
          description="Busca especies de las cinco regiones disponibles en PokeMMO."
          :icon="pawOutline" tone="red"
        />

        <section class="dex-controls">
          <IonSearchbar v-model="q" placeholder="Nombre o número" @ion-input="visible = 60" />
          <IonSegment :value="generation" scrollable @ion-change="chooseGeneration($event.detail.value)">
            <IonSegmentButton v-for="g in generations" :key="g.id" :value="g.id">
              <IonLabel>{{ g.label }}</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        </section>

        <div v-if="loading" class="state"><IonSpinner name="crescent" /><span>Cargando Pokédex…</span></div>
        <div v-else-if="error" class="state error">
          <strong>No pudimos cargar la Pokédex</strong>
          <span>Comprueba tu conexión e inténtalo de nuevo.</span>
          <IonButton fill="outline" @click="error = false; loading = true; loadDex()">Reintentar</IonButton>
        </div>
        <template v-else>
          <div class="dex-heading"><strong>{{ filtered.length }} Pokémon</strong><span>Datos base de PokéAPI</span></div>
          <div class="pokemon-grid">
            <button v-for="p in shown" :key="p.id" class="pokemon-card" @click="openPokemon(p)">
              <span class="number">#{{ String(p.id).padStart(3, '0') }}</span>
              <img :src="sprite(p.id)" :alt="pretty(p.name)" loading="lazy" />
              <strong>{{ pretty(p.name) }}</strong>
            </button>
          </div>
          <button v-if="shown.length < filtered.length" class="more" @click="visible += 60">Mostrar más</button>
          <p v-if="!filtered.length" class="state">No encontramos ningún Pokémon.</p>
          <p class="disclaimer">La presencia en esta Pokédex no garantiza que la especie pueda capturarse actualmente en PokeMMO.</p>
        </template>
      </div>

      <IonModal :is-open="detailLoading || !!selected" @did-dismiss="selected = null; detailLoading = false">
        <div v-if="detailLoading" class="detail-loading"><IonSpinner name="crescent" /></div>
        <article v-else-if="selected" ref="detailEl" class="detail">
          <header class="detail-hero">
            <button class="close" @click="selected = null"><IonIcon :icon="closeOutline" /></button>
            <button class="previous" :disabled="selected.id <= 1 || adjacentLoading" aria-label="Pokémon anterior" @click="adjacentPokemon(-1)"><IonIcon :icon="chevronBackOutline" /></button>
            <button class="next" :disabled="selected.id >= 649 || adjacentLoading" aria-label="Pokémon siguiente" @click="adjacentPokemon(1)"><IonIcon :icon="chevronForwardOutline" /></button>
            <div class="pokemon-identity" :class="{ changing: adjacentLoading }">
              <span class="detail-number">#{{ String(selected.id).padStart(3, '0') }}</span>
              <img :src="artwork(selected.id)" :alt="pretty(selected.name)" />
              <div class="identity-copy">
                <h2>{{ pokemonName }}</h2>
                <div class="types"><span v-for="t in selected.types" :key="t.type.name" :class="t.type.name">{{ pretty(t.type.name) }}</span></div>
              </div>
            </div>
            <span v-if="adjacentLoading" class="adjacent-spinner"><IonSpinner name="crescent" /></span>
          </header>

          <nav class="detail-nav" aria-label="Secciones del Pokémon">
            <button v-for="section in detailSections" :key="section.id" :class="{ active: activeSection === section.id }" @click="selectSection(section.id)">
              <span class="nav-icon"><IonIcon :icon="section.icon" /></span>
              <span class="nav-label">{{ section.label }}</span>
              <small v-if="sectionCount(section.id) !== null">{{ sectionCount(section.id) }}</small>
            </button>
          </nav>

          <div class="panel-heading">
            <span><IonIcon :icon="detailSections.find((s) => s.id === activeSection)?.icon" /></span>
            <div><small>Ficha de {{ pokemonName }}</small><strong>{{ detailSections.find((s) => s.id === activeSection)?.label }}</strong></div>
          </div>

          <section v-show="activeSection === 'summary'" id="dex-summary" class="detail-section active-panel">
            <p v-if="description" class="description">{{ description }}</p>
            <div class="measure"><span><strong>{{ selected.height / 10 }} m</strong>Altura</span><span><strong>{{ selected.weight / 10 }} kg</strong>Peso</span></div>
            <h3><IonIcon :icon="informationCircleOutline" /> Información</h3>
            <div v-if="species" class="info-grid">
              <span><small>Habilidades</small><strong>{{ selected.abilities.map((a) => `${pretty(a.ability.name)}${a.is_hidden ? ' (oculta)' : ''}`).join(', ') }}</strong></span>
              <span><small>Experiencia base</small><strong>{{ selected.base_experience ?? '—' }}</strong></span>
              <span><small>Crecimiento</small><strong>{{ pretty(species.growth_rate.name) }}</strong></span>
              <span><small>Hábitat</small><strong>{{ species.habitat ? pretty(species.habitat.name) : 'Sin datos' }}</strong></span>
              <span><small>Género</small><strong>{{ genderText }}</strong></span>
              <span><small>Ratio de captura</small><strong>{{ species.capture_rate }} / 255</strong></span>
              <span><small>Amistad base</small><strong>{{ species.base_happiness }}</strong></span>
              <span><small>Generación</small><strong>{{ pretty(species.generation.name) }}</strong></span>
            </div>
          </section>

          <section v-show="activeSection === 'breeding'" id="dex-breeding" class="detail-section active-panel">
            <h3><IonIcon :icon="eggOutline" /> Crianza</h3>
            <div v-if="species" class="breeding">
              <div><small>Grupos huevo</small><strong>{{ species.egg_groups.map((g) => pretty(g.name)).join(' · ') }}</strong></div>
              <div><small>Ciclos de eclosión</small><strong>{{ species.hatch_counter }}</strong></div>
            </div>
          </section>

          <section v-show="activeSection === 'evolution'" id="dex-evolution" class="detail-section active-panel">
            <h3><IonIcon :icon="gitNetworkOutline" /> Evoluciones</h3>
            <div class="evolution-chain">
              <button v-for="e in evolutions" :key="`${e.id}-${e.depth}`" @click="openPokemon({ id: e.id, name: e.name.toLowerCase(), url: '' })">
                <img :src="sprite(e.id)" :alt="e.name" />
                <span><strong>{{ e.name }}</strong><small>{{ e.requirement }}</small></span>
              </button>
            </div>
          </section>

          <section v-show="activeSection === 'stats'" id="dex-stats" class="detail-section active-panel">
            <h3><IonIcon :icon="speedometerOutline" /> Estadísticas base</h3>
            <div class="stats"><div v-for="s in selected.stats" :key="s.stat.name"><span>{{ pretty(s.stat.name) }}</span><strong>{{ s.base_stat }}</strong><i><b :style="{ width: `${Math.min(100, s.base_stat / 1.8)}%` }" /></i></div></div>
          </section>

          <section v-show="activeSection === 'moves'" id="dex-moves" class="detail-section active-panel">
            <h3><IonIcon :icon="schoolOutline" /> Ataques por nivel</h3>
            <div class="moves-table">
              <div class="move-head"><span>Nivel</span><span>Movimiento</span></div>
              <div v-for="(move, index) in levelMoves" :key="`${move.name}-${move.level}-${index}`">
                <strong>{{ move.level || '—' }}</strong><span>{{ move.name }}</span>
              </div>
              <p v-if="!levelMoves.length">No hay movimientos por nivel registrados para Black/White.</p>
            </div>
          </section>
          <p class="detail-note">Datos de Pokémon Black/White como referencia. Movimientos, habilidades o evoluciones pueden tener ajustes propios en PokeMMO.</p>
        </article>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.dex-controls { margin-bottom: 16px; padding: 8px; border: 1px solid var(--pk-line); border-radius: 18px; background: var(--pk-surface); box-shadow: 0 12px 30px rgba(0,0,0,.16); }
ion-searchbar { --background: var(--pk-surface-2); --color: var(--pk-text); --box-shadow: none; --border-radius: 12px; padding: 2px 2px 8px; }
ion-segment { --background: transparent; }
ion-segment-button { --color: var(--pk-faint); --color-checked: #fff; --indicator-color: rgba(240,105,114,.25); min-width: 76px; font-size: 11px; }
.dex-heading { display: flex; justify-content: space-between; align-items: center; margin: 17px 2px 11px; }
.dex-heading strong { font-family: 'Outfit', var(--ion-font-family); font-size: 17px; }
.dex-heading span { color: var(--pk-faint); font-size: 10px; }
.pokemon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); gap: 10px; }
.pokemon-card { position: relative; display: flex; align-items: center; flex-direction: column; min-height: 150px; padding: 13px 9px; color: var(--pk-text); font: inherit; cursor: pointer; border: 1px solid var(--pk-line); border-radius: 18px; background: radial-gradient(circle at 50% 35%, rgba(109,166,255,.11), transparent 42%), var(--pk-surface); transition: transform .16s ease, border-color .16s ease; }
.pokemon-card:hover { transform: translateY(-2px); border-color: rgba(240,105,114,.55); }
.pokemon-card img { width: 92px; height: 92px; object-fit: contain; image-rendering: pixelated; filter: drop-shadow(0 7px 6px rgba(0,0,0,.25)); }
.pokemon-card strong { overflow: hidden; width: 100%; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.number { position: absolute; top: 9px; left: 10px; color: var(--pk-faint); font-size: 9px; font-weight: 800; }
.state { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 9px; min-height: 240px; color: var(--pk-dim); text-align: center; }
.state.error strong { color: var(--pk-text); font-size: 18px; }.state.error span { font-size: 13px; }
.more { display: block; margin: 18px auto; padding: 10px 20px; color: #fff; font: inherit; font-weight: 700; cursor: pointer; border: 1px solid rgba(240,105,114,.4); border-radius: 999px; background: rgba(240,105,114,.14); }
.disclaimer { max-width: 560px; margin: 18px auto 4px; color: var(--pk-faint); font-size: 10.5px; line-height: 1.45; text-align: center; }
.detail-loading { display: grid; place-items: center; min-height: 100%; }
.detail { position: relative; width: min(100%, 620px); height: 100%; margin: auto; padding: 28px 28px 55px; overflow-y: auto; text-align: center; }
.detail-hero { position: relative; }
.close { position: absolute; z-index: 2; top: 18px; right: 18px; display: grid; place-items: center; width: 38px; height: 38px; border: 1px solid var(--pk-line); border-radius: 50%; color: var(--pk-text); background: var(--pk-surface-2); cursor: pointer; }.close ion-icon { font-size: 22px; }
.previous,.next { position: absolute; z-index: 2; top: 128px; display: grid; place-items: center; width: 39px; height: 58px; border: 1px solid var(--pk-line); color: var(--pk-text); background: rgba(23,34,53,.85); cursor: pointer; backdrop-filter: blur(8px); }.previous { left: 14px; border-radius: 14px 5px 5px 14px; }.next { right: 14px; border-radius: 5px 14px 14px 5px; }.previous:disabled,.next:disabled { opacity: .25; cursor: default; }.previous ion-icon,.next ion-icon { font-size: 22px; }
.pokemon-identity > img { width: 210px; height: 210px; object-fit: contain; filter: drop-shadow(0 18px 18px rgba(0,0,0,.25)); }
.pokemon-identity { transition: opacity .16s ease, transform .16s ease; }.pokemon-identity.changing { opacity: .48; transform: scale(.985); }
.adjacent-spinner { position: absolute; z-index: 3; inset: 0; display: grid; place-items: center; pointer-events: none; }.adjacent-spinner ion-spinner { width: 32px; height: 32px; color: var(--pk-accent); }
.detail-number { display: block; color: var(--pk-faint); font-size: 11px; font-weight: 800; }.detail h2 { margin: -8px 0 8px; font-size: 31px; }.types { display: flex; justify-content: center; gap: 7px; }.types span { padding: 5px 13px; border-radius: 999px; color: white; background: #697a92; font-size: 11px; font-weight: 800; text-transform: uppercase; }.types .grass,.types .bug { background:#48a96b }.types .fire { background:#e76d52 }.types .water,.types .ice { background:#4d91d8 }.types .electric { background:#d7ad35 }.types .psychic,.types .fairy { background:#d7689a }.types .poison { background:#9560b5 }.types .ground,.types .rock { background:#ad8653 }.types .fighting { background:#ba594f }.types .ghost,.types .dark { background:#59607e }.types .dragon { background:#6b63ca }.types .steel { background:#758b99 }.types .flying { background:#758fd0 }
.detail-nav { position: sticky; z-index: 5; top: -28px; display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 5px; margin: 19px -28px 0; padding: 9px 20px; border-top: 1px solid var(--pk-line); border-bottom: 1px solid var(--pk-line); background: color-mix(in srgb,var(--pk-bg) 96%,transparent); box-shadow: 0 8px 22px rgba(0,0,0,.2); backdrop-filter: blur(18px); }.detail-nav button { position: relative; display: flex; align-items: center; justify-content: center; min-width: 0; flex-direction: column; gap: 3px; min-height: 54px; padding: 5px 3px; border: 0; border-radius: 12px; color: var(--pk-faint); background: transparent; font: inherit; cursor: pointer; transition: color .16s ease, background .16s ease, transform .16s ease; }.detail-nav button:hover { color: var(--pk-text); background: rgba(255,255,255,.035); }.detail-nav button:active { transform: scale(.96); }.detail-nav button.active { color: #fff; background: linear-gradient(135deg,rgba(240,105,114,.32),rgba(173,131,255,.26)); box-shadow: inset 0 0 0 1px rgba(240,105,114,.22),0 7px 17px rgba(0,0,0,.14); }.nav-icon { display: grid; place-items: center; height: 20px; }.nav-icon ion-icon { font-size: 18px; }.nav-label { overflow: hidden; width: 100%; font-size: 9px; font-weight: 800; letter-spacing: .01em; white-space: nowrap; text-overflow: ellipsis; }.detail-nav button small { position: absolute; top: 4px; right: 3px; min-width: 16px; padding: 1px 4px; border-radius: 99px; color: #ffd9dc; background: rgba(240,105,114,.22); font-size: 7.5px; font-weight: 800; }
.panel-heading { display: flex; align-items: center; gap: 10px; margin: 18px 0 2px; text-align: left; }.panel-heading > span { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; color: #170a0d; background: linear-gradient(145deg,#ff9ca3,#e95f69); box-shadow: 0 8px 18px rgba(240,105,114,.2); }.panel-heading ion-icon { font-size: 19px; }.panel-heading div { display: flex; flex-direction: column; }.panel-heading small { color: var(--pk-faint); font-size: 9px; }.panel-heading strong { font-family: 'Outfit',var(--ion-font-family); font-size: 17px; }
.detail-section { min-height: 210px; }.active-panel { animation: panel-in .2s ease both; }@keyframes panel-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
.description { max-width: 470px; margin: 14px auto 0; color: var(--pk-dim); font-size: 12.5px; line-height: 1.5; }
.measure { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 20px 0; }.measure span { display: flex; flex-direction: column; padding: 12px; color: var(--pk-faint); font-size: 10px; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface); }.measure strong { margin-bottom: 2px; color: var(--pk-text); font-size: 16px; }
.detail h3 { display: flex; align-items: center; gap: 7px; margin: 22px 0 11px; font-size: 16px; text-align: left; }.stats > div { display: grid; grid-template-columns: 115px 35px 1fr; align-items: center; gap: 8px; margin: 8px 0; font-size: 11px; text-align: left; }.stats span { color: var(--pk-dim); }.stats strong { text-align: right; }.stats i { height: 6px; overflow: hidden; border-radius: 99px; background: var(--pk-surface-2); }.stats b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg,#6da6ff,#ad83ff); }
.info-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 8px; text-align: left; }.info-grid > span { display: flex; flex-direction: column; min-width: 0; padding: 11px 12px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface); }.info-grid small,.breeding small { margin-bottom: 3px; color: var(--pk-faint); font-size: 9px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }.info-grid strong,.breeding strong { font-size: 12px; line-height: 1.35; }
.breeding { display: grid; grid-template-columns: 2fr 1fr; gap: 8px; text-align: left; }.breeding > div { display: flex; flex-direction: column; padding: 12px; border: 1px solid var(--pk-line); border-radius: 13px; background: linear-gradient(145deg,rgba(240,105,114,.08),transparent),var(--pk-surface); }
.evolution-chain { display: flex; align-items: stretch; gap: 8px; overflow-x: auto; padding: 2px 1px 5px; }.evolution-chain button { display: flex; align-items: center; gap: 7px; min-width: 145px; padding: 8px; text-align: left; color: var(--pk-text); font: inherit; cursor: pointer; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface); }.evolution-chain img { width: 52px; height: 52px; object-fit: contain; image-rendering: pixelated; }.evolution-chain span { display: flex; flex-direction: column; }.evolution-chain strong { font-size: 12px; }.evolution-chain small { margin-top: 2px; color: var(--pk-faint); font-size: 9px; }
.moves-table { overflow: hidden; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface); text-align: left; }.moves-table > div { display: grid; grid-template-columns: 64px 1fr; padding: 8px 12px; font-size: 11.5px; }.moves-table > div + div { border-top: 1px solid var(--pk-line); }.moves-table .move-head { color: var(--pk-faint); background: var(--pk-surface-2); font-size: 9px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }.moves-table strong { color: var(--pk-accent); }.moves-table p { padding: 12px; color: var(--pk-faint); font-size: 11px; }
.detail-note { margin: 20px 5px 0; color: var(--pk-faint); font-size: 9.5px; line-height: 1.45; }
@media (max-width: 420px) {
  .pokemon-grid { grid-template-columns: repeat(3, minmax(0,1fr)); }.pokemon-card { min-height: 128px; }.pokemon-card img { width: 76px; height: 76px; }.pokemon-card strong { font-size: 11px; }
  .detail { padding: 0 14px calc(28px + env(safe-area-inset-bottom)); }
  .detail-hero { position: sticky; z-index: 7; top: 0; height: 106px; margin: 0 -14px; padding: max(8px,env(safe-area-inset-top)) 54px 8px; border-bottom: 1px solid var(--pk-line); background: color-mix(in srgb,var(--pk-bg) 96%,transparent); box-shadow: 0 7px 20px rgba(0,0,0,.16); backdrop-filter: blur(18px); }
  .pokemon-identity { display: flex; align-items: center; justify-content: center; gap: 9px; height: 84px; }
  .pokemon-identity > img { width: 78px; height: 78px; flex: none; filter: drop-shadow(0 8px 9px rgba(0,0,0,.22)); }
  .identity-copy { min-width: 0; text-align: left; }.detail .identity-copy h2 { overflow: hidden; margin: 0 0 6px; font-size: 21px; white-space: nowrap; text-overflow: ellipsis; }
  .identity-copy .types { justify-content: flex-start; gap: 4px; }.identity-copy .types span { padding: 3px 7px; font-size: 8px; }
  .detail-number { position: absolute; top: 8px; left: 52px; font-size: 8px; }
  .close { top: max(9px,env(safe-area-inset-top)); right: 9px; width: 34px; height: 34px; }.previous,.next { top: 38px; width: 34px; height: 45px; border-radius: 11px; }.previous { left:8px }.next { right:8px }
  .detail-nav { z-index: 6; top: 106px; margin: 0 -14px; padding: 7px 4px; }.detail-nav button { min-height: 50px; padding-inline: 1px; }.nav-label { font-size: 7.5px; }.nav-icon ion-icon { font-size: 17px; }
  .panel-heading { margin-top: 17px; }.stats > div { grid-template-columns: 95px 30px 1fr; }
}
</style>
