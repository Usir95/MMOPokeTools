<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { IonPage, IonContent, IonIcon, IonModal, IonSpinner } from '@ionic/vue';
import {
  eggOutline, searchOutline, closeOutline, chevronDownOutline, checkmarkOutline, refreshOutline,
  gitNetworkOutline, fileTrayFullOutline, lockClosedOutline, warningOutline, sparklesOutline,
  maleOutline, femaleOutline, maleFemaleOutline, optionsOutline, chevronForwardOutline, listOutline, addOutline, arrowForwardOutline, pricetagOutline,
  cloudUploadOutline, trashOutline, lockOpenOutline, bookmarkOutline, saveOutline,
  checkmarkCircleOutline, settingsOutline,
} from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import BreedNode from '@/components/BreedNode.vue';
import BreedTree from '@/components/BreedTree.vue';
import { statShort as short } from '@/lib/breedingTree';
import { bestPlan } from '@/lib/breedingPlan';
import { readExport, type BoxData } from '@/lib/boxImport';
import { prepareMatcher, protectedReason, isValuable, DEFAULT_RULES, DITTO_ID, type GuardRules, type Guard } from '@/lib/boxMatch';
import type { BoxMon } from '@/lib/boxImport';
import BreedProject from '@/components/BreedProject.vue';
import { loadProjects, saveProjects, reservations, snapshot, projectCrosses, pendingCrosses, type Project } from '@/lib/breedingProjects';
import { speciesList, getSpecies, getChain, eggGroupMembers } from '@/lib/dex';
import { DEFAULT_PRICES, PRICE_FIELDS, money, computeCost, type Prices } from '@/lib/breedingCost';
import type { PlanResult } from '@/lib/breedingPlan';
import { describeCross, roleOf, usedInMap } from '@/lib/breedingText';
import { leafUnitPrice } from '@/lib/breedingCost';
import type { TreeNode } from '@/lib/breedingTree';
import {
  STATS, NATURES, NATURE_BY_ID, EGG_GROUP_ES, PRESETS, type StatId,
} from '@/data/breeding';

/* ---- objetivo guardado ------------------------------------------------ */

interface Species {
  id: number; name: string; eggGroups: string[]; genderRate: number;
  /** Familia evolutiva y especies de sus grupos huevo (para buscar en tu caja). */
  family?: number[]; groupIds?: number[];
}
interface Goal {
  species: Species | null;
  ivs: StatId[];
  nature: string;          // '' = cualquiera
  gender: 'any' | 'm' | 'f';
  alpha: boolean;
}

const KEY = 'pokeapp.breeding.goal';
const blank = (): Goal => ({ species: null, ivs: ['hp', 'atk', 'def', 'spd', 'spe'], nature: '', gender: 'any', alpha: false });

function loadGoal(): Goal {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<Goal> | null;
    if (!raw || typeof raw !== 'object') return blank();
    const ids = STATS.map((s) => s.id);
    return {
      ...blank(),
      ...raw,
      ivs: Array.isArray(raw.ivs) ? raw.ivs.filter((s): s is StatId => ids.includes(s as StatId)) : blank().ivs,
      nature: typeof raw.nature === 'string' && (raw.nature === '' || NATURE_BY_ID.has(raw.nature)) ? raw.nature : '',
    };
  } catch {
    return blank();
  }
}

const goal = ref<Goal>(loadGoal());
watch(goal, (g) => {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* sin almacenamiento */ }
}, { deep: true });

/* ---- IVs y naturaleza ------------------------------------------------- */

const hasIv = (id: StatId) => goal.value.ivs.includes(id);
function toggleIv(id: StatId) {
  goal.value.ivs = hasIv(id) ? goal.value.ivs.filter((s) => s !== id) : [...goal.value.ivs, id];
}
const activePreset = computed(() => PRESETS.find((p) =>
  p.stats.length === goal.value.ivs.length && p.stats.every((s) => hasIv(s)))?.id ?? null);
const applyPreset = (stats: StatId[]) => { goal.value.ivs = [...stats]; };
const reset = () => { goal.value = { ...blank(), species: goal.value.species }; };

const nature = computed(() => (goal.value.nature ? NATURE_BY_ID.get(goal.value.nature)! : null));
const statShort = (id: StatId | null) => STATS.find((s) => s.id === id)?.short ?? '';
const natureEffect = (n: { up: StatId | null; down: StatId | null }) =>
  n.up ? `+${statShort(n.up)} −${statShort(n.down)}` : 'neutra';

/** Aviso si la naturaleza baja un stat que pediste perfecto. */
const natureClash = computed(() => !!nature.value?.down && hasIv(nature.value.down));

/* ---- sexo y compatibilidad -------------------------------------------- */

const genderRate = computed(() => goal.value.species?.genderRate ?? 4);
const canMale = computed(() => genderRate.value >= 0 && genderRate.value < 8);
const canFemale = computed(() => genderRate.value > 0);
watch(genderRate, () => {
  if (goal.value.gender === 'm' && !canMale.value) goal.value.gender = 'any';
  if (goal.value.gender === 'f' && !canFemale.value) goal.value.gender = 'any';
});

const genderText = computed(() => {
  const r = genderRate.value;
  if (r < 0) return 'Sin género';
  if (r === 0) return 'Solo macho';
  if (r === 8) return 'Solo hembra';
  return `${(8 - r) * 12.5} % ♂ · ${r * 12.5} % ♀`;
});

const breedNote = computed(() => {
  const s = goal.value.species;
  if (!s) return null;
  if (s.eggGroups.includes('no-eggs')) return { bad: true, text: 'Esta especie no puede criar.' };
  if (s.eggGroups.includes('ditto')) return { bad: false, text: 'Ditto no es objetivo: es el comodín para criar a los demás.' };
  if (s.genderRate < 0) return { bad: false, text: 'Sin género: cría con su propia familia o con Ditto.' };
  if (s.genderRate === 0) return { bad: false, text: 'Solo macho: necesita Ditto como pareja en cada cruce.' };
  return null;
});

/* ---- resumen ---------------------------------------------------------- */

const ivCount = computed(() => goal.value.ivs.length);
const goalTitle = computed(() => {
  const parts: string[] = [];
  if (ivCount.value) parts.push(`${ivCount.value}×31`);
  if (nature.value) parts.push(nature.value.es);
  return parts.join(' · ') || 'Sin requisitos';
});

/* ---- selector de especie ---------------------------------------------- */

interface DexEntry { id: number; name: string }
const pickerOpen = ref(false);
const query = ref('');
const dex = ref<DexEntry[]>([]);
const dexState = ref<'idle' | 'loading' | 'error'>('idle');
const picking = ref<number | null>(null);

const pretty = (v: string) => v.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join(' ');
const sprite = (id: number) => `/sprites/pokemon/${id}.png`;

async function loadDex() {
  if (dex.value.length || dexState.value === 'loading') return;
  dexState.value = 'loading';
  try {
    dex.value = speciesList();
    dexState.value = 'idle';
  } catch {
    dexState.value = 'error';
  }
}

const results = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = q ? dex.value.filter((p) => p.name.includes(q) || String(p.id) === q) : dex.value;
  return list.slice(0, 60);
});

function openPicker() {
  pickerOpen.value = true;
  void loadDex();
}

interface SpeciesJson {
  /** Id de la especie (lo agrega la app al leer los datos locales). */
  id: number;
  names: { name: string; language: { name: string } }[];
  egg_groups: { name: string }[];
  gender_rate: number;
  evolution_chain: { url: string };
}
interface ChainLink { species: { url: string }; evolves_to: ChainLink[] }
const idFromUrl = (u: string) => Number(u.split('/').filter(Boolean).pop());

/** Familia evolutiva y especies compatibles (Gen I–V), para buscar en tu caja. */
async function breedData(s: SpeciesJson): Promise<{ family: number[]; groupIds: number[] }> {
  const chain = await getChain<ChainLink>(s.id, s.evolution_chain.url);
  const family: number[] = [];
  const walk = (l: ChainLink) => { family.push(idFromUrl(l.species.url)); l.evolves_to.forEach(walk); };
  walk(chain);
  const groupIds = await eggGroupMembers(s.egg_groups.map((g) => g.name));
  return { family, groupIds };
}

/** Objetivos guardados antes del paso 4 no traen familia ni grupos: se completan al tener caja. */
const speciesDataState = ref<'idle' | 'loading' | 'error'>('idle');
async function ensureBreedData() {
  const sp = goal.value.species;
  if (!sp || (sp.family && sp.groupIds) || speciesDataState.value === 'loading') return;
  speciesDataState.value = 'loading';
  try {
    const s = { ...(await getSpecies<SpeciesJson>(sp.id)), id: sp.id };
    const data = await breedData(s);
    if (goal.value.species?.id === sp.id) goal.value.species = { ...goal.value.species, ...data };
    speciesDataState.value = 'idle';
  } catch {
    speciesDataState.value = 'error';
  }
}

async function pick(entry: DexEntry) {
  picking.value = entry.id;
  try {
    const s = { ...(await getSpecies<SpeciesJson>(entry.id)), id: entry.id };
    goal.value.species = {
      id: entry.id,
      name: s.names.find((n) => n.language.name === 'es')?.name ?? pretty(entry.name),
      eggGroups: s.egg_groups.map((g) => g.name),
      genderRate: s.gender_rate,
      ...(await breedData(s)),
    };
    pickerOpen.value = false;
    query.value = '';
  } catch {
    dexState.value = 'error';
  } finally {
    picking.value = null;
  }
}

const spriteFailed = ref(false);
watch(() => goal.value.species?.id, () => { spriteFailed.value = false; });

const eggGroupText = computed(() =>
  goal.value.species?.eggGroups.map((g) => EGG_GROUP_ES[g] ?? pretty(g)).join(' · ') ?? '');


/* ---- árbol de cruces (paso 2) ----------------------------------------- */

/** Hay papeles ♀/♂ si la especie tiene hembras (las solo-hembra cruzan con machos de su grupo). */
const gendered = computed(() => genderRate.value > 0);
const tree = computed(() => plan.value.tree);
const view = ref<'pasos' | 'arbol' | 'compras'>('pasos');
const pricesOpen = ref(false);

/** Pestaña de la página; se recuerda entre visitas. */
type Tab = 'plan' | 'cruces' | 'caja' | 'proyectos';
const TAB_KEY = 'pokeapp.breeding.tab';
const tab = ref<Tab>((() => {
  try {
    const t = localStorage.getItem(TAB_KEY);
    return t === 'cruces' || t === 'caja' || t === 'proyectos' ? t : 'plan';
  } catch { return 'plan'; }
})());
watch(tab, (t) => { try { localStorage.setItem(TAB_KEY, t); } catch { /* sin almacenamiento */ } });

/** Otra pantalla (Red) puede mandar un objetivo nuevo: se recarga aunque esta página siga abierta. */
function onExternalGoal() {
  goal.value = loadGoal();
  tab.value = 'plan';
}
onMounted(() => window.addEventListener('pokeapp:breeding-goal', onExternalGoal));
onUnmounted(() => window.removeEventListener('pokeapp:breeding-goal', onExternalGoal));
const speciesName = computed(() => goal.value.species?.name ?? 'Pokémon');
const natureName = computed(() => nature.value?.es ?? '');
const recioList = computed(() => STATS
  .filter((s) => tree.value.recios[s.id])
  .map((s) => ({ ...s, n: tree.value.recios[s.id]! })));
const recioTotal = computed(() => recioList.value.reduce((n, r) => n + r.n, 0));
const sexNote = computed(() => {
  const r = genderRate.value;
  if (r < 0) return 'Sin sexo: en cada cruce la pareja es Ditto o un Pokémon de su misma familia.';
  if (r === 0) return 'Solo macho: en cada cruce la pareja tiene que ser Ditto.';
  if (r === 8) return 'Solo hembra: los padres macho tienen que ser de otra especie de su grupo, también en los pasos intermedios.';
  return null;
});


