<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  IonPage, IonContent, IonButton,
  IonModal, IonIcon,
} from '@ionic/vue';
import {
  addOutline, trashOutline, notificationsOutline, leafOutline,
  waterOutline, timeOutline, checkmarkCircleOutline, searchOutline, sparklesOutline,
  chevronDownOutline, closeOutline, checkmarkOutline,
} from 'ionicons/icons';
import { PLANTS, PLANT_BY_ID, isFlower } from '@/data/plants';
import type { Berry } from '@/types';
import { plan, relative, clock, toLocalInput, fromLocalInput } from '@/lib/timer';
import { askNotify, notify, notifyState } from '@/lib/notify';
import type { Crop } from '@/types';
import BerryIcon from '@/components/BerryIcon.vue';
import ModuleHero from '@/components/ModuleHero.vue';

const KEY = 'pokeapp.crops';
function loadCrops(): Crop[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter((crop): crop is Crop => {
      if (!crop || typeof crop !== 'object') return false;
      const value = crop as Partial<Crop>;
      return typeof value.id === 'string'
        && typeof value.berryId === 'string'
        && PLANT_BY_ID.has(value.berryId)
        && typeof value.plantedAt === 'number'
        && Number.isFinite(value.plantedAt);
    });
  } catch {
    return [];
  }
}

const crops = ref<Crop[]>(loadCrops());
const now = ref(Date.now());
const save = () => {
  localStorage.setItem(KEY, JSON.stringify(crops.value));
  window.dispatchEvent(new Event('pokeapp:crops-changed'));
};

const rows = computed(() =>
  crops.value
    .map((crop) => {
      const berry = PLANT_BY_ID.get(crop.berryId)!;
      return { crop, berry, p: plan(berry, crop.plantedAt, now.value) };
    })
    .sort((a, b) => a.p.readyAt - b.p.readyAt),
);

const readyCount = computed(() => rows.value.filter((r) => now.value >= r.p.readyAt).length);
const waterCount = computed(() => rows.value.filter((r) =>
  now.value < r.p.readyAt && r.p.waterAt !== null && now.value >= r.p.waterAt,
).length);
const growingCount = computed(() => rows.value.length - readyCount.value - waterCount.value);

function handleRequestedBack(event: Event) {
  if (!berryPickerOpen.value && !open.value) return;
  event.preventDefault();
  if (berryPickerOpen.value) berryPickerOpen.value = false;
  else open.value = false;
}

/* ---- aviso a la hora del riego --------------------------------------- */

const perm = ref(notifyState());
const warned = new Set<string>();

function check() {
  for (const r of rows.value) {
    if (r.p.waterAt === null || now.value < r.p.waterAt) continue;
    const key = `${r.crop.id}:${r.p.waterAt}`;
    if (warned.has(key)) continue;
    warned.add(key);
    notify('Toca regar', r.berry.es, key);
  }
}

async function enableNotifications() {
  await askNotify();
  perm.value = notifyState();
}

let tick: number;
onMounted(() => {
  // Lo que ya estaba pasado al abrir no avisa: solo lo que vence contigo delante.
  for (const r of rows.value) {
    if (r.p.waterAt !== null && now.value >= r.p.waterAt) warned.add(`${r.crop.id}:${r.p.waterAt}`);
  }
  tick = window.setInterval(() => {
    now.value = Date.now();
    check();
  }, 10_000);
  document.addEventListener('poketools:back', handleRequestedBack);
});
onUnmounted(() => {
  clearInterval(tick);
  document.removeEventListener('poketools:back', handleRequestedBack);
});

/* ---- alta ------------------------------------------------------------ */

const open = ref(false);
const draft = ref({ berryId: 'leppa', plantedAt: toLocalInput(Date.now()) });
const berryPickerOpen = ref(false);
const berryQuery = ref('');
const selectedBerry = computed(() => PLANT_BY_ID.get(draft.value.berryId)!);
const filteredBerries = computed(() => {
  const query = berryQuery.value.trim().toLocaleLowerCase('es');
  if (!query) return PLANTS;
  return PLANTS.filter((berry) =>
    `${berry.es} ${berry.en}`.toLocaleLowerCase('es').includes(query),
  );
});

function openSheet() {
  draft.value = { berryId: 'leppa', plantedAt: toLocalInput(Date.now()) };
  berryPickerOpen.value = false;
  berryQuery.value = '';
  open.value = true;
}

function closeSheet() {
  berryPickerOpen.value = false;
  open.value = false;
}

