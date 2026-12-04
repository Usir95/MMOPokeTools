<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import {
  flameOutline, chevronBackOutline, chevronForwardOutline, refreshOutline, warningOutline, bulbOutline, checkmarkOutline,
} from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import {
  HOOH_TEAM, HOOH_TURNS, HOOH_TARGETS, HOOH_NOTES, HOOH_CREDITS, SLOT_LABEL, type Slot, type MonKey,
} from '@/data/hoohGuide';

const sprite = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const SLOTS: Slot[] = ['izq', 'centro', 'der'];
const monOf = (k: MonKey) => HOOH_TEAM.find((m) => m.key === k)!;

/* Turno actual, recordado entre visitas. */
const KEY = 'pokeapp.hooh.turn';
const turn = ref<number>((() => {
  try { const n = Number(localStorage.getItem(KEY)); return n >= 1 && n <= HOOH_TURNS.length ? n : 1; } catch { return 1; }
})());
watch(turn, (n) => { try { localStorage.setItem(KEY, String(n)); } catch { /* sin almacenamiento */ } });

const current = computed(() => HOOH_TURNS[turn.value - 1]);
const isLast = computed(() => turn.value === HOOH_TURNS.length);
const prev = () => { if (turn.value > 1) turn.value--; };
const next = () => { if (!isLast.value) turn.value++; };
const restart = () => { turn.value = 1; };
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Combate triple · Nv. 100" title="Ho-Oh"
          description="Secuencia de 10 turnos, sin consumibles."
          :icon="flameOutline" tone="orange"
        />

        <!-- Equipo y posición inicial -->
        <section class="panel">
          <header class="panel-head"><h2>Tu equipo</h2><span class="head-note">Posición al empezar</span></header>
          <div class="trio">
            <div v-for="m in HOOH_TEAM" :key="m.key" class="tile">
              <img :src="sprite(m.sprite)" alt="" />
              <strong>{{ m.name }}</strong>
              <small>{{ SLOT_LABEL[m.start] }}</small>
            </div>
          </div>
        </section>

        <!-- Turno actual -->
        <section class="panel">
          <header class="panel-head">
            <h2>Turno {{ current.n }} <span>de {{ HOOH_TURNS.length }}</span></h2>
            <button class="ghost" type="button" @click="restart"><IonIcon :icon="refreshOutline" /> Empezar de nuevo</button>
          </header>

          <div class="progress" aria-hidden="true">
            <button
              v-for="t in HOOH_TURNS" :key="t.n" type="button" tabindex="-1"
              :class="{ done: t.n < turn, on: t.n === turn, warn: !!t.warn }" @click="turn = t.n"
            >{{ t.n }}</button>
          </div>

          <div class="trio">
            <div v-for="s in SLOTS" :key="s" class="action">
              <small class="slot">{{ SLOT_LABEL[s] }}</small>
              <img :src="sprite(monOf(current[s].mon).sprite)" alt="" />
              <span class="who">{{ monOf(current[s].mon).name }}</span>
              <strong>{{ current[s].action }}</strong>
            </div>
          </div>

          <p class="note" :class="{ empty: !current.warn }">
            <IonIcon :icon="warningOutline" />
            <span>{{ current.warn ?? 'Sin avisos en este turno.' }}</span>
          </p>

          <div class="nav">
            <button class="ghost big" type="button" :disabled="turn === 1" @click="prev"><IonIcon :icon="chevronBackOutline" /> Anterior</button>
            <button class="primary big" type="button" :disabled="isLast" @click="next">
              <template v-if="!isLast">Siguiente turno <IonIcon :icon="chevronForwardOutline" /></template>
              <template v-else><IonIcon :icon="checkmarkOutline" /> Último turno</template>
            </button>
          </div>
        </section>

        <!-- Todos los turnos -->
        <section class="panel">
          <header class="panel-head"><h2>Todos los turnos</h2></header>
          <div class="table">
            <div class="row head">
              <span>T</span><span v-for="s in SLOTS" :key="s">{{ SLOT_LABEL[s] }}</span>
            </div>
            <button
              v-for="t in HOOH_TURNS" :key="t.n" type="button" class="row"
              :class="{ done: t.n < turn, on: t.n === turn }" @click="turn = t.n"
            >
              <span class="n">{{ t.n }}<IonIcon v-if="t.warn" :icon="warningOutline" /></span>
              <span v-for="s in SLOTS" :key="s" class="cell">
                <img :src="sprite(monOf(t[s].mon).sprite)" alt="" />
                <span>{{ t[s].action }}</span>
              </span>
            </button>
          </div>
          <p class="fine">Chandelure y Lunatone se van cambiando de lado; Rotom se queda en el centro.</p>
        </section>

        <!-- Objetivos -->
        <section class="panel">
          <header class="panel-head"><h2>A quién atacar</h2></header>
          <div class="quad">
            <div v-for="t in HOOH_TARGETS" :key="t.name" class="tile">
              <img :src="sprite(t.sprite)" alt="" />
              <strong>{{ t.name }}</strong>
              <small><b>{{ t.move }}</b> · {{ t.by }}</small>
            </div>
          </div>
        </section>

        <!-- Avisos -->
        <section class="panel">
          <header class="panel-head"><h2>Antes de empezar</h2></header>
          <div class="notes">
            <p v-for="n in HOOH_NOTES" :key="n" class="note tip"><IonIcon :icon="bulbOutline" /><span>{{ n }}</span></p>
          </div>
        </section>

        <p class="credits">{{ HOOH_CREDITS }}</p>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.panel {
  padding: 16px; border: 1px solid var(--pk-line); border-radius: var(--pk-radius);
  background: linear-gradient(145deg, color-mix(in srgb, var(--pk-surface) 94%, white), var(--pk-surface));
  box-shadow: 0 10px 28px rgba(0,0,0,.13), inset 0 1px rgba(255,255,255,.025);
}
.panel + .panel { margin-top: 14px; }
.panel-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
.panel-head h2 { margin: 0; font-size: 20px; }
.panel-head h2 span { color: var(--pk-faint); font-size: 14px; font-weight: 600; }
.head-note { margin-left: auto; color: var(--pk-faint); font-size: 12px; }
.ghost {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; margin-left: auto; padding: 0 12px;
  border: 1px solid var(--pk-line); border-radius: 11px; color: var(--pk-dim); background: var(--pk-surface-2); font: inherit; font-size: 12.5px; cursor: pointer;
}
.primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 0; border-radius: 12px;
  color: #241304; background: linear-gradient(135deg, #ffd27e, #f2a84a); font: inherit; font-weight: 800; cursor: pointer;
}
.ghost:disabled, .primary:disabled { opacity: .45; cursor: not-allowed; }

.trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.quad { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.tile, .action {
  display: flex; min-width: 0; flex-direction: column; align-items: center; gap: 1px; padding: 8px 8px 10px;
  border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface-2); text-align: center;
}
.tile img, .action img { width: 72px; height: 72px; image-rendering: pixelated; }
.tile strong { font-size: 13px; }
.tile small { color: var(--pk-faint); font-size: 11px; }
.tile small b { color: #ffd27e; }

.progress { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; margin-bottom: 12px; }
.progress button {
  position: relative; min-height: 30px; padding: 0; border: 1px solid var(--pk-line); border-radius: 8px;
  color: var(--pk-faint); background: var(--pk-surface-2); font: inherit; font-size: 12px; font-weight: 800; cursor: pointer;
}
.progress button.done { color: #241304; border-color: transparent; background: color-mix(in srgb, #f2a84a 55%, var(--pk-surface-2)); }
.progress button.on { color: #241304; border-color: transparent; background: #ffd27e; box-shadow: 0 0 0 3px color-mix(in srgb, #f2a84a 30%, transparent); }
.progress button.warn::after { content: ''; position: absolute; top: 3px; right: 3px; width: 6px; height: 6px; border-radius: 50%; background: var(--pk-danger); }

.action { padding-top: 10px; }
.action .slot { color: var(--pk-faint); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.action .who { color: var(--pk-faint); font-size: 11.5px; }
.action strong { display: flex; align-items: center; justify-content: center; min-height: 40px; color: #ffd27e; font-size: 15px; line-height: 1.25; }

.note { display: flex; align-items: flex-start; gap: 8px; margin: 10px 0 0; padding: 9px 11px; border-radius: 11px; color: var(--pk-text); font-size: 13px; line-height: 1.45; background: color-mix(in srgb, var(--pk-danger) 14%, var(--pk-surface-2)); }
.note ion-icon { flex: none; margin-top: 2px; color: var(--pk-danger); }
.note.empty { color: var(--pk-faint); background: var(--pk-surface-2); }
.note.empty ion-icon { color: var(--pk-faint); }
.note.tip { color: var(--pk-dim); background: color-mix(in srgb, var(--pk-gold) 10%, var(--pk-surface-2)); }
.note.tip ion-icon { color: var(--pk-gold); }
.notes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.notes .note { margin: 0; }

.nav { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px; margin-top: 12px; }
.big { min-height: 48px; margin: 0; font-size: 14px; }

.table { display: grid; gap: 4px; }
.row {
  display: grid; grid-template-columns: 40px repeat(3, minmax(0, 1fr)); align-items: center; gap: 6px; width: 100%; padding: 4px 6px;
  border: 1px solid var(--pk-line); border-radius: 11px; color: var(--pk-text); background: var(--pk-surface-2); font: inherit; text-align: left; cursor: pointer;
}
.row.head { border: 0; background: none; cursor: default; color: var(--pk-faint); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.row.done { opacity: .5; }
.row.on { border-color: #f2a84a; background: color-mix(in srgb, #f2a84a 14%, var(--pk-surface-2)); }
.n { display: inline-flex; align-items: center; gap: 3px; font-size: 14px; font-weight: 800; }
.n ion-icon { color: var(--pk-danger); font-size: 12px; }
.cell { display: flex; min-width: 0; align-items: center; gap: 4px; font-size: 12.5px; }
.cell img { width: 36px; height: 36px; flex: none; image-rendering: pixelated; }
.fine { margin: 10px 0 0; color: var(--pk-faint); font-size: 11.5px; }
.credits { margin: 14px 2px 0; color: var(--pk-faint); font-size: 11px; line-height: 1.5; }

@media (max-width: 640px) {
  .quad { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .notes { grid-template-columns: minmax(0, 1fr); }
  .tile img, .action img { width: 60px; height: 60px; }
  .action strong { font-size: 13.5px; }
  .row { grid-template-columns: 30px repeat(3, minmax(0, 1fr)); gap: 4px; min-height: 76px; }
  .row.head { min-height: 0; }
  .cell { flex-direction: column; align-items: center; gap: 0; font-size: 11px; text-align: center; }
  .cell img { width: 32px; height: 32px; }
  .head-note { display: none; }
}
html.pk-light .action strong, html.pk-light .tile small b { color: #9a5a00; }
</style>