/* ---- costes (paso 3) -------------------------------------------------- */

const PRICE_KEY = 'pokeapp.breeding.prices';
function loadPrices(): Prices {
  try {
    const raw = JSON.parse(localStorage.getItem(PRICE_KEY) || 'null') as Partial<Prices> | null;
    const out = { ...DEFAULT_PRICES };
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(out) as (keyof Prices)[]) {
        const v = Number(raw[k]);
        if (Number.isFinite(v) && v >= 0) out[k] = v;
      }
    }
    return out;
  } catch {
    return { ...DEFAULT_PRICES };
  }
}
const prices = ref<Prices>(loadPrices());
watch(prices, (p) => {
  try { localStorage.setItem(PRICE_KEY, JSON.stringify(p)); } catch { /* sin almacenamiento */ }
}, { deep: true });
const pricesEdited = computed(() => (Object.keys(DEFAULT_PRICES) as (keyof Prices)[]).some((k) => prices.value[k] !== DEFAULT_PRICES[k]));
const resetPrices = () => { prices.value = { ...DEFAULT_PRICES }; };
function setPrice(k: keyof Prices, e: Event) {
  const v = Number((e.target as HTMLInputElement).value.replace(/[^0-9]/g, ''));
  prices.value[k] = Number.isFinite(v) ? v : 0;
}

/* ---- mi caja (paso 4) ------------------------------------------------ */

const BOX_KEY = 'pokeapp.breeding.box';
function loadBox(): BoxData | null {
  try {
    const raw = JSON.parse(localStorage.getItem(BOX_KEY) || 'null') as BoxData | null;
    return raw && Array.isArray(raw.mons) ? raw : null;
  } catch {
    return null;
  }
}
const box = ref<BoxData | null>(loadBox());
const boxError = ref('');
const boxSaveWarning = ref(false);
const importing = ref(false);
const dragging = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
/** Resultado de la última importación de esta sesión (para el aviso verde). */
const importResult = ref<{ total: number; added: number; removed: number; same: number; first: boolean } | null>(null);

async function importFile(file: File | undefined) {
  if (!file) return;
  importing.value = true;
  boxError.value = '';
  importResult.value = null;
  try {
    const before = new Set((box.value?.mons ?? []).map((m) => m.key));
    const first = !box.value;
    box.value = await readExport(file);
    const after = new Set(box.value.mons.map((m) => m.key));
    const added = [...after].filter((k) => !before.has(k)).length;
    importResult.value = {
      total: after.size,
      added: first ? 0 : added,
      removed: first ? 0 : [...before].filter((k) => !after.has(k)).length,
      same: first ? 0 : after.size - added,
      first,
    };
    try {
      localStorage.setItem(BOX_KEY, JSON.stringify(box.value));
      boxSaveWarning.value = false;
    } catch {
      boxSaveWarning.value = true; // la caja sirve en esta sesión aunque no quepa en el almacenamiento
    }
    void ensureBreedData();
  } catch (e) {
    boxError.value = e instanceof Error ? e.message : 'No se pudo leer el archivo.';
  } finally {
    importing.value = false;
    if (fileInput.value) fileInput.value.value = '';
  }
}
const onDrop = (e: DragEvent) => { dragging.value = false; void importFile(e.dataTransfer?.files[0]); };
function clearBox() {
  box.value = null;
  importResult.value = null;
  try { localStorage.removeItem(BOX_KEY); } catch { /* sin almacenamiento */ }
}
watch(() => goal.value.species?.id, () => { if (box.value) void ensureBreedData(); }, { immediate: true });

const boxStats = computed(() => {
  const mons = box.value?.mons ?? [];
  const usable = mons.filter((m) => !protectedReason(m, goal.value.alpha, guard.value));
  return {
    total: mons.length,
    usable: usable.length,
    protected: mons.length - usable.length,
    ditto: mons.filter((m) => m.speciesId === DITTO_ID).length,
    one: mons.filter((m) => m.perfect.length === 1).length,
    multi: mons.filter((m) => m.perfect.length >= 2 && m.perfect.length <= 4).length,
  };
});

const matcher = computed(() => {
  const sp = goal.value.species;
  if (!box.value || !sp?.family || !sp.groupIds) return null;
  return prepareMatcher(box.value.mons, {
    familyIds: sp.family,
    groupIds: sp.groupIds,
    nature: nature.value ? NATURES.indexOf(nature.value) : null,
    alphaGoal: goal.value.alpha,
    gendered: gendered.value,
    guard: guard.value,
  });
});

const plan = computed(() => bestPlan(
  {
    ivs: goal.value.ivs,
    nature: !!nature.value,
    sex: gendered.value && goal.value.gender !== 'any' ? goal.value.gender : null,
    gendered: gendered.value,
  },
  prices.value,
  { species: speciesName.value, natureName: natureName.value, genderRate: genderRate.value },
  matcher.value,
));
const cost = computed(() => plan.value.cost);
const planUsedIn = computed(() => usedInMap(plan.value.tree.root));
const textCtx = computed(() => ({ species: speciesName.value, eggGroups: eggGroupText.value, natureName: natureName.value }));
const leafPrice = (n: TreeNode) => (!n.parents && !n.owned ? leafUnitPrice(n, prices.value) : undefined);



/* ---- proyectos (paso 6) ----------------------------------------------- */

const projects = ref<Project[]>(loadProjects());
const projectsSaveFailed = ref(false);
watch(projects, (list) => { projectsSaveFailed.value = !saveProjects(list); }, { deep: true });
const openProject = ref<string | null>(null);
const savedMsg = ref('');
const activeProjects = computed(() => projects.value.filter((p) => !p.finishedAt).length);

function saveProject() {
  const crossesCount = plan.value.tree.crosses.length;
  if (!crossesCount) return;
  const reservedCount = plan.value.tree.owned.length;
  const parts = [speciesName.value, `${goal.value.ivs.length}×31`];
  if (natureName.value) parts.push(natureName.value);
  if (goal.value.alpha) parts.push('alfa');
  const p: Project = {
    id: crypto.randomUUID(),
    name: parts.join(' '),
    createdAt: Date.now(),
    finishedAt: null,
    speciesId: goal.value.species?.id ?? null,
    speciesName: speciesName.value,
    natureName: natureName.value,
    eggGroups: eggGroupText.value,
    ivs: [...goal.value.ivs],
    total: cost.value.total,
    root: snapshot(plan.value.tree.root),
    done: [],
    goal: JSON.parse(JSON.stringify(goal.value)),
    boxAt: box.value?.importedAt,
  };
  projects.value = [p, ...projects.value];
  openProject.value = p.id;
  savedMsg.value = reservedCount ? `Guardado. Sus ${reservedCount} Pokémon de tu caja quedan apartados para él.` : 'Guardado en Proyectos.';
  window.setTimeout(() => { savedMsg.value = ''; }, 6000);
}

function updateProject(id: string, fn: (p: Project) => void) {
  const p = projects.value.find((x) => x.id === id);
  if (p) fn(p);
}
function toggleStep(id: string, step: number) {
  updateProject(id, (p) => {
    p.done = p.done.includes(step) ? p.done.filter((s) => s !== step) : [...p.done, step];
    const total = (function count(n: Project['root']): number {
      return n.parents ? 1 + count(n.parents[0]) + count(n.parents[1]) : 0;
    })(p.root);
    p.finishedAt = p.done.length >= total ? Date.now() : null;
  });
}
const renameProject = (id: string, name: string) => updateProject(id, (p) => { p.name = name; });
function removeProject(id: string) {
  projects.value = projects.value.filter((p) => p.id !== id);
  if (openProject.value === id) openProject.value = null;
}
function loadProjectGoal(p: Project) {
  const g = p.goal as Goal | null;
  if (g && typeof g === 'object' && Array.isArray(g.ivs)) {
    goal.value = { ...blank(), ...g };
    tab.value = 'plan';
  }
}

/* ---- recalcular proyectos con la caja nueva ----------------------------- */

interface Recalc {
  projectId: string;
  oldLeft: number;
  oldCost: number;
  newCrosses: number;
  newOwned: number;
  newCost: number;
  plan: PlanResult;
}
const recalc = ref<Recalc | null>(null);
const recalcBusy = ref<string | null>(null);
const recalcError = ref('');

/** Proyectos en curso armados con una caja anterior a la actual. */
const staleProjects = computed(() => {
  const at = box.value?.importedAt;
  if (!at) return [];
  return projects.value.filter((p) => !p.finishedAt && (p.boxAt ?? 0) < at);
});

/** Calcula el plan del proyecto con tu caja actual, sin tocar el guardado. */
async function computeRecalc(p: Project): Promise<Recalc | null> {
  const g = p.goal as Goal | null;
  if (!g?.species || !box.value) return null;
  const sp = { ...g.species };
  if (!sp.family || !sp.groupIds) {
    const data = await breedData({ ...(await getSpecies<SpeciesJson>(sp.id)), id: sp.id });
    sp.family = data.family;
    sp.groupIds = data.groupIds;
  }
  const nat = g.nature ? NATURE_BY_ID.get(g.nature) ?? null : null;
  const isGendered = (sp.genderRate ?? 4) > 0;
  const ctx = { species: sp.name, natureName: nat?.es ?? '', genderRate: sp.genderRate ?? 4 };
  // Sus propios Pokémon apartados vuelven a estar disponibles para él.
  const others = projects.value.filter((x) => x.id !== p.id);
  const matcherFor = prepareMatcher(box.value.mons, {
    familyIds: sp.family,
    groupIds: sp.groupIds,
    nature: nat ? NATURES.indexOf(nat) : null,
    alphaGoal: g.alpha,
    gendered: isGendered,
    guard: { ...guard.value, reserved: reservations(others) },
  });
  const result = bestPlan(
    { ivs: g.ivs, nature: !!nat, sex: isGendered && g.gender !== 'any' ? g.gender : null, gendered: isGendered },
    prices.value, ctx, matcherFor,
  );
  // Lo que falta del plan guardado, con los precios de hoy.
  const crosses = projectCrosses(p.root);
  const oldPerStep = computeCost({ root: p.root, crosses, leaves: [], owned: [], recios: {}, piedras: 0 }, prices.value, ctx).perStep;
  const left = pendingCrosses(p);
  return {
    projectId: p.id,
    oldLeft: left.length,
    oldCost: left.reduce((sum, c) => sum + (oldPerStep.get(c.step!) ?? 0), 0),
    newCrosses: result.tree.crosses.length,
    newOwned: result.tree.owned.length,
    newCost: result.cost.total,
    plan: result,
  };
}

async function startRecalc(p: Project) {
  recalcError.value = '';
  if (!box.value) {
    recalcError.value = 'Primero importa tu caja en Mi caja.';
    return;
  }
  recalcBusy.value = p.id;
  try {
    // Deja que se pinte el "Calculando…" antes del trabajo pesado.
    await new Promise((r) => setTimeout(r, 30));
    recalc.value = await computeRecalc(p);
    if (!recalc.value) recalcError.value = 'Este proyecto se guardó sin objetivo completo; no se puede recalcular.';
  } catch {
    recalcError.value = 'No se pudo recalcular el proyecto.';
  } finally {
    recalcBusy.value = null;
  }
}

const recalcProject = computed(() => projects.value.find((p) => p.id === recalc.value?.projectId) ?? null);

function applyRecalc() {
  const r = recalc.value;
  if (!r) return;
  updateProject(r.projectId, (p) => {
    p.root = snapshot(r.plan.tree.root);
    p.done = [];
    p.total = r.plan.cost.total;
    p.finishedAt = null;
    p.boxAt = box.value?.importedAt;
  });
  recalc.value = null;
}
function keepProject() {
  const r = recalc.value;
  if (r) updateProject(r.projectId, (p) => { p.boxAt = box.value?.importedAt; });
  recalc.value = null;
}
/** "Revisar" del aviso: abre el primer proyecto pendiente de revisar. */
function reviewStale() {
  const p = staleProjects.value[0];
  if (!p) return;
  openProject.value = p.id;
  void startRecalc(p);
}