function selectBerry(id: string) {
  draft.value.berryId = id;
  berryPickerOpen.value = false;
}

function add() {
  crops.value.push({
    id: crypto.randomUUID(),
    berryId: draft.value.berryId,
    plantedAt: fromLocalInput(draft.value.plantedAt) || Date.now(),
  });
  save();
  open.value = false;
}

/** Texto corto de rendimiento: los datos sin confirmar no se inventan. */
const yieldText = (p: Berry) =>
  p.yieldKnown === false ? 'rendimiento sin confirmar' : `${p.yieldMin}–${p.yieldMax} ${isFlower(p) ? 'flores' : 'bayas'}`;

function remove(c: Crop) {
  crops.value = crops.value.filter((x) => x.id !== c.id);
  save();
}
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Control de siembras" title="Cultivos"
          description="Registra tu huerto y controla cada horario de riego y cosecha."
          :icon="leafOutline" tone="green"
        />

        <button v-if="perm === 'default'" class="notify-card" @click="enableNotifications">
          <span><IonIcon :icon="notificationsOutline" /></span>
          <div><strong>Activa los avisos</strong><small>Recibe una alerta cuando toque regar</small></div>
        </button>

        <section v-if="!rows.length" class="empty-state">
          <div class="empty-icon"><IonIcon :icon="leafOutline" /></div>
          <p class="eyebrow">Tu huerto</p>
          <h1>Empieza tu primera siembra</h1>
          <p class="empty-copy">
            Registra una baya o una flor y te avisaremos cuándo toca regarla y cuándo estará lista para recoger.
          </p>
          <IonButton class="primary-action" @click="openSheet">
            <IonIcon slot="start" :icon="addOutline" />
            Añadir cultivo
          </IonButton>
          <div class="empty-features">
            <span><IonIcon :icon="waterOutline" /> Avisos de riego</span>
            <span><IonIcon :icon="timeOutline" /> Cosecha calculada</span>
          </div>
        </section>

        <template v-else>
          <section class="overview">
            <div>
              <p class="eyebrow">Resumen del huerto</p>
              <h1>{{ rows.length }} {{ rows.length === 1 ? 'cultivo activo' : 'cultivos activos' }}</h1>
            </div>
            <button class="add-card" aria-label="Añadir cultivo" @click="openSheet">
              <IonIcon :icon="addOutline" />
            </button>
          </section>

          <div class="summary-grid">
            <div class="summary growing">
              <IonIcon :icon="timeOutline" />
              <strong>{{ growingCount }}</strong>
              <span>Creciendo</span>
            </div>
            <div class="summary watering">
              <IonIcon :icon="waterOutline" />
              <strong>{{ waterCount }}</strong>
              <span>Por regar</span>
            </div>
            <div class="summary ready">
              <IonIcon :icon="checkmarkCircleOutline" />
              <strong>{{ readyCount }}</strong>
              <span>Listos</span>
            </div>
          </div>

          <h2 class="pk-h crop-heading">Tus cultivos</h2>
        </template>

        <div class="crop-list">
          <div v-for="r in rows" :key="r.crop.id" class="crop">
            <div class="head">
              <BerryIcon :id="r.berry.id" :name="r.berry.es" size="sm" />
              <div class="crop-title">
              <span class="name">{{ r.berry.es }} <span v-if="isFlower(r.berry)" class="tag">Flor</span></span>
              <span class="hrs">{{ r.berry.hours }} h</span>
              </div>
              <button class="del" @click="remove(r.crop)"><IonIcon :icon="trashOutline" /></button>
            </div>

            <div class="line">
              <span class="k">Sembrada</span>
              <span class="v">{{ clock(r.p.plantedAt) }}</span>
            </div>

            <div v-if="r.p.waterAt !== null" class="line big" :class="{ due: now >= r.p.waterAt }">
              <span class="k">{{ r.p.waterings.length > 1 ? `Regar ${r.p.waterIndex + 1}/${r.p.waterings.length}` : 'Regar' }}</span>
              <span class="v">{{ clock(r.p.waterAt) }}</span>
              <span class="rel">{{ relative(r.p.waterAt, now) }}</span>
            </div>
            <div v-else-if="r.p.waterDone" class="line">
              <span class="k">Regar</span>
              <span class="v">Ya no toca, solo falta cosechar</span>
            </div>
            <div v-else class="line unknown">
              <span class="k">Regar</span>
              <span class="v">no está en el Excel</span>
            </div>

            <div class="line big" :class="{ due: now >= r.p.readyAt }">
              <span class="k">Recoger</span>
              <span class="v">{{ clock(r.p.readyAt) }}</span>
              <span class="rel">{{ relative(r.p.readyAt, now) }}</span>
            </div>

            <p v-if="r.berry.bonus" class="bonus">
              <IonIcon :icon="sparklesOutline" />
              <span>{{ r.berry.bonus }}</span>
            </p>
          </div>
        </div>
      </div>

      <IonModal :is-open="open" @did-dismiss="closeSheet"
                :initial-breakpoint="0.65" :breakpoints="[0, 0.65]">
        <div class="sheet">
          <h3>Nueva siembra</h3>

          <label class="pk-label">Planta</label>
          <button class="berry-select-trigger" type="button" @click="berryPickerOpen = true">
            <BerryIcon :id="selectedBerry.id" :name="selectedBerry.es" size="sm" />
            <span>
              <strong>{{ selectedBerry.es }}</strong>
              <small>{{ selectedBerry.en }} · {{ selectedBerry.hours }} h<template v-if="isFlower(selectedBerry)"> · Flor</template></small>
            </span>
            <IonIcon :icon="chevronDownOutline" />
          </button>

          <div v-if="isFlower(selectedBerry)" class="flower-note">
            <p>{{ selectedBerry.sowing }}.</p>
            <p v-if="selectedBerry.bonus"><IonIcon :icon="sparklesOutline" /> {{ selectedBerry.bonus }}.</p>
          </div>

          <label class="pk-label top">Sembrada a las</label>
          <input v-model="draft.plantedAt" type="datetime-local" class="dt" />

          <IonButton expand="block" class="go" @click="add">Guardar</IonButton>
        </div>

        <div v-if="berryPickerOpen" class="picker-backdrop" @click.self="berryPickerOpen = false">
          <section class="berry-picker" role="dialog" aria-modal="true" aria-label="Selecciona una planta">
            <header>
              <div><small>Nueva siembra</small><h3>Selecciona una planta</h3></div>
              <button type="button" aria-label="Cerrar selector" @click="berryPickerOpen = false"><IonIcon :icon="closeOutline" /></button>
            </header>
            <label class="berry-search">
              <IonIcon :icon="searchOutline" />
              <input v-model="berryQuery" type="search" placeholder="Buscar por nombre…" autofocus />
              <button v-if="berryQuery" type="button" aria-label="Limpiar búsqueda" @click="berryQuery = ''"><IonIcon :icon="closeOutline" /></button>
            </label>
            <div class="berry-results">
              <button
                v-for="berry in filteredBerries"
                :key="berry.id"
                type="button"
                :class="{ selected: berry.id === draft.berryId }"
                @click="selectBerry(berry.id)"
              >
                <BerryIcon :id="berry.id" :name="berry.es" size="sm" />
                <span>
                  <strong>{{ berry.es }} <span v-if="isFlower(berry)" class="tag">Flor</span></strong>
                  <small>{{ berry.en }} · {{ berry.hours }} h · {{ yieldText(berry) }}</small>
                </span>
                <IonIcon v-if="berry.id === draft.berryId" class="selected-check" :icon="checkmarkOutline" />
              </button>
              <p v-if="!filteredBerries.length" class="no-results">No encontramos una planta con ese nombre.</p>
            </div>
          </section>
        </div>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.empty-state {
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 18px 52px;
  text-align: center;
}
.notify-card {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  margin: 0 0 13px;
  padding: 11px 13px;
  text-align: left;
  color: var(--pk-text);
  font: inherit;
  cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--pk-accent) 25%, var(--pk-line));
  border-radius: 16px;
  background: color-mix(in srgb, var(--pk-accent) 7%, var(--pk-surface));
}
.notify-card > span { display: grid; place-items: center; width: 35px; height: 35px; flex: none; border-radius: 11px; color: #081421; background: linear-gradient(145deg, #8ac1ff, #66a2fa); }
.notify-card strong, .notify-card small { display: block; }
.notify-card strong { font-size: 13px; }
.notify-card small { margin-top: 1px; color: var(--pk-faint); font-size: 11px; }
.empty-icon {
  display: grid;
  place-items: center;
  width: 86px;
  height: 86px;
  margin-bottom: 18px;
  border: 1px solid rgba(91, 220, 145, .25);
  border-radius: 28px;
  color: #07130d;
  background: linear-gradient(145deg, #8aefb8, #3ec982);
  box-shadow: 0 18px 42px rgba(53,192,127,.25), inset 0 1px rgba(255,255,255,.4);
}
.empty-icon ion-icon { font-size: 42px; }
.eyebrow {
  margin: 0 0 5px;
  color: var(--pk-ok);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .13em;
  text-transform: uppercase;
}
.empty-state h1, .overview h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -.025em;
}
.empty-copy {
  max-width: 390px;
  margin: 12px 0 22px;
  color: var(--pk-dim);
  font-size: 14px;
  line-height: 1.55;
}
.primary-action {
  min-width: 190px;
  --background: linear-gradient(135deg, #52d991, #2eb875);
  --background-activated: #2eb875;
  --color: #07130d;
  --border-radius: 13px;
  --box-shadow: 0 12px 25px rgba(53,192,127,.22);
  font-weight: 800;
}
.empty-features {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 15px;
  margin-top: 23px;
  color: var(--pk-faint);
  font-size: 12px;
}
.empty-features span { display: inline-flex; align-items: center; gap: 5px; }
.empty-features ion-icon { color: var(--pk-ok); font-size: 15px; }

.overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 3px 17px;
}
.overview h1 { font-size: 25px; }
.add-card {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border: 0;
  border-radius: 14px;
  color: #07130d;
  background: linear-gradient(145deg, #78e7ab, #36bd7a);
  box-shadow: 0 9px 20px rgba(53,192,127,.25);
  cursor: pointer;
}
.add-card ion-icon { font-size: 23px; }
.summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.summary {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 1px 7px;
  min-width: 0;
  padding: 11px 10px;
  border: 1px solid var(--pk-line);
  border-radius: 15px;
  background: var(--pk-surface);
}
.summary ion-icon { grid-row: span 2; font-size: 18px; }
.summary strong { font-size: 18px; line-height: 1; }
.summary span { overflow: hidden; color: var(--pk-faint); font-size: 10px; white-space: nowrap; text-overflow: ellipsis; }
.summary.growing ion-icon { color: var(--pk-accent); }
.summary.watering ion-icon { color: #58c9ef; }
.summary.ready ion-icon { color: var(--pk-ok); }
.crop-heading { margin-top: 22px !important; }

.crop {
  background: linear-gradient(145deg, color-mix(in srgb, var(--pk-surface) 94%, white), var(--pk-surface));
  border: 1px solid var(--pk-line);
  border-radius: var(--pk-radius);
  padding: 15px 16px;
  margin-bottom: 12px;
  box-shadow: 0 10px 28px rgba(0,0,0,.13), inset 0 1px rgba(255,255,255,.025);
}

.head { display: flex; align-items: center; gap: 11px; margin-bottom: 12px; }
.crop-title { display: flex; flex-direction: column; gap: 1px; }
.name { font-size: 17px; font-weight: 650; }
.hrs { font-size: 12px; color: var(--pk-faint); }
.del {
  margin-left: auto; background: none; border: 0; color: var(--pk-faint);
  font-size: 17px; cursor: pointer; padding: 2px;
}

.line { display: flex; align-items: baseline; gap: 10px; padding: 7px 0; }
.line + .line { border-top: 1px solid var(--pk-line); }
.line .k {
  flex: 0 0 78px; font-size: 11px; font-weight: 650; letter-spacing: 0.06em;
  text-transform: uppercase; color: var(--pk-faint);
}
.line .v { font-size: 14px; font-variant-numeric: tabular-nums; }
.line.big .v { font-size: 16px; font-weight: 700; }
.line .rel { margin-left: auto; font-size: 12.5px; color: var(--pk-dim); white-space: nowrap; }
.line.due .v { color: var(--pk-danger); }
.line.due .rel { color: var(--pk-danger); font-weight: 650; }
.line.unknown .v { font-size: 13px; color: var(--pk-faint); font-style: italic; }

.sheet { padding: 22px max(20px, env(safe-area-inset-right)) calc(22px + env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left)); }
.sheet h3 { margin: 0 0 18px; font-size: 18px; font-weight: 700; }
.pk-label.top { margin-top: 16px; }
.berry-select-trigger {
  display: flex; align-items: center; gap: 11px; width: 100%; min-height: 62px;
  padding: 9px 11px; color: var(--pk-text); text-align: left; font: inherit; cursor: pointer;
  border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2);
}
.berry-select-trigger > span:not(.berry-icon) { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.berry-select-trigger strong { font-size: 14px; }
.berry-select-trigger small { margin-top: 2px; color: var(--pk-dim); font-size: 10px; }
.berry-select-trigger > ion-icon { color: var(--pk-dim); font-size: 18px; }
.picker-backdrop {
  position: absolute; z-index: 20; inset: 0; display: flex; align-items: flex-end;
  padding-top: max(18px, env(safe-area-inset-top)); background: rgba(2,7,16,.68);
  backdrop-filter: blur(5px);
}
.berry-picker {
  display: flex; width: 100%; max-height: 91%; min-height: 66%; flex-direction: column;
  padding: 18px max(15px, env(safe-area-inset-right)) max(15px, env(safe-area-inset-bottom)) max(15px, env(safe-area-inset-left));
  border: 1px solid var(--pk-line); border-bottom: 0; border-radius: 24px 24px 0 0;
  background: var(--pk-bg); box-shadow: 0 -20px 48px rgba(0,0,0,.35);
}
.berry-picker header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 13px; }
.berry-picker header small { color: var(--pk-ok); font-size: 9px; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; }
.berry-picker header h3 { margin: 2px 0 0; font-size: 20px; }
.berry-picker header button,.berry-search button {
  display: grid; place-items: center; width: 36px; height: 36px; padding: 0;
  border: 1px solid var(--pk-line); border-radius: 11px; color: var(--pk-text);
  background: var(--pk-surface-2); cursor: pointer;
}
.berry-search {
  display: flex; align-items: center; gap: 9px; min-height: 46px; padding: 0 10px;
  border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface);
}
.berry-search > ion-icon { flex: none; color: var(--pk-faint); font-size: 19px; }
.berry-search input { min-width: 0; height: 44px; flex: 1; border: 0; outline: 0; color: var(--pk-text); background: transparent; font: inherit; font-size: 14px; }
.berry-search input::placeholder { color: var(--pk-faint); opacity: 1; }
.berry-search button { width: 29px; height: 29px; border: 0; }
.berry-results { display: grid; gap: 7px; margin-top: 12px; padding-bottom: 5px; overflow-y: auto; overscroll-behavior: contain; }
.berry-results > button {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px;
  border: 1px solid var(--pk-line); border-radius: 14px; color: var(--pk-text);
  text-align: left; font: inherit; background: var(--pk-surface); cursor: pointer;
}
.berry-results > button.selected { border-color: color-mix(in srgb,var(--pk-ok) 62%,var(--pk-line)); background: color-mix(in srgb,var(--pk-ok) 10%,var(--pk-surface)); }
.berry-results > button > span { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.berry-results strong { font-size: 13px; }
.berry-results small { margin-top: 2px; overflow: hidden; color: var(--pk-dim); font-size: 9.5px; white-space: nowrap; text-overflow: ellipsis; }
.selected-check { padding: 4px; border-radius: 50%; color: #07130d; background: var(--pk-ok); font-size: 15px; }
.no-results { margin: 28px 10px; color: var(--pk-dim); font-size: 13px; text-align: center; }
.dt {
  display: block; width: 100%; box-sizing: border-box;
  background: var(--pk-surface-2); color: var(--pk-text);
  border: 1px solid var(--pk-line); border-radius: 10px;
  min-height: 44px; padding: 0 12px; font: inherit; font-weight: 600;
}
.go { margin: 22px 0 12px; --border-radius: 11px; }
.tag {
  display: inline-block; margin-left: 5px; padding: 1px 6px; vertical-align: 2px;
  border-radius: 999px; color: #2a0a1c; background: #f5a3cf;
  font-size: 9px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase;
}
.bonus {
  display: flex; align-items: flex-start; gap: 7px; margin: 8px 0 0; padding: 8px 10px;
  border-radius: 11px; color: var(--pk-dim); font-size: 12px; line-height: 1.4;
  background: color-mix(in srgb, #f5a3cf 9%, var(--pk-surface-2));
}
.bonus ion-icon, .flower-note ion-icon { flex: none; margin-top: 1px; color: #f5a3cf; font-size: 14px; }
.flower-note {
  margin-top: 10px; padding: 9px 11px; border-radius: 11px; color: var(--pk-dim);
  font-size: 12px; line-height: 1.45; background: color-mix(in srgb, #f5a3cf 9%, var(--pk-surface-2));
}
.flower-note p { margin: 0; }
.flower-note p + p { margin-top: 5px; }

/* Lista de cultivos en columnas cuando hay ancho. */
.crop-list { display: grid; gap: 10px; }
.crop-list > .crop { margin-bottom: 0; }
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .crop-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {
  .crop-list { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
