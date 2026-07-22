<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonModal, IonSelect, IonSelectOption, IonIcon,
} from '@ionic/vue';
import { addOutline, trashOutline, notificationsOutline } from 'ionicons/icons';
import { BERRIES, BERRY_BY_ID } from '@/data/berries';
import { plan, relative, clock, toLocalInput, fromLocalInput } from '@/lib/timer';
import { askNotify, notify, notifyState } from '@/lib/notify';
import type { Crop } from '@/types';
import BerryIcon from '@/components/BerryIcon.vue';

const KEY = 'pokeapp.crops';
const crops = ref<Crop[]>(JSON.parse(localStorage.getItem(KEY) || '[]'));
const now = ref(Date.now());
const save = () => localStorage.setItem(KEY, JSON.stringify(crops.value));

const rows = computed(() =>
  crops.value
    .map((crop) => {
      const berry = BERRY_BY_ID.get(crop.berryId)!;
      return { crop, berry, p: plan(berry, crop.plantedAt) };
    })
    .sort((a, b) => a.p.readyAt - b.p.readyAt),
);

/* ---- aviso a la hora del riego --------------------------------------- */

const perm = ref(notifyState());
const warned = new Set<string>();

function check() {
  for (const r of rows.value) {
    if (r.p.waterAt === null || now.value < r.p.waterAt) continue;
    if (warned.has(r.crop.id)) continue;
    warned.add(r.crop.id);
    notify('Toca regar', r.berry.es, r.crop.id);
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
    if (r.p.waterAt !== null && now.value >= r.p.waterAt) warned.add(r.crop.id);
  }
  tick = window.setInterval(() => {
    now.value = Date.now();
    check();
  }, 10_000);
});
onUnmounted(() => clearInterval(tick));

/* ---- alta ------------------------------------------------------------ */

const open = ref(false);
const draft = ref({ berryId: 'leppa', plantedAt: toLocalInput(Date.now()) });

function openSheet() {
  draft.value = { berryId: 'leppa', plantedAt: toLocalInput(Date.now()) };
  open.value = true;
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

function remove(c: Crop) {
  crops.value = crops.value.filter((x) => x.id !== c.id);
  save();
}
</script>

<template>
  <IonPage>
    <IonHeader class="ion-no-border">
      <IonToolbar>
        <IonTitle>Cultivos</IonTitle>
        <IonButtons slot="end">
          <IonButton v-if="perm === 'default'" @click="enableNotifications">
            <IonIcon :icon="notificationsOutline" />
          </IonButton>
          <IonButton @click="openSheet"><IonIcon :icon="addOutline" /></IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <div class="pk-pad">
        <p v-if="!rows.length" class="pk-empty">
          No tienes nada plantado.<br />Toca + y pon la hora en que sembraste.
        </p>

        <div v-for="r in rows" :key="r.crop.id" class="crop">
          <div class="head">
            <BerryIcon :id="r.berry.id" :name="r.berry.es" size="sm" />
            <div class="crop-title">
            <span class="name">{{ r.berry.es }}</span>
            <span class="hrs">{{ r.berry.hours }} h</span>
            </div>
            <button class="del" @click="remove(r.crop)"><IonIcon :icon="trashOutline" /></button>
          </div>

          <div class="line">
            <span class="k">Sembrada</span>
            <span class="v">{{ clock(r.p.plantedAt) }}</span>
          </div>

          <div v-if="r.p.waterAt !== null" class="line big" :class="{ due: now >= r.p.waterAt }">
            <span class="k">Regar</span>
            <span class="v">{{ clock(r.p.waterAt) }}</span>
            <span class="rel">{{ relative(r.p.waterAt, now) }}</span>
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
        </div>
      </div>

      <IonModal :is-open="open" @did-dismiss="open = false"
                :initial-breakpoint="0.55" :breakpoints="[0, 0.55]">
        <div class="sheet">
          <h3>Nueva siembra</h3>

          <label class="pk-label">Baya</label>
          <IonSelect v-model="draft.berryId" interface="action-sheet">
            <IonSelectOption v-for="b in BERRIES" :key="b.id" :value="b.id">
              {{ b.es }} — {{ b.hours }} h
            </IonSelectOption>
          </IonSelect>

          <label class="pk-label top">Sembrada a las</label>
          <input v-model="draft.plantedAt" type="datetime-local" class="dt" />

          <IonButton expand="block" class="go" @click="add">Guardar</IonButton>
        </div>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.crop {
  background: var(--pk-surface);
  border: 1px solid var(--pk-line);
  border-radius: var(--pk-radius);
  padding: 14px 16px;
  margin-bottom: 11px;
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

.sheet { padding: 22px 20px; }
.sheet h3 { margin: 0 0 18px; font-size: 18px; font-weight: 700; }
.pk-label.top { margin-top: 16px; }
ion-select {
  --background: var(--pk-surface-2);
  --color: var(--pk-text);
  --padding-start: 12px;
  background: var(--pk-surface-2);
  border: 1px solid var(--pk-line);
  border-radius: 10px;
  min-height: 44px;
  font-weight: 600;
}
.dt {
  display: block; width: 100%; box-sizing: border-box;
  background: var(--pk-surface-2); color: var(--pk-text);
  border: 1px solid var(--pk-line); border-radius: 10px;
  min-height: 44px; padding: 0 12px; font: inherit; font-weight: 600;
}
.go { margin: 22px 0 12px; --border-radius: 11px; }
</style>