/* ---- protegidos (paso 5) ---------------------------------------------- */

const GUARD_KEY = 'pokeapp.breeding.guard';
interface GuardStore { rules: GuardRules; locked: string[]; allowed: string[] }
function loadGuard(): GuardStore {
  try {
    const raw = JSON.parse(localStorage.getItem(GUARD_KEY) || 'null') as Partial<GuardStore> | null;
    return {
      rules: { ...DEFAULT_RULES, ...(raw?.rules ?? {}) },
      locked: Array.isArray(raw?.locked) ? raw!.locked.filter((k) => typeof k === 'string') : [],
      allowed: Array.isArray(raw?.allowed) ? raw!.allowed.filter((k) => typeof k === 'string') : [],
    };
  } catch {
    return { rules: { ...DEFAULT_RULES }, locked: [], allowed: [] };
  }
}
const guardStore = ref<GuardStore>(loadGuard());
watch(guardStore, (g) => {
  try { localStorage.setItem(GUARD_KEY, JSON.stringify(g)); } catch { /* sin almacenamiento */ }
}, { deep: true });
const guard = computed<Guard>(() => ({
  rules: guardStore.value.rules,
  locked: new Set(guardStore.value.locked),
  allowed: new Set(guardStore.value.allowed),
  reserved: reservations(projects.value),
}));
const rulesEdited = computed(() => (Object.keys(DEFAULT_RULES) as (keyof GuardRules)[]).some((k) => guardStore.value.rules[k] !== DEFAULT_RULES[k]));
const resetRules = () => { guardStore.value.rules = { ...DEFAULT_RULES }; };

/** Bloquear / desbloquear a mano. */
function toggleLock(key: string) {
  const g = guardStore.value;
  g.allowed = g.allowed.filter((k) => k !== key);
  g.locked = g.locked.includes(key) ? g.locked.filter((k) => k !== key) : [...g.locked, key];
}
/** Permitir uno que protege una regla (o quitar el permiso). */
function toggleAllow(key: string) {
  const g = guardStore.value;
  g.locked = g.locked.filter((k) => k !== key);
  g.allowed = g.allowed.includes(key) ? g.allowed.filter((k) => k !== key) : [...g.allowed, key];
}

const levelRules = [
  { v: 0, label: 'Usar todos' }, { v: 50, label: 'Desde Nv. 50' }, { v: 100, label: 'Nv. 100' },
] as const;
const thresholds = [
  { v: 4, label: '4×31' }, { v: 5, label: '5×31' }, { v: 6, label: '6×31' }, { v: 7, label: 'Ninguno' },
] as const;

const monByKey = computed(() => new Map((box.value?.mons ?? []).map((m) => [m.key, m])));
const usedKeys = computed(() => new Set(tree.value.owned.map((n) => n.owned!.key)));
const monTag = (m: BoxMon) => [m.perfect.length >= 4 ? `${m.perfect.length}×31` : '', m.shiny ? 'shiny' : '', m.alpha ? 'alfa' : ''].filter(Boolean).join(', ');
const valuableUsed = computed(() => [...usedKeys.value].map((k) => monByKey.value.get(k)!).filter((m) => m && isValuable(m)));

const guardQuery = ref('');
const guardFilter = ref<'protegidos' | 'usables' | 'plan'>('usables');
const guardShown = ref(40);
const guardList = computed(() => {
  const q = guardQuery.value.trim().toLocaleLowerCase('es');
  const rows = (box.value?.mons ?? []).map((m) => ({ mon: m, reason: protectedReason(m, goal.value.alpha, guard.value) }));
  return rows
    .filter((r) => (guardFilter.value === 'protegidos' ? !!r.reason : guardFilter.value === 'usables' ? !r.reason : usedKeys.value.has(r.mon.key)))
    .filter((r) => !q || `${r.mon.name} ${r.mon.speciesName}`.toLocaleLowerCase('es').includes(q))
    .sort((a, b) => b.mon.perfect.length - a.mon.perfect.length || a.mon.name.localeCompare(b.mon.name, 'es'));
});
watch([guardQuery, guardFilter], () => { guardShown.value = 40; });

/** Pokémon de tu caja que entran en el plan, con el paso en el que se usan. */
const usedInPlan = computed(() => {
  const stepOf = new Map<number, number>();
  for (const c of tree.value.crosses) for (const p of c.parents!) stepOf.set(p.id, c.step!);
  return tree.value.owned.map((n) => ({ node: n, step: stepOf.get(n.id) ?? null }));
});
/** Cifra corta para las casillas, como en el juego: "$813.5k", "$1.23M". */
function moneyShort(n: number) {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `$${(n / 1_000_000).toLocaleString('es-MX', { maximumFractionDigits: 2 })}M`;
  if (a >= 10_000) return `$${(n / 1_000).toLocaleString('es-MX', { maximumFractionDigits: 1 })}k`;
  return money(n);
}
const fmtDate = (ts: number | null) => (ts ? new Date(ts).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const groupLabel = { bases: 'Pokémon base', objetos: 'Objetos', guarderia: 'Guardería' } as const;
const costGroups = computed(() => (['bases', 'objetos', 'guarderia'] as const)
  .map((g) => ({ id: g, label: groupLabel[g], total: cost.value.byGroup[g], lines: cost.value.lines.filter((l) => l.group === g) }))
  .filter((g) => g.lines.length));
/** Precios que no aplican a esta especie u objetivo, para atenuarlos. */
const priceUnused = (k: keyof Prices) => {
  const r = genderRate.value;
  if (k === 'natureBase' || k === 'piedra') return !nature.value;
  if (k === 'male31') return !gendered.value;
  if (k === 'sex11') return r !== 4;
  if (k === 'sex31') return r !== 2 && r !== 6;
  if (k === 'sex71') return r !== 1 && r !== 7;
  return false;
};


</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Árbol de IVs" title="Crianza"
          description="Planifica una crianza aprovechando los Pokémon que ya tienes."
          :icon="eggOutline" tone="pink"
        />

        <nav class="tabs" role="tablist" aria-label="Secciones de crianza">
          <button type="button" role="tab" :aria-selected="tab === 'plan'" :class="{ on: tab === 'plan' }" @click="tab = 'plan'">
            <IonIcon :icon="optionsOutline" /> Planificar
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'cruces'" :class="{ on: tab === 'cruces' }" @click="tab = 'cruces'">
            <IonIcon :icon="gitNetworkOutline" /> Plan
            <em v-if="tree.crosses.length">{{ tree.crosses.length }}</em>
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'caja'" :class="{ on: tab === 'caja' }" @click="tab = 'caja'">
            <IonIcon :icon="fileTrayFullOutline" /> Mi caja
            <em v-if="box">{{ boxStats.total }}</em>
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'proyectos'" :class="{ on: tab === 'proyectos' }" @click="tab = 'proyectos'">
            <IonIcon :icon="bookmarkOutline" /> Proyectos
            <em v-if="activeProjects">{{ activeProjects }}</em>
          </button>
        </nav>

        <!-- ================= PLANIFICAR ================= -->
        <template v-if="tab === 'plan'">
          <section class="panel goal-h">
            <header class="panel-head">
              <h2>Objetivo</h2>
              <button class="ghost" type="button" @click="reset"><IonIcon :icon="refreshOutline" /> Reiniciar</button>
            </header>

            <div class="goal-cols">
              <div class="goal-col">
                <label class="pk-label">Especie</label>
                <button class="species" type="button" @click="openPicker">
                  <span class="mon">
                    <img v-if="goal.species && !spriteFailed" :src="sprite(goal.species.id)" alt="" @error="spriteFailed = true" />
                    <IonIcon v-else :icon="eggOutline" />
                  </span>
                  <span class="species-copy">
                    <template v-if="goal.species">
                      <strong>{{ goal.species.name }} <small>#{{ goal.species.id }}</small></strong>
                      <span>{{ eggGroupText }}</span>
                      <span>{{ genderText }}</span>
                    </template>
                    <template v-else>
                      <strong>Elige una especie</strong>
                      <span>Toca para buscarla</span>
                    </template>
                  </span>
                  <IonIcon class="chev" :icon="chevronDownOutline" />
                </button>

                <label class="pk-label top" for="nature">Naturaleza</label>
                <div class="select-wrap">
                  <select id="nature" v-model="goal.nature">
                    <option value="">Cualquiera</option>
                    <option v-for="n in NATURES" :key="n.id" :value="n.id">{{ n.es }} · {{ natureEffect(n) }}</option>
                  </select>
                  <IonIcon :icon="chevronDownOutline" />
                </div>

                <div class="bottom-block">
                <label class="pk-label top">Sexo</label>
                <div class="seg" role="radiogroup" aria-label="Sexo">
                  <button type="button" :class="{ on: goal.gender === 'any' }" @click="goal.gender = 'any'">Cualquiera</button>
                  <button type="button" :class="{ on: goal.gender === 'm' }" :disabled="!canMale" @click="goal.gender = 'm'">
                    <IonIcon :icon="maleOutline" /> Macho
                  </button>
                  <button type="button" :class="{ on: goal.gender === 'f' }" :disabled="!canFemale" @click="goal.gender = 'f'">
                    <IonIcon :icon="femaleOutline" /> Hembra
                  </button>
                </div>
                </div>
              </div>

              <div class="goal-col">
                <div class="field-head first">
                  <label class="pk-label">IVs perfectos</label>
                  <span class="count">{{ ivCount }}×31</span>
                </div>
                <div class="ivs" role="group" aria-label="IVs perfectos">
                  <button
                    v-for="s in STATS" :key="s.id" type="button"
                    class="iv" :class="{ on: hasIv(s.id), up: nature?.up === s.id, down: nature?.down === s.id }"
                    :aria-pressed="hasIv(s.id)" @click="toggleIv(s.id)"
                  >
                    <small>{{ s.label }}</small>
                    <strong>{{ hasIv(s.id) ? '31' : '—' }}</strong>
                    <i v-if="nature?.up === s.id">+</i><i v-else-if="nature?.down === s.id">−</i>
                  </button>
                </div>
                <div class="presets">
                  <button
                    v-for="p in PRESETS" :key="p.id" type="button"
                    :class="{ active: activePreset === p.id }" :title="p.hint" @click="applyPreset(p.stats)"
                  ><strong>{{ p.label }}</strong><small>{{ p.short }}</small></button>
                </div>
                <button class="switch bottom-block" type="button" :aria-pressed="goal.alpha" @click="goal.alpha = !goal.alpha">
                  <span><strong>Alfa</strong><small>Todos los padres tienen que ser alfa</small></span>
                  <i :class="{ active: goal.alpha }"><b /></i>
                </button>
              </div>
            </div>

            <p v-if="breedNote" class="note" :class="{ bad: breedNote.bad }"><IonIcon :icon="warningOutline" /> {{ breedNote.text }}</p>
            <p v-if="natureClash" class="note">
              <IonIcon :icon="warningOutline" /> {{ nature!.es }} baja {{ statShort(nature!.down) }}, que pediste en 31.
            </p>
          </section>

          <section class="panel summary result-h">
            <div class="res-top">
              <h2>{{ goal.species?.name ?? 'Pokémon' }} <span>{{ goalTitle }}<template v-if="goal.gender !== 'any'"> · {{ goal.gender === 'm' ? '♂' : '♀' }}</template><template v-if="goal.alpha"> · alfa</template></span></h2>
              <p v-if="tree.owned.length" class="saving">
                <IonIcon :icon="checkmarkCircleOutline" /> Tu caja te ahorra <strong>{{ money(plan.baseline.total - cost.total) }}</strong>
              </p>
            </div>

            <div class="res-row">
              <div class="cost-big">
                <span>Coste estimado</span>
                <strong>{{ money(cost.total) }}</strong>
              </div>
              <div class="metric"><strong>{{ tree.leaves.length }}</strong><span>A conseguir</span></div>
              <div class="metric"><strong>{{ tree.crosses.length }}</strong><span>Cruces</span></div>
              <div class="metric mine"><strong>{{ tree.owned.length }}</strong><span>De tu caja</span></div>
              <button
                class="save-btn" type="button" :class="{ done: !!savedMsg }" :disabled="!tree.crosses.length && !savedMsg"
                @click="savedMsg ? (tab = 'proyectos') : saveProject()"
              >
                <span class="save-ico"><IonIcon :icon="savedMsg ? checkmarkOutline : saveOutline" /></span>
                <span class="save-copy">
                  <strong>{{ savedMsg ? 'Guardado' : 'Guardar proyecto' }}</strong>
                  <small v-if="savedMsg">Ver en Proyectos</small>
                  <small v-else-if="tree.crosses.length">{{ tree.crosses.length }} cruces<template v-if="tree.owned.length"> · {{ tree.owned.length }} tuyos</template></small>
                  <small v-else>Nada que criar</small>
                </span>
                <IonIcon class="save-go" :icon="chevronForwardOutline" />
              </button>
            </div>

            <p v-for="v in valuableUsed" :key="v.key" class="note bad">
              <IonIcon :icon="warningOutline" />
              <span>Gasta a <strong>{{ v.name }}</strong> ({{ monTag(v) }}). <button class="link" type="button" @click="toggleLock(v.key)">No usarlo</button></span>
            </p>
            <p v-if="!box" class="note">
              <IonIcon :icon="cloudUploadOutline" />
              <span>Importa tu caja para aprovechar los Pokémon que ya tienes. <button class="link" type="button" @click="tab = 'caja'">Ir a Mi caja</button></span>
            </p>
            <p v-else-if="speciesDataState === 'loading'" class="note"><IonSpinner name="dots" /> Buscando compatibles en tu caja…</p>
            <p v-else-if="speciesDataState === 'error'" class="note bad">
              <IonIcon :icon="warningOutline" /> No se pudo consultar PokéAPI.
              <button class="link" type="button" @click="speciesDataState = 'idle'; ensureBreedData()">Reintentar</button>
            </p>
          </section>
        </template>

        <!-- ================= PLAN ================= -->
        <template v-else-if="tab === 'cruces'">
          <section class="panel plan">
            <header class="panel-head">
              <h2>Plan</h2>
              <span class="head-count">{{ goal.species?.name ?? 'Pokémon' }} · {{ goalTitle }} · {{ money(cost.total) }}</span>
              <div class="seg view-seg" role="tablist" aria-label="Vista del plan">
                <button type="button" role="tab" :aria-selected="view === 'pasos'" :class="{ on: view === 'pasos' }" @click="view = 'pasos'">
                  <IonIcon :icon="listOutline" /> Pasos
                </button>
                <button type="button" role="tab" :aria-selected="view === 'arbol'" :class="{ on: view === 'arbol' }" @click="view = 'arbol'">
                  <IonIcon :icon="gitNetworkOutline" /> Árbol
                </button>
                <button type="button" role="tab" :aria-selected="view === 'compras'" :class="{ on: view === 'compras' }" @click="view = 'compras'">
                  <IonIcon :icon="pricetagOutline" /> Compras
                </button>
              </div>
            </header>

            <div v-if="!tree.crosses.length" class="empty-plan">
              <IonIcon :icon="eggOutline" />
              <p v-if="!ivCount && !nature">Sin IVs ni naturaleza que pedir: cualquier {{ speciesName }} sirve.</p>
              <p v-else>Con un solo requisito no hace falta criar: consigue un {{ speciesName }} que ya lo tenga.</p>
            </div>

            <template v-else>
              <p v-if="sexNote" class="note"><IonIcon :icon="warningOutline" /> {{ sexNote }}</p>

              <ol v-if="view === 'pasos'" class="steps">
                <li v-for="c in tree.crosses" :key="c.id" class="cross" :class="{ final: c.depth === 0 }">
                  <div class="cross-head">
                    <strong>{{ c.depth === 0 ? 'Cruce final' : `Paso ${c.step}` }}</strong>
                    <small>{{ c.ivs.length }}×31{{ c.nature ? ` · ${natureName}` : '' }}</small>
                    <span class="step-cost">{{ money(cost.perStep.get(c.step!) ?? 0) }}</span>
                  </div>
                  <p class="instr">{{ describeCross(c, textCtx) }}</p>
                  <div class="cross-row">
                    <BreedNode :node="c.parents![0]" :role="roleOf(c.parents![0], 0)" :price="leafPrice(c.parents![0])" :species="speciesName" :nature-name="natureName" :egg-groups="eggGroupText" />
                    <span class="op"><IonIcon :icon="addOutline" /></span>
                    <BreedNode :node="c.parents![1]" :role="roleOf(c.parents![1], 1)" :price="leafPrice(c.parents![1])" :species="speciesName" :nature-name="natureName" :egg-groups="eggGroupText" />
                    <span class="op"><IonIcon :icon="arrowForwardOutline" /></span>
                    <BreedNode :node="c" role="Resultado" :used-in="planUsedIn.get(c.id)" :species="speciesName" :nature-name="natureName" :egg-groups="eggGroupText" :show-held="false" />
                  </div>
                </li>
              </ol>

              <div v-else-if="view === 'arbol'" class="tree-scroll">
                <BreedTree :node="tree.root" :species="speciesName" :nature-name="natureName" :egg-groups="eggGroupText" />
              </div>

              <div v-else class="shop-list">
                <div class="shop-top">
                  <span>Total <strong>{{ money(cost.total) }}</strong></span>
                  <button class="ghost" type="button" @click="pricesOpen = true"><IonIcon :icon="settingsOutline" /> Precios</button>
                </div>
                <p v-if="goal.alpha" class="note"><IonIcon :icon="sparklesOutline" /> Pon en Precios lo que cuestan las bases alfa.</p>
                <div v-for="g in costGroups" :key="g.id" class="shop-group">
                  <div class="shop-group-head"><span>{{ g.label }}</span><span>{{ money(g.total) }}</span></div>
                  <div v-for="l in g.lines" :key="l.key" class="shop-line">
                    <span class="qty">{{ l.qty }}×</span>
                    <span class="what"><strong>{{ l.label }}</strong><small>{{ l.detail }} · {{ money(l.unit) }} c/u</small></span>
                    <span class="sum">{{ money(l.total) }}</span>
                  </div>
                </div>

                <div v-if="usedInPlan.length" class="shop-group">
                  <div class="shop-group-head"><span>De tu caja (no se compran)</span><span>{{ usedInPlan.length }}</span></div>
                  <div v-for="u in usedInPlan" :key="u.node.id" class="used-line">
                    <span class="used-sex" :class="u.node.sex">{{ u.node.sex === 'f' ? '♀' : u.node.sex === 'm' ? '♂' : '·' }}</span>
                    <span class="what"><strong>{{ u.node.owned!.label }}</strong><small>{{ u.node.owned!.where }}</small></span>
                    <span class="pips-mini">
                      <span v-for="st in STATS" :key="st.id" :class="{ on: u.node.ivs.includes(st.id) }">{{ st.short }}</span>
                      <span v-if="u.node.nature" class="nat">{{ natureName }}</span>
                    </span>
                    <em class="used-step">{{ u.step ? `Paso ${u.step}` : '' }}</em>
                    <button class="lock-btn" type="button" title="No usar este Pokémon" :aria-label="`No usar ${u.node.owned!.label}`" @click="toggleLock(u.node.owned!.key)">
                      <IonIcon :icon="lockClosedOutline" />
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </section>
        </template>

        <!-- ================= MI CAJA ================= -->
        <template v-else-if="tab === 'caja'">
          <input ref="fileInput" class="hidden-input" type="file" accept=".zip,.json,application/zip,application/json" @change="importFile(($event.target as HTMLInputElement).files?.[0])" />

          <section class="panel">
            <header class="panel-head">
              <h2>Tu caja</h2>
              <template v-if="box">
                <button class="ghost" type="button" @click="fileInput?.click()"><IonIcon :icon="cloudUploadOutline" /> Actualizar</button>
                <button class="ghost icon-only" type="button" aria-label="Borrar caja" @click="clearBox"><IonIcon :icon="trashOutline" /></button>
              </template>
            </header>

            <template v-if="!box">
              <button
                type="button" class="drop" :class="{ over: dragging }"
                @click="fileInput?.click()" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop"
              >
                <IonIcon :icon="cloudUploadOutline" />
                <strong>{{ importing ? 'Leyendo…' : 'Suelta aquí tu dump.zip' }}</strong>
                <span>o toca para elegirlo</span>
              </button>
              <ol class="how">
                <li>En PokeMMO: Ajustes › Utilidades › Exportar recursos modificables.</li>
                <li>Marca solo <strong>Pokémon Poseído</strong>.</li>
                <li>El archivo queda en la carpeta de PokeMMO: <code>dump\resources\dump.zip</code>.</li>
              </ol>
            </template>
            <template v-else>
              <div class="totals">
                <span><strong>{{ boxStats.total }}</strong> Pokémon</span>
                <span><strong>{{ boxStats.usable }}</strong> usables</span>
                <span><strong>{{ boxStats.one }}</strong> con 1×31</span>
                <span><strong>{{ boxStats.multi }}</strong> con 2–4×31</span>
                <span><strong>{{ boxStats.ditto }}</strong> Ditto</span>
              </div>
              <p class="fine">Exportación del {{ fmtDate(box.fileDate ?? box.importedAt) }} · importada {{ fmtDate(box.importedAt) }}</p>
            </template>
            <div v-if="importResult" class="import-ok" role="status">
              <IonIcon :icon="checkmarkCircleOutline" />
              <div>
                <strong>Caja importada: {{ importResult.total }} Pokémon</strong>
                <span>{{ importResult.first ? 'Ya puedes usarla en Planificar.' : 'Se actualizó con tu exportación más reciente.' }}</span>
                <div v-if="!importResult.first" class="import-chips">
                  <em class="add">+{{ importResult.added }} nuevos</em>
                  <em class="rem">−{{ importResult.removed }} ya no están</em>
                  <em>{{ importResult.same }} sin cambios</em>
                </div>
              </div>
              <button type="button" class="ghost icon-only" aria-label="Cerrar aviso" @click="importResult = null"><IonIcon :icon="closeOutline" /></button>
            </div>
            <p v-if="boxError" class="note bad"><IonIcon :icon="warningOutline" /> {{ boxError }}</p>
            <p v-if="boxSaveWarning" class="note"><IonIcon :icon="warningOutline" /> No cupo en el almacenamiento: habrá que importarla otra vez al reabrir la app.</p>
          </section>

          <template v-if="box">
            <section class="panel">
              <header class="panel-head">
                <h2>Qué no usar</h2>
                <span class="head-count">{{ boxStats.protected }} de {{ boxStats.total }} apartados</span>
                <button v-if="rulesEdited" class="ghost" type="button" @click="resetRules"><IonIcon :icon="refreshOutline" /> Restablecer</button>
              </header>

              <div class="rules">
                <button class="switch" type="button" :aria-pressed="guardStore.rules.team" @click="guardStore.rules.team = !guardStore.rules.team">
                  <span><strong>Equipo y cajas de combate</strong><small>Lo que llevas encima</small></span>
                  <i :class="{ active: guardStore.rules.team }"><b /></i>
                </button>
                <button class="switch" type="button" :aria-pressed="guardStore.rules.shiny" @click="guardStore.rules.shiny = !guardStore.rules.shiny">
                  <span><strong>Shinies</strong><small>No se usan para criar</small></span>
                  <i :class="{ active: guardStore.rules.shiny }"><b /></i>
                </button>
                <button class="switch" type="button" :aria-pressed="guardStore.rules.alpha" :disabled="goal.alpha" @click="guardStore.rules.alpha = !guardStore.rules.alpha">
                  <span><strong>Alfas</strong><small>{{ goal.alpha ? 'Tu objetivo es alfa: se usan' : 'Se guardan para crías alfa' }}</small></span>
                  <i :class="{ active: guardStore.rules.alpha && !goal.alpha }"><b /></i>
                </button>
                <button class="switch" type="button" :aria-pressed="guardStore.rules.ditto" @click="guardStore.rules.ditto = !guardStore.rules.ditto">
                  <span><strong>Ditto</strong><small>No usar ninguno de tus Ditto</small></span>
                  <i :class="{ active: guardStore.rules.ditto }"><b /></i>
                </button>
                <button class="switch" type="button" :aria-pressed="guardStore.rules.noWaste" @click="guardStore.rules.noWaste = !guardStore.rules.noWaste">
                  <span><strong>Sin desperdiciar IVs</strong><small>No gastar un 3×31 donde basta un 1×31</small></span>
                  <i :class="{ active: guardStore.rules.noWaste }"><b /></i>
                </button>
                <div class="rule-seg">
                  <span><strong>Nivel</strong><small>Los entrenados no se tocan</small></span>
                  <div class="seg">
                    <button v-for="l in levelRules" :key="l.v" type="button" :class="{ on: guardStore.rules.level === l.v }" @click="guardStore.rules.level = l.v">{{ l.label }}</button>
                  </div>
                </div>
                <div class="rule-seg">
                  <span><strong>Terminados</strong><small>Desde cuántos 31 no se tocan</small></span>
                  <div class="seg four">
                    <button v-for="t in thresholds" :key="t.v" type="button" :class="{ on: guardStore.rules.minPerfect === t.v }" @click="guardStore.rules.minPerfect = t.v">{{ t.label }}</button>
                  </div>
                </div>
              </div>
            </section>

            <section class="panel">
              <header class="panel-head"><h2>Tus Pokémon</h2></header>
              <div class="guard-tools">
                <label class="search small">
                  <IonIcon :icon="searchOutline" />
                  <input v-model="guardQuery" type="search" placeholder="Buscar por nombre…" />
                </label>
                <div class="seg">
                  <button type="button" :class="{ on: guardFilter === 'usables' }" @click="guardFilter = 'usables'">Usables</button>
                  <button type="button" :class="{ on: guardFilter === 'protegidos' }" @click="guardFilter = 'protegidos'">Apartados</button>
                  <button type="button" :class="{ on: guardFilter === 'plan' }" @click="guardFilter = 'plan'">En el plan</button>
                </div>
              </div>

              <div class="mon-list">
                <div v-for="r in guardList.slice(0, guardShown)" :key="r.mon.key" class="mon-row" :class="{ prot: !!r.reason, inplan: usedKeys.has(r.mon.key) }">
                  <span class="used-sex" :class="r.mon.sex">{{ r.mon.sex === 'f' ? '♀' : r.mon.sex === 'm' ? '♂' : '·' }}</span>
                  <span class="what">
                    <strong>{{ r.mon.name }}<small v-if="r.mon.name !== r.mon.speciesName"> · {{ r.mon.speciesName }}</small></strong>
                    <small>
                      {{ r.mon.where }} · Nv. {{ r.mon.level }}<template v-if="r.mon.nature !== null"> · {{ NATURES[r.mon.nature].es }}</template>
                      <template v-if="r.mon.alpha"> · alfa</template><template v-if="r.mon.shiny"> · shiny</template>
                    </small>
                  </span>
                  <span class="pips-mini">
                    <span v-for="(st, i) in STATS" :key="st.id" :class="{ on: r.mon.ivs[i] === 31 }">{{ r.mon.ivsHidden ? '?' : r.mon.ivs[i] }}</span>
                  </span>
                  <em class="reason">{{ r.reason ?? (usedKeys.has(r.mon.key) ? 'En el plan' : (guardStore.allowed.includes(r.mon.key) ? 'Permitido' : '')) }}</em>
                  <button
                    v-if="r.reason === 'IVs ocultos' || r.reason?.startsWith('Reservado')" class="lock-btn" type="button" disabled
                    :title="r.reason === 'IVs ocultos' ? 'Sin IVs visibles no se puede usar' : 'Lo usa un proyecto en curso'"
                  ><IonIcon :icon="r.reason === 'IVs ocultos' ? lockClosedOutline : bookmarkOutline" /></button>
                  <button
                    v-else-if="r.reason && r.reason !== 'Bloqueado por ti'" class="lock-btn allow" type="button"
                    :title="`Permitir usar a ${r.mon.name}`" :aria-label="`Permitir ${r.mon.name}`" @click="toggleAllow(r.mon.key)"
                  ><IonIcon :icon="lockOpenOutline" /></button>
                  <button
                    v-else class="lock-btn" :class="{ active: r.reason === 'Bloqueado por ti' }" type="button"
                    :title="r.reason ? 'Volver a usar' : 'No usar'" :aria-label="`${r.reason ? 'Volver a usar' : 'No usar'} ${r.mon.name}`"
                    @click="guardStore.allowed.includes(r.mon.key) ? toggleAllow(r.mon.key) : toggleLock(r.mon.key)"
                  ><IonIcon :icon="r.reason ? lockOpenOutline : lockClosedOutline" /></button>
                </div>
                <p v-if="!guardList.length" class="state">Nada por aquí.</p>
                <button v-if="guardList.length > guardShown" class="ghost more" type="button" @click="guardShown += 60">
                  Ver más ({{ guardList.length - guardShown }})
                </button>
              </div>
            </section>
          </template>
        </template>

        <!-- ================= PROYECTOS ================= -->
        <template v-else>
          <section class="panel">
            <header class="panel-head">
              <h2>Proyectos</h2>
              <span v-if="projects.length" class="head-count">{{ activeProjects }} en curso · {{ projects.length - activeProjects }} terminados</span>
            </header>
            <div v-if="!projects.length" class="empty-plan">
              <IonIcon :icon="bookmarkOutline" />
              <p>Todavía no has guardado ninguno. Arma un plan y pulsa <strong>Guardar proyecto</strong> para ir marcando cada cruce.</p>
              <button class="ghost" type="button" @click="tab = 'plan'">Ir a Planificar</button>
            </div>
            <p v-if="projectsSaveFailed" class="note bad"><IonIcon :icon="warningOutline" /> No se pudieron guardar los proyectos en este dispositivo.</p>

            <div v-if="staleProjects.length && !recalc" class="stale">
              <IonIcon :icon="refreshOutline" />
              <span>Tu caja cambió. <strong>{{ staleProjects.length === 1 ? '1 proyecto' : `${staleProjects.length} proyectos` }}</strong> se {{ staleProjects.length === 1 ? 'puede' : 'pueden' }} revisar con tus Pokémon nuevos.</span>
              <button type="button" :disabled="!!recalcBusy" @click="reviewStale">{{ recalcBusy ? 'Calculando…' : 'Revisar' }}</button>
            </div>
            <p v-if="recalcError" class="note bad"><IonIcon :icon="warningOutline" /> {{ recalcError }}</p>

            <div v-if="recalc && recalcProject" class="recalc">
              <strong class="recalc-title">{{ recalcProject.name }}</strong>
              <small>Progreso actual: {{ recalcProject.done.length }} de {{ recalcProject.done.length + recalc.oldLeft }} cruces hechos</small>
              <div class="recalc-cmp">
                <div>
                  <p>Plan guardado</p>
                  <b>Faltan {{ recalc.oldLeft }} cruces</b>
                  <span>{{ money(recalc.oldCost) }} por gastar</span>
                </div>
                <div class="new">
                  <p>Con tu caja nueva</p>
                  <b>{{ recalc.newCrosses }} cruces</b>
                  <span>{{ money(recalc.newCost) }} · usa {{ recalc.newOwned }} tuyos</span>
                </div>
              </div>
              <p v-if="recalc.newCost < recalc.oldCost || recalc.newCrosses < recalc.oldLeft" class="recalc-save">
                Ahorras {{ Math.max(0, recalc.oldLeft - recalc.newCrosses) }} cruces y {{ money(Math.max(0, recalc.oldCost - recalc.newCost)) }}
              </p>
              <p v-else class="recalc-same">Tu plan guardado ya es igual o mejor. Puedes dejarlo como está.</p>
              <div class="recalc-actions">
                <button type="button" class="keep" @click="keepProject">Dejar como está</button>
                <button type="button" class="use" @click="applyRecalc">Usar plan nuevo</button>
              </div>
              <small class="recalc-note">El plan nuevo empieza sin pasos marcados: lo que ya criaste está en tu caja y él lo aprovecha.</small>
            </div>

            <div class="proj-list">
              <BreedProject
                v-for="p in projects" :key="p.id" :project="p" :open="openProject === p.id"
                @toggle-open="openProject = openProject === p.id ? null : p.id"
                @toggle-step="(step) => toggleStep(p.id, step)"
                @rename="(name) => renameProject(p.id, name)"
                @remove="removeProject(p.id)"
                @load="loadProjectGoal(p)"
                :busy="recalcBusy === p.id"
                :prices="prices"
                @recalc="startRecalc(p)"
              />
            </div>
          </section>
        </template>
      </div>

      <!-- Precios -->
      <IonModal :is-open="pricesOpen" :initial-breakpoint="0.9" :breakpoints="[0, 0.9]" @did-dismiss="pricesOpen = false">
        <section class="picker prices-sheet">
          <header>
            <div><small>Compras</small><h3>Precios</h3></div>
            <button type="button" aria-label="Cerrar" @click="pricesOpen = false"><IonIcon :icon="closeOutline" /></button>
          </header>
          <div class="prices">
            <label v-for="f in PRICE_FIELDS" :key="f.key" class="price" :class="{ unused: priceUnused(f.key) }">
              <span><strong>{{ f.label }}</strong><small>{{ f.hint }}</small></span>
              <span class="money-in">
                <b>$</b>
                <input
                  type="text" inputmode="numeric" :value="prices[f.key].toLocaleString('es-MX')"
                  :aria-label="f.label" @change="setPrice(f.key, $event)"
                />
              </span>
            </label>
          </div>
          <div class="prices-foot">
            <span>Mira el GTL antes de comprar.</span>
            <button v-if="pricesEdited" class="ghost" type="button" @click="resetPrices"><IonIcon :icon="refreshOutline" /> Restablecer</button>
          </div>
        </section>
      </IonModal>

      <!-- Especie -->
      <IonModal :is-open="pickerOpen" @did-dismiss="pickerOpen = false">
        <section class="picker">
          <header>
            <div><small>Objetivo</small><h3>Elige una especie</h3></div>
            <button type="button" aria-label="Cerrar" @click="pickerOpen = false"><IonIcon :icon="closeOutline" /></button>
          </header>
          <label class="search">
            <IonIcon :icon="searchOutline" />
            <input v-model="query" type="search" placeholder="Nombre en inglés o número…" />
          </label>
          <div v-if="dexState === 'loading'" class="state"><IonSpinner name="crescent" /> Cargando Pokédex…</div>
          <div v-else-if="dexState === 'error'" class="state">
            No se pudo conectar con PokéAPI. <button type="button" @click="dexState = 'idle'; loadDex()">Reintentar</button>
          </div>
          <div v-else class="list">
            <button
              v-for="p in results" :key="p.id" type="button"
              :class="{ selected: goal.species?.id === p.id }" :disabled="picking !== null" @click="pick(p)"
            >
              <img :src="sprite(p.id)" alt="" loading="lazy" @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
              <span><strong>{{ pretty(p.name) }}</strong><small>#{{ p.id }}</small></span>
              <IonSpinner v-if="picking === p.id" name="dots" />
              <IonIcon v-else-if="goal.species?.id === p.id" class="check" :icon="checkmarkOutline" />
            </button>
            <p v-if="!results.length" class="state">Sin resultados.</p>
          </div>
        </section>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.layout { display: grid; gap: 14px; }
@media (min-width: 900px) {
  .layout { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); align-items: start; }
  .side { position: sticky; top: 12px; }
}
.side { display: grid; gap: 14px; }

.panel {
  padding: 16px;
  border: 1px solid var(--pk-line);
  border-radius: var(--pk-radius);
  background: linear-gradient(145deg, color-mix(in srgb, var(--pk-surface) 94%, white), var(--pk-surface));
  box-shadow: 0 10px 28px rgba(0,0,0,.13), inset 0 1px rgba(255,255,255,.025);
}
.panel-head { display: flex; align-items: center; gap: 11px; margin-bottom: 14px; }
.panel-head small { color: #f27fb8; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.panel-head h2 { margin: 1px 0 0; font-size: 20px; }
.ghost {
  display: inline-flex; align-items: center; gap: 5px; margin-left: auto; min-height: 36px; padding: 0 11px;
  border: 1px solid var(--pk-line); border-radius: 11px; color: var(--pk-dim); background: var(--pk-surface-2);
  font: inherit; font-size: 12px; cursor: pointer;
}

.species {
  display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px; text-align: left; font: inherit;
  color: var(--pk-text); cursor: pointer; border: 1px solid var(--pk-line); border-radius: 15px; background: var(--pk-surface-2);
}
.mon {
  display: grid; place-items: center; width: 64px; height: 64px; flex: none; border-radius: 16px;
  color: var(--pk-faint); font-size: 26px;
  background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.12), transparent 50%), var(--pk-surface-3);
}
.mon img { width: 100%; height: 100%; image-rendering: pixelated; }
.species-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 2px; }
.species-copy strong { font-size: 16px; }
.species-copy strong small { color: var(--pk-faint); font-size: 11px; font-weight: 600; }
.species-copy span { color: var(--pk-dim); font-size: 12px; }
.chev { color: var(--pk-faint); font-size: 18px; }

.note {
  display: flex; gap: 7px; margin: 9px 0 0; padding: 8px 10px; border-radius: 11px;
  color: var(--pk-dim); font-size: 12px; line-height: 1.4; background: color-mix(in srgb, var(--pk-warn) 10%, var(--pk-surface-2));
}
.note ion-icon { flex: none; margin-top: 1px; color: var(--pk-warn); }
.note.bad { background: color-mix(in srgb, var(--pk-danger) 12%, var(--pk-surface-2)); }
.note.bad ion-icon { color: var(--pk-danger); }

.field-head { display: flex; align-items: baseline; justify-content: space-between; margin-top: 18px; }
.count { color: #f27fb8; font-size: 13px; font-weight: 800; font-variant-numeric: tabular-nums; }
.ivs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; margin-top: 6px; }
.iv {
  position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 62px;
  padding: 9px 10px; text-align: left; font: inherit; cursor: pointer; color: var(--pk-faint);
  border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2);
  transition: background .15s, border-color .15s, transform .1s;
}
.iv:active { transform: scale(.97); }
.iv small { font-size: 10.5px; font-weight: 700; }
.iv strong { font-size: 21px; line-height: 1; font-variant-numeric: tabular-nums; }
.iv.on { color: var(--pk-text); border-color: color-mix(in srgb, #f27fb8 60%, var(--pk-line)); background: color-mix(in srgb, #f27fb8 16%, var(--pk-surface-2)); }
.iv.on strong { color: #ff9fcd; }
.iv i { position: absolute; top: 7px; right: 9px; font-style: normal; font-size: 15px; font-weight: 800; }
.iv.up i { color: var(--pk-ok); }
.iv.down i { color: var(--pk-danger); }

.presets { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.presets button {
  min-height: 34px; padding: 0 10px; border: 1px solid var(--pk-line); border-radius: 99px;
  color: var(--pk-dim); background: var(--pk-surface); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer;
}
.presets button small { margin-left: 3px; color: var(--pk-faint); font-size: 10px; font-weight: 500; }
.presets button.active { color: #2a0a1c; border-color: transparent; background: #f27fb8; }
.presets button.active small { color: #5a2343; }

.pk-label.top { display: block; margin-top: 18px; }
.select-wrap { position: relative; }
.select-wrap select {
  width: 100%; min-height: 46px; padding: 0 38px 0 12px; appearance: none; font: inherit; font-size: 14px; font-weight: 600;
  color: var(--pk-text); border: 1px solid var(--pk-line); border-radius: 12px; background: var(--pk-surface-2);
}
.select-wrap ion-icon { position: absolute; top: 50%; right: 12px; transform: translateY(-50%); color: var(--pk-faint); pointer-events: none; }

.seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.seg button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 38px;
  border: 0; border-radius: 9px; color: var(--pk-dim); background: transparent; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
}
.seg button.on { color: var(--pk-text); background: var(--pk-surface-3); box-shadow: 0 3px 9px rgba(0,0,0,.18); }
.seg button:disabled { opacity: .35; cursor: not-allowed; }

.switch {
  display: flex; align-items: center; gap: 12px; width: 100%; margin-top: 14px; padding: 11px 12px; text-align: left;
  font: inherit; color: var(--pk-text); cursor: pointer; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2);
}
.switch > span { display: flex; flex: 1; flex-direction: column; }
.switch strong { font-size: 13px; }
.switch small { color: var(--pk-faint); font-size: 11px; }
.switch i { display: flex; width: 40px; height: 23px; padding: 3px; border-radius: 99px; background: var(--pk-surface-3); transition: background .2s; }
.switch i b { width: 17px; height: 17px; border-radius: 50%; background: var(--pk-text); transition: transform .2s; }
.switch i.active { background: #f27fb8; }
.switch i.active b { transform: translateX(17px); }

.kicker { color: #f27fb8; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.summary h2 { margin: 3px 0 0; font-size: 22px; line-height: 1.2; }
.summary h2 span { display: block; color: #ff9fcd; font-size: 15px; }
.tags { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0 0; min-height: 4px; }
.tags span { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 99px; color: var(--pk-dim); background: var(--pk-surface-2); font-size: 11px; }
.metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
.metrics div { display: flex; flex-direction: column; padding: 11px 12px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.metrics strong { font-size: 26px; line-height: 1.05; font-variant-numeric: tabular-nums; }
.metrics span { color: var(--pk-faint); font-size: 11px; }

.fine { margin: 12px 0 0; color: var(--pk-faint); font-size: 11px; line-height: 1.45; }


.picker { display: flex; height: 100%; flex-direction: column; padding: 18px 16px calc(14px + env(safe-area-inset-bottom)); color: var(--pk-text); background: var(--pk-bg); }
.picker header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.picker header small { color: #f27fb8; font-size: 9px; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; }
.picker header h3 { margin: 2px 0 0; font-size: 20px; }
.picker header button { display: grid; place-items: center; width: 38px; height: 38px; border: 1px solid var(--pk-line); border-radius: 11px; color: var(--pk-text); background: var(--pk-surface-2); cursor: pointer; }
.search { display: flex; align-items: center; gap: 9px; min-height: 46px; padding: 0 11px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface); }
.search ion-icon { color: var(--pk-faint); font-size: 18px; }
.search input { min-width: 0; height: 44px; flex: 1; border: 0; outline: 0; color: var(--pk-text); background: transparent; font: inherit; font-size: 16px; }
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 7px; margin-top: 12px; overflow-y: auto; }
.list button {
  display: flex; align-items: center; gap: 8px; min-height: 54px; padding: 4px 9px 4px 4px; text-align: left; font: inherit;
  color: var(--pk-text); cursor: pointer; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface);
}
.list button.selected { border-color: #f27fb8; background: color-mix(in srgb, #f27fb8 12%, var(--pk-surface)); }
.list img { width: 46px; height: 46px; flex: none; image-rendering: pixelated; }
.list span { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.list strong { overflow: hidden; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.list small { color: var(--pk-faint); font-size: 10.5px; }
.check { padding: 3px; border-radius: 50%; color: #2a0a1c; background: #f27fb8; font-size: 14px; }
.state { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 30px 0; color: var(--pk-dim); font-size: 13px; }
.state button { padding: 6px 10px; border: 1px solid var(--pk-line); border-radius: 9px; color: var(--pk-text); background: var(--pk-surface-2); font: inherit; cursor: pointer; }

.plan { margin-top: 14px; }
.view-seg { margin-left: auto; width: 210px; grid-template-columns: 1fr 1fr; }
.view-seg button { min-height: 34px; }
.empty-plan { display: flex; align-items: center; gap: 10px; padding: 14px; border: 1px dashed var(--pk-line); border-radius: 13px; color: var(--pk-dim); font-size: 13px; }
.empty-plan ion-icon { flex: none; color: #f27fb8; font-size: 22px; }
.empty-plan p { margin: 0; }
.totals { display: flex; flex-wrap: wrap; gap: 6px; }
.totals span { padding: 6px 10px; border-radius: 10px; color: var(--pk-dim); background: var(--pk-surface-2); font-size: 12px; }
.totals strong { color: var(--pk-text); font-size: 15px; font-variant-numeric: tabular-nums; }
.items { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.items span { padding: 3px 8px; border: 1px solid var(--pk-line); border-radius: 99px; color: var(--pk-dim); font-size: 11px; }
.items small { color: var(--pk-faint); font-size: 9.5px; }
.steps { display: grid; gap: 10px; margin: 14px 0 0; padding: 0; list-style: none; }
.cross { padding: 10px; border: 1px solid var(--pk-line); border-radius: 15px; background: var(--pk-surface); }
.cross.final { border-color: #f27fb8; }
.cross-head { display: flex; align-items: baseline; gap: 8px; margin: 0 2px 8px; }
.cross-head strong { font-size: 13px; }
.cross-head small { color: var(--pk-faint); font-size: 11px; }
.cross-row { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: 6px; }
.op { display: grid; place-items: center; color: var(--pk-faint); font-size: 16px; }
@media (max-width: 720px) {
  .cross-row { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
  .cross-row .op:first-of-type { display: none; }
  .cross-row .op:last-of-type { grid-column: 1 / -1; transform: rotate(90deg); height: 18px; }
  .cross-row > :last-child { grid-column: 1 / -1; }
}
.tree-scroll { max-height: 72vh; margin-top: 14px; padding: 6px 2px 10px; overflow: auto; overscroll-behavior: contain; }

.cost-big { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 8px; padding: 11px 12px; border-radius: 13px; background: color-mix(in srgb, var(--pk-gold) 13%, var(--pk-surface-2)); }
.cost-big span { color: var(--pk-dim); font-size: 12px; }
.cost-big strong { color: var(--pk-gold); font-size: 22px; font-variant-numeric: tabular-nums; }
.step-cost { margin-left: auto; color: var(--pk-gold); font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; }
.shop { margin-top: 14px; }
.shop-total { margin-left: auto; color: var(--pk-gold); font-size: 20px; font-variant-numeric: tabular-nums; }
.shop-grid { display: grid; gap: 14px; }
@media (min-width: 900px) { .shop-grid { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); align-items: start; } }
.shop-group + .shop-group { margin-top: 12px; }
.shop-group-head { display: flex; justify-content: space-between; padding: 0 2px 5px; color: var(--pk-faint); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.shop-line { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid var(--pk-line); border-radius: 11px; background: var(--pk-surface-2); }
.shop-line + .shop-line { margin-top: 5px; }
.qty { color: #f27fb8; font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; }
.what { display: flex; min-width: 0; flex-direction: column; }
.what strong { overflow: hidden; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; }
.what small { color: var(--pk-faint); font-size: 10.5px; }
.sum { font-size: 13px; font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums; }
.prices { padding: 12px; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface); }
.prices-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.prices-head > span { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 800; }
.prices-head .ghost { min-height: 32px; }
.price { display: flex; align-items: center; gap: 10px; padding: 6px 0; }
.price + .price { border-top: 1px solid var(--pk-line); }
.price > span:first-child { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.price strong { font-size: 12.5px; }
.price small { color: var(--pk-faint); font-size: 10.5px; }
.price.unused { opacity: .45; }
.money-in { display: flex; align-items: center; gap: 4px; width: 118px; flex: none; padding: 0 9px; border: 1px solid var(--pk-line); border-radius: 10px; background: var(--pk-surface-2); }
.money-in b { color: var(--pk-faint); font-size: 13px; }
.money-in input { width: 100%; min-width: 0; height: 40px; border: 0; outline: 0; color: var(--pk-text); background: transparent; font: inherit; font-size: 16px; font-weight: 700; text-align: right; font-variant-numeric: tabular-nums; }
.money-in:focus-within { border-color: #f27fb8; }
html.pk-light .cost-big strong, html.pk-light .step-cost, html.pk-light .shop-total { color: #8a5a00; }

.saving { display: flex; align-items: center; gap: 6px; margin: 8px 0 0; padding: 8px 11px; border-radius: 11px; color: var(--pk-dim); font-size: 12px; background: color-mix(in srgb, var(--pk-ok) 12%, var(--pk-surface-2)); }
.saving ion-icon { color: var(--pk-ok); }
.saving strong { color: var(--pk-ok); }
.mine-total { background: color-mix(in srgb, var(--pk-ok) 14%, var(--pk-surface-2)) !important; }
.boxp { margin-top: 14px; }
.ghost.icon-only { margin-left: 6px; padding: 0 10px; }
.hidden-input { display: none; }
.drop {
  display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; padding: 26px 14px;
  border: 2px dashed var(--pk-line); border-radius: 16px; color: var(--pk-dim); background: var(--pk-surface-2);
  font: inherit; cursor: pointer; transition: border-color .15s, background .15s;
}
.drop ion-icon { color: #f27fb8; font-size: 30px; }
.drop strong { color: var(--pk-text); font-size: 15px; }
.drop span { font-size: 12px; }
.drop.over, .drop:hover { border-color: #f27fb8; background: color-mix(in srgb, #f27fb8 8%, var(--pk-surface-2)); }
.how { margin: 12px 0 0; padding-left: 20px; color: var(--pk-dim); font-size: 12.5px; line-height: 1.6; }
.how code { padding: 1px 5px; border-radius: 5px; background: var(--pk-surface-3); font-size: 11.5px; }
.note.guard { background: color-mix(in srgb, var(--pk-ok) 9%, var(--pk-surface-2)); }
.note.guard ion-icon { color: var(--pk-ok); }
.link { padding: 0; border: 0; color: #f27fb8; background: none; font: inherit; font-weight: 700; cursor: pointer; text-decoration: underline; }
.used { margin-top: 12px; }
.used-line { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto auto 34px; align-items: center; gap: 8px; padding: 7px 10px; border: 1px solid color-mix(in srgb, var(--pk-ok) 40%, var(--pk-line)); border-radius: 11px; background: color-mix(in srgb, var(--pk-ok) 7%, var(--pk-surface-2)); }
.used-line + .used-line { margin-top: 5px; }
.used-sex { font-size: 15px; font-weight: 800; text-align: center; }
.used-sex.f { color: #f27fb8; } .used-sex.m { color: #5aa6ff; }
.pips-mini { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px; }
.pips-mini span { min-width: 22px; padding: 1px 0; border-radius: 4px; text-align: center; font-size: 8.5px; font-weight: 800; color: var(--pk-faint); background: var(--pk-surface-3); opacity: .5; }
.pips-mini span.on { color: #2a0a1c; background: #f6a5cc; opacity: 1; }
.pips-mini span.nat { padding: 1px 5px; color: #10261a; background: #7fe0a8; opacity: 1; }
.used-step { min-width: 52px; color: var(--pk-faint); font-size: 10.5px; font-style: normal; font-weight: 700; text-align: right; }
@media (max-width: 560px) {
  .used-line { grid-template-columns: 22px minmax(0, 1fr) auto 34px; }
  .pips-mini { grid-column: 2 / -1; grid-row: 2; justify-content: flex-start; }
  .used-step { grid-row: 1; grid-column: 3; }
}

.lock-btn { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 1px solid var(--pk-line); border-radius: 10px; color: var(--pk-faint); background: var(--pk-surface); cursor: pointer; }
.lock-btn:hover { color: var(--pk-danger); border-color: var(--pk-danger); }
.lock-btn.active { color: #fff; border-color: transparent; background: var(--pk-danger); }
.lock-btn.allow:hover { color: var(--pk-ok); border-color: var(--pk-ok); }
.lock-btn:disabled { opacity: .35; cursor: not-allowed; }
.guardp { margin-top: 14px; }
.rules { display: grid; gap: 8px; }
@media (min-width: 900px) { .rules { grid-template-columns: 1fr 1fr; } .rule-seg { grid-column: 1 / -1; } }
.rules .switch { margin-top: 0; }
.switch:disabled { opacity: .6; cursor: not-allowed; }
.rule-seg { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.rule-seg > span { display: flex; flex: 1 1 180px; flex-direction: column; }
.rule-seg strong { font-size: 13px; }
.rule-seg small { color: var(--pk-faint); font-size: 11px; }
.rule-seg .seg { flex: 1 1 280px; grid-template-columns: repeat(3, minmax(0, 1fr)); background: var(--pk-surface); }
.guard-tools { display: grid; gap: 8px; margin-top: 14px; }
@media (min-width: 900px) { .guard-tools { grid-template-columns: 1fr 1fr; } }
.search.small { min-height: 42px; }
.search.small input { height: 40px; font-size: 15px; }
.mon-list { display: grid; gap: 5px; max-height: 520px; margin-top: 10px; overflow-y: auto; overscroll-behavior: contain; }
.mon-row { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto 96px 34px; align-items: center; gap: 8px; padding: 6px 8px; border: 1px solid var(--pk-line); border-radius: 11px; background: var(--pk-surface-2); }
.mon-row.prot { opacity: .82; background: var(--pk-surface); }
.mon-row.inplan { border-color: color-mix(in srgb, var(--pk-ok) 50%, var(--pk-line)); }
.mon-row .what strong small { color: var(--pk-faint); font-size: 10.5px; font-weight: 600; }
.reason { color: var(--pk-faint); font-size: 10.5px; font-style: normal; font-weight: 700; text-align: right; }
.mon-row.prot .reason { color: var(--pk-warn); }
.more { justify-self: center; margin: 6px 0 2px; }
@media (max-width: 640px) {
  .mon-row { grid-template-columns: 22px minmax(0, 1fr) auto 34px; }
  .mon-row .pips-mini { grid-column: 2 / 4; grid-row: 2; justify-content: flex-start; }
  .mon-row .reason { grid-row: 1; grid-column: 3; }
  .mon-row .lock-btn { grid-row: 1 / 3; grid-column: 4; }
}

.save-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 12px; }
.primary {
  display: inline-flex; align-items: center; gap: 7px; min-height: 42px; padding: 0 16px; border: 0; border-radius: 12px;
  color: #2a0a1c; background: linear-gradient(135deg, #ffb3d9, #f27fb8); font: inherit; font-size: 13.5px; font-weight: 800; cursor: pointer;
  box-shadow: 0 8px 20px color-mix(in srgb, #f27fb8 28%, transparent);
}
.saved-msg { display: inline-flex; align-items: center; gap: 5px; color: var(--pk-ok); font-size: 12.5px; font-weight: 700; }
.projp { margin-top: 14px; }
.proj-count { margin-left: auto; color: var(--pk-faint); font-size: 11.5px; }
.proj-list { display: grid; gap: 8px; }
.projp .empty-plan { margin: 0; line-height: 1.45; }

.tabs {
  position: sticky; top: 6px; z-index: 5; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;
  margin-bottom: 14px; padding: 4px; border: 1px solid var(--pk-line); border-radius: 15px;
  background: color-mix(in srgb, var(--pk-surface) 92%, transparent); backdrop-filter: blur(12px);
}
.tabs button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 8px;
  border: 0; border-radius: 11px; color: var(--pk-dim); background: transparent; font: inherit; font-size: 13.5px; font-weight: 800; cursor: pointer;
}
.tabs button ion-icon { font-size: 17px; }
.tabs button em { min-width: 20px; padding: 1px 6px; border-radius: 99px; color: var(--pk-dim); background: var(--pk-surface-3); font-size: 10.5px; font-style: normal; }
.tabs button.on { color: #2a0a1c; background: linear-gradient(135deg, #ffb3d9, #f27fb8); }
.tabs button.on em { color: #2a0a1c; background: rgba(255,255,255,.45); }
@media (max-width: 420px) { .tabs button { font-size: 12px; gap: 4px; } .tabs button ion-icon { display: none; } }
@media (orientation: landscape) and (max-height: 500px) { .tabs { margin-bottom: 8px; padding: 3px; } .tabs button { min-height: 32px; } }
.panel + .panel { margin-top: 14px; }
.panel-head { flex-wrap: wrap; }
.head-count { margin-left: auto; color: var(--pk-faint); font-size: 11.5px; }
.head-count + .ghost { margin-left: 8px; }
.metrics { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
.metrics .mine { background: color-mix(in srgb, var(--pk-ok) 12%, var(--pk-surface-2)) !important; }
.summary .cost-big { margin-top: 12px; }
.summary .note { margin-top: 8px; }
.hint {
  display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 10px; padding: 10px 12px; text-align: left;
  border: 1px dashed #f27fb8; border-radius: 13px; color: var(--pk-text); background: color-mix(in srgb, #f27fb8 7%, var(--pk-surface-2));
  font: inherit; cursor: pointer;
}
.hint ion-icon { flex: none; color: #f27fb8; font-size: 22px; }
.hint span { display: flex; flex-direction: column; }
.hint strong { font-size: 13px; }
.hint small { color: var(--pk-faint); font-size: 11px; }
.primary.block { justify-content: center; width: 100%; margin-top: 12px; }
.primary:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
p.saved-msg { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0 0; font-size: 12px; }
.view-seg { width: 330px; max-width: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
@media (max-width: 560px) { .view-seg { width: 100%; margin-left: 0 !important; } }
.shop-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 14px 0 10px; }
.shop-top span { color: var(--pk-dim); font-size: 13px; }
.shop-top strong { margin-left: 4px; color: var(--pk-gold); font-size: 20px; font-variant-numeric: tabular-nums; }
.shop-list .shop-group + .shop-group { margin-top: 14px; }
.seg.four { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
.prices-sheet .prices { border: 0; padding: 0; background: none; overflow-y: auto; }
.prices-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; color: var(--pk-faint); font-size: 12px; }
html.pk-light .shop-top strong { color: #8a5a00; }

/* ---- rejilla pareja del objetivo y el resultado ---- */
.grid { display: grid; gap: 8px; }
.grid + .grid { margin-top: 8px; }
.cell {
  position: relative; display: flex; min-width: 0; min-height: 64px; border: 1px solid var(--pk-line); border-radius: 13px;
  color: var(--pk-text); background: var(--pk-surface-2); font: inherit; text-align: left;
}
button.cell { cursor: pointer; }
.g-top { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); }
.goal .species { align-items: center; gap: 10px; padding: 7px 10px; }
.goal .mon { width: 48px; height: 48px; border-radius: 12px; font-size: 22px; }
.goal .species-copy { gap: 1px; }
.goal .species-copy strong { overflow: hidden; font-size: 15px; white-space: nowrap; text-overflow: ellipsis; }
.goal .species-copy span { overflow: hidden; font-size: 11.5px; white-space: nowrap; text-overflow: ellipsis; }
.field { flex-direction: column; justify-content: center; gap: 3px; padding: 7px 10px; }
.field > small { color: var(--pk-faint); font-size: 10px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
.field select { width: 100%; padding: 0 22px 0 0; border: 0; outline: 0; appearance: none; color: var(--pk-text); background: transparent; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }
.field select option { color: #111; }
.field > .chev { position: absolute; right: 10px; bottom: 13px; pointer-events: none; }
.mini-seg { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr); gap: 3px; }
.mini-seg button { min-height: 28px; padding: 0 4px; border: 0; border-radius: 8px; color: var(--pk-dim); background: var(--pk-surface); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.mini-seg button.on { color: #2a0a1c; background: #f6a5cc; }
.mini-seg button:disabled { opacity: .35; cursor: not-allowed; }
.g-ivs { grid-template-columns: repeat(6, minmax(0, 1fr)); }
.goal .iv { flex-direction: column; justify-content: center; gap: 2px; padding: 8px 10px; }
.g-presets { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.preset { flex-direction: column; justify-content: center; gap: 1px; padding: 8px 10px; }
.preset strong { display: inline-flex; align-items: center; gap: 5px; font-size: 13.5px; }
.preset small { overflow: hidden; color: var(--pk-faint); font-size: 10.5px; white-space: nowrap; text-overflow: ellipsis; }
.preset.on { border-color: transparent; color: #2a0a1c; background: linear-gradient(135deg, #ffb3d9, #f27fb8); }
.preset.on small { color: #5a2343; }
.goal .note, .result .note { margin-top: 8px; }
.result .head-count { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.g-result { grid-template-columns: repeat(6, minmax(0, 1fr)); }
.stat { flex-direction: column; justify-content: center; gap: 1px; padding: 8px 12px; }
.stat strong { overflow: hidden; font-size: 20px; line-height: 1.15; white-space: nowrap; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.stat small { color: var(--pk-faint); font-size: 11px; }
.stat.cost strong { color: var(--pk-gold); }
.stat.mine, .stat.save-amt { background: color-mix(in srgb, var(--pk-ok) 10%, var(--pk-surface-2)); }
.stat.save-amt strong { color: var(--pk-ok); }
.cell.save {
  align-items: center; justify-content: center; gap: 7px; border-color: transparent; color: #2a0a1c;
  background: linear-gradient(135deg, #ffb3d9, #f27fb8); font-size: 14px; font-weight: 800;
}
.cell.save ion-icon { font-size: 18px; }
.cell.save:disabled { opacity: .45; cursor: not-allowed; }
.note.ok { background: color-mix(in srgb, var(--pk-ok) 10%, var(--pk-surface-2)); }
.note.ok ion-icon { color: var(--pk-ok); }
html.pk-light .stat.cost strong { color: #8a5a00; }
@media (max-width: 760px) {
  .g-top { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .g-top .species { grid-column: 1 / -1; }
  .g-ivs, .g-result { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .g-presets { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .g-presets .alpha { grid-column: 1 / -1; min-height: 48px; }
  .preset small { display: none; }
  .preset.alpha small { display: block; }
  .stat strong { font-size: 17px; }
}

.field .sel-value { overflow: hidden; padding-right: 20px; font-size: 14.5px; font-weight: 700; white-space: nowrap; text-overflow: ellipsis; }
.field .sel-overlay { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; opacity: 0; cursor: pointer; }
.field > small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.mini-seg { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
.mini-seg button ion-icon { font-size: 16px; vertical-align: -3px; }
.stat strong { font-size: 18px !important; }
.field:focus-within { border-color: #f27fb8; }

.field > small em { margin-left: 6px; color: var(--pk-dim); font-style: normal; letter-spacing: 0; text-transform: none; }
.field > small em::before { content: '·'; margin-right: 6px; color: var(--pk-faint); }

.cross-row { align-items: stretch !important; }
.cross-row .op { align-self: center; }

/* ---- objetivo horizontal: mismas piezas, dos columnas parejas ---- */
.goal-cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; }
.goal-col { display: flex; min-width: 0; flex-direction: column; }
.goal-col > .pk-label:first-child, .field-head.first { margin-top: 0; }
.goal-col > .pk-label:first-child { display: block; margin-bottom: 6px; }
.goal-h .presets { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.goal-h .presets button { display: flex; flex-direction: column; justify-content: center; min-height: 46px; padding: 4px 8px; border-radius: 12px; line-height: 1.2; }
.goal-h .presets button strong { font-size: 12.5px; }
.goal-h .presets button small { margin: 1px 0 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.goal-h .bottom-block { margin-top: auto; padding-top: 12px; }
.goal-h .switch.bottom-block { padding-top: 11px; }
.goal-h .bottom-block > .pk-label.top { margin-top: 0; }
.goal-h .note { margin-top: 12px; }
@media (max-width: 760px) {
  .goal-cols { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .goal-cols .goal-col + .goal-col { margin-top: 18px; }
}

/* ---- resultado horizontal con las piezas originales ---- */
.result-h .res-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.result-h .res-top h2 { margin: 0; font-size: 22px; line-height: 1.2; }
.result-h .res-top h2 span { display: block; color: #ff9fcd; font-size: 15px; }
.result-h .res-top .saving { margin: 0; }
.res-row { display: grid; grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr)) minmax(0, 2.1fr); gap: 8px; margin-top: 12px; }
.res-row > * { min-height: 68px; margin: 0 !important; }
.res-row .cost-big { flex-direction: column; align-items: flex-start; justify-content: center; gap: 0; padding: 8px 12px; }
.res-row .cost-big span { order: 2; font-size: 11px; color: var(--pk-faint); }
.res-row .cost-big strong { font-size: 24px; line-height: 1.05; }
.res-row .primary { white-space: nowrap; }
.res-row .metric { display: flex; flex-direction: column; justify-content: center; padding: 8px 12px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.res-row .metric strong { font-size: 24px; line-height: 1.05; font-variant-numeric: tabular-nums; }
.res-row .metric span { color: var(--pk-faint); font-size: 11px; }
.res-row .metric.mine { background: color-mix(in srgb, var(--pk-ok) 12%, var(--pk-surface-2)); }
.res-row .primary { justify-content: center; width: 100%; height: 100%; }
html.pk-light .result-h .res-top h2 span { color: #c2337b; }
@media (max-width: 760px) {
  .res-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .res-row .cost-big, .res-row .primary { grid-column: 1 / -1; }
  .res-row .primary { min-height: 48px; }
}

.save-btn {
  display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; padding: 8px 12px 8px 10px;
  border: 0; border-radius: 14px; color: #2a0a1c; text-align: left; font: inherit; cursor: pointer;
  background: linear-gradient(135deg, #ffc2e0, #f27fb8);
  box-shadow: 0 8px 20px color-mix(in srgb, #f27fb8 26%, transparent), inset 0 1px rgba(255,255,255,.45);
  transition: transform .15s, box-shadow .15s, background .2s;
}
.save-btn:hover { transform: translateY(-1px); box-shadow: 0 12px 26px color-mix(in srgb, #f27fb8 34%, transparent), inset 0 1px rgba(255,255,255,.45); }
.save-btn:active { transform: scale(.98); }
.save-btn:disabled { opacity: .45; cursor: not-allowed; transform: none; box-shadow: none; }
.save-ico { display: grid; place-items: center; width: 38px; height: 38px; flex: none; border-radius: 12px; background: rgba(255,255,255,.55); font-size: 19px; }
.save-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.save-copy strong { font-size: 14.5px; font-weight: 800; line-height: 1.15; white-space: nowrap; }
.save-copy small { overflow: hidden; color: #6b2a4f; font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }
.save-go { flex: none; font-size: 16px; opacity: .55; }
.save-btn.done { color: #062014; background: linear-gradient(135deg, #a6f0c6, #45c983); box-shadow: 0 8px 20px color-mix(in srgb, #45c983 28%, transparent), inset 0 1px rgba(255,255,255,.4); }
.save-btn.done .save-copy small { color: #145c36; }
@media (min-width: 761px) { .save-go { display: none; } }
@media (max-width: 760px) { .res-row .save-btn { grid-column: 1 / -1; min-height: 56px; } }
@media (max-width: 420px) { .tabs button em { display: none; } }

/* Modo claro: el rosa claro no se lee sobre fondo blanco. */
html.pk-light .iv.on strong,
html.pk-light .summary h2 span,
html.pk-light .count,
html.pk-light .kicker,
html.pk-light .panel-head small,
html.pk-light .picker header small { color: #c2337b; }

/* Aviso de caja importada */
.instr { margin: 6px 0 8px; color: var(--pk-dim); font-size: 12.5px; line-height: 1.4; }
.import-ok { display: flex; align-items: flex-start; gap: 11px; margin-top: 12px; padding: 12px; border: 1px solid color-mix(in srgb, #43d68a 45%, var(--pk-line)); border-radius: 14px; background: color-mix(in srgb, #43d68a 10%, var(--pk-surface)); }
.import-ok > ion-icon { flex: none; font-size: 22px; color: #43d68a; }
.import-ok > div { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 2px; }
.import-ok strong { font-size: 14px; }
.import-ok span { color: var(--pk-dim); font-size: 12px; }
.import-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.import-chips em { padding: 3px 9px; border-radius: 99px; color: var(--pk-dim); background: var(--pk-surface-3); font-size: 11px; font-style: normal; font-weight: 800; }
.import-chips em.add { color: #1f7a4a; background: color-mix(in srgb, #43d68a 22%, transparent); }
.import-chips em.rem { color: var(--pk-danger); background: color-mix(in srgb, var(--pk-danger) 16%, transparent); }
html:not(.pk-light) .import-chips em.add { color: #82edb3; }

/* Recalcular proyectos */
.stale { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 11px 12px; border: 1px solid color-mix(in srgb, #9c7cff 45%, var(--pk-line)); border-radius: 14px; background: color-mix(in srgb, #9c7cff 10%, var(--pk-surface)); font-size: 13px; }
.stale > ion-icon { flex: none; font-size: 20px; color: #b9a8ff; }
.stale span { flex: 1; }
.stale button { flex: none; padding: 8px 13px; border: 0; border-radius: 10px; color: #120a2a; background: #9c7cff; font: inherit; font-size: 12.5px; font-weight: 800; cursor: pointer; }
.recalc { display: flex; flex-direction: column; gap: 3px; margin-bottom: 12px; padding: 14px; border: 1px solid color-mix(in srgb, #43d68a 40%, var(--pk-line)); border-radius: 16px; background: var(--pk-surface); }
.recalc-title { font-size: 16px; }
.recalc > small { color: var(--pk-dim); font-size: 12px; }
.recalc-cmp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 10px 0 6px; }
.recalc-cmp > div { padding: 10px; border: 1px solid var(--pk-line); border-radius: 12px; background: var(--pk-surface-2, var(--pk-surface)); }
.recalc-cmp > div.new { border-color: color-mix(in srgb, #43d68a 50%, var(--pk-line)); background: color-mix(in srgb, #43d68a 9%, var(--pk-surface)); }
.recalc-cmp p { margin: 0; color: var(--pk-faint); font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
.recalc-cmp b { display: block; margin: 3px 0 1px; font-family: 'Fredoka', sans-serif; font-size: 18px; font-weight: 600; }
.recalc-cmp span { color: var(--pk-dim); font-size: 12px; }
.recalc-save { margin: 2px 0 8px; color: #2fae6a; font-size: 13px; font-weight: 800; }
html:not(.pk-light) .recalc-save { color: #82edb3; }
.recalc-same { margin: 2px 0 8px; color: var(--pk-dim); font-size: 12.5px; }
.recalc-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.recalc-actions button { min-height: 42px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
.recalc-actions .keep { color: var(--pk-text); border: 1px solid var(--pk-line); background: transparent; }
.recalc-actions .use { color: #0b1422; border: 0; background: linear-gradient(145deg, #78e7ab, #36bd7a); }
.recalc-note { margin-top: 6px; color: var(--pk-faint) !important; font-size: 11.5px !important; }
</style>
