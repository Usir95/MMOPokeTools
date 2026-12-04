<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonIcon } from '@ionic/vue';
import {
  checkmarkOutline, chevronDownOutline, trashOutline, createOutline, arrowForwardOutline,
  addOutline, trophyOutline, openOutline, refreshOutline, lockClosedOutline,
} from 'ionicons/icons';
import { describeCross, roleOf, usedInMap } from '@/lib/breedingText';
import { leafUnitPrice, type Prices } from '@/lib/breedingCost';
import type { TreeNode } from '@/lib/breedingTree';
import BreedNode from '@/components/BreedNode.vue';
import { projectCrosses, projectOwned, type Project } from '@/lib/breedingProjects';
import { money } from '@/lib/breedingCost';

const props = defineProps<{ project: Project; open: boolean; busy?: boolean; prices?: Prices }>();
const emit = defineEmits<{
  toggleOpen: [];
  toggleStep: [step: number];
  rename: [name: string];
  remove: [];
  load: [];
  recalc: [];
}>();

const crosses = computed(() => projectCrosses(props.project.root));
const owned = computed(() => projectOwned(props.project.root));
const done = computed(() => new Set(props.project.done));
const progress = computed(() => (crosses.value.length ? done.value.size / crosses.value.length : 1));
/** Siguiente paso: el primero sin hacer cuyos padres ya existen. */
const next = computed(() => crosses.value.find((c) => !done.value.has(c.step!)
  && c.parents!.every((p) => !p.parents || done.value.has(p.step!))) ?? null);
const blocked = (c: (typeof crosses.value)[number]) => c.parents!.some((p) => p.parents && !done.value.has(p.step!));
/** Paso que hay que terminar antes (el primero que falta). */
const waitFor = (c: (typeof crosses.value)[number]) => c.parents!.find((p) => p.parents && !done.value.has(p.step!))?.step ?? null;
const usedIn = computed(() => usedInMap(props.project.root));
const ctx = computed(() => ({ species: props.project.speciesName, eggGroups: props.project.eggGroups, natureName: props.project.natureName }));
const priceOf = (n: TreeNode) => (props.prices && !n.parents && !n.owned ? leafUnitPrice(n, props.prices) : undefined);

const showDone = ref(false);
const editing = ref(false);
const draftName = ref('');
const confirmDelete = ref(false);
function startEdit() { draftName.value = props.project.name; editing.value = true; }
function commitEdit() {
  const name = draftName.value.trim();
  if (name) emit('rename', name);
  editing.value = false;
}
const fmt = (ts: number) => new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<template>
  <article class="proj" :class="{ open, finished: !!project.finishedAt }">
    <header class="proj-head">
      <button class="proj-toggle" type="button" :aria-expanded="open" @click="emit('toggleOpen')">
        <span class="ring" :style="{ '--p': `${Math.round(progress * 100)}%` }">
          <span class="ring-in">
            <IonIcon v-if="project.finishedAt" :icon="trophyOutline" />
            <b v-else>{{ Math.round(progress * 100) }}%</b>
          </span>
        </span>
        <span class="proj-copy">
          <strong>{{ project.name }}</strong>
          <small>
            {{ done.size }}/{{ crosses.length }} cruces · {{ money(project.total) }} · {{ fmt(project.createdAt) }}
            <template v-if="project.finishedAt"> · terminado</template>
          </small>
        </span>
        <IonIcon class="chev" :icon="chevronDownOutline" />
      </button>
    </header>

    <div v-if="open" class="proj-body">
      <div class="bar"><i :style="{ width: `${progress * 100}%` }" /></div>

      <div class="actions">
        <template v-if="editing">
          <input v-model="draftName" class="name-in" maxlength="60" aria-label="Nombre del proyecto" @keyup.enter="commitEdit" />
          <button class="ghost" type="button" @click="commitEdit"><IonIcon :icon="checkmarkOutline" /> Guardar</button>
        </template>
        <template v-else>
          <button class="ghost" type="button" @click="startEdit"><IonIcon :icon="createOutline" /> Renombrar</button>
          <button v-if="!project.finishedAt" class="ghost" type="button" :disabled="busy" @click="emit('recalc')"><IonIcon :icon="refreshOutline" /> {{ busy ? 'Calculando…' : 'Recalcular' }}</button>
          <button class="ghost" type="button" @click="emit('load')"><IonIcon :icon="openOutline" /> Usar como objetivo</button>
          <button v-if="!confirmDelete" class="ghost danger" type="button" @click="confirmDelete = true"><IonIcon :icon="trashOutline" /> Borrar</button>
          <span v-else class="confirm">
            ¿Borrar el proyecto?
            <button class="ghost danger" type="button" @click="emit('remove')">Sí, borrar</button>
            <button class="ghost" type="button" @click="confirmDelete = false">No</button>
          </span>
        </template>
      </div>

      <p v-if="owned.length" class="owned-note">
        Usa {{ owned.length }} de tu caja: {{ owned.map((n) => n.owned!.label).join(', ') }}.
        <template v-if="!project.finishedAt"> Quedan reservados hasta que hagas su cruce.</template>
      </p>

      <div v-if="next" class="next">
        <small>Siguiente</small>
        <strong>{{ next.depth === 0 ? 'Cruce final' : `Paso ${next.step}` }}</strong>
      </div>
      <p v-else-if="project.finishedAt" class="done-all"><IonIcon :icon="trophyOutline" /> Proyecto terminado el {{ fmt(project.finishedAt) }}.</p>

      <button v-if="done.size" class="ghost show-done" type="button" @click="showDone = !showDone">
        {{ showDone ? 'Ocultar' : 'Mostrar' }} hechos ({{ done.size }})
      </button>

      <ol class="psteps">
        <template v-for="c in crosses" :key="c.id">
          <li v-if="!done.has(c.step!) || showDone" class="pstep" :class="{ done: done.has(c.step!), 'is-next': next?.id === c.id, blocked: blocked(c) && !done.has(c.step!) }">
            <div class="pstep-head">
              <button
                class="check" type="button" :aria-pressed="done.has(c.step!)"
                :aria-label="`${done.has(c.step!) ? 'Desmarcar' : 'Marcar'} paso ${c.step}`"
                @click="emit('toggleStep', c.step!)"
              ><IonIcon v-if="done.has(c.step!)" :icon="checkmarkOutline" /></button>
              <strong>{{ c.depth === 0 ? 'Cruce final' : `Paso ${c.step}` }}</strong>
              <small>{{ c.ivs.length }}×31{{ c.nature ? ` · ${project.natureName}` : '' }}</small>
              <span v-if="next?.id === c.id" class="now-tag">Toca ahora</span>
              <em v-if="blocked(c) && !done.has(c.step!)"><IonIcon :icon="lockClosedOutline" /> Primero el paso {{ waitFor(c) }}</em>
            </div>
            <p v-if="!done.has(c.step!)" class="instr">{{ describeCross(c, ctx) }}</p>
            <div v-if="!done.has(c.step!)" class="cross-row">
              <BreedNode :node="c.parents![0]" :role="roleOf(c.parents![0], 0)" :price="priceOf(c.parents![0])" :species="project.speciesName" :nature-name="project.natureName" :egg-groups="project.eggGroups" compact />
              <span class="op"><IonIcon :icon="addOutline" /></span>
              <BreedNode :node="c.parents![1]" :role="roleOf(c.parents![1], 1)" :price="priceOf(c.parents![1])" :species="project.speciesName" :nature-name="project.natureName" :egg-groups="project.eggGroups" compact />
              <span class="op"><IonIcon :icon="arrowForwardOutline" /></span>
              <BreedNode :node="c" role="Resultado" :used-in="usedIn.get(c.id)" :species="project.speciesName" :nature-name="project.natureName" :egg-groups="project.eggGroups" :show-held="false" compact />
            </div>
          </li>
        </template>
      </ol>
    </div>
  </article>
</template>

<style scoped>
.proj { border: 1px solid var(--pk-line); border-radius: 15px; background: var(--pk-surface); }
.proj.open { border-color: color-mix(in srgb, #f27fb8 50%, var(--pk-line)); }
.proj-toggle { display: flex; align-items: center; gap: 11px; width: 100%; padding: 10px 12px; border: 0; color: var(--pk-text); background: none; font: inherit; text-align: left; cursor: pointer; }
.ring { width: 44px; height: 44px; flex: none; padding: 4px; border-radius: 50%; background: conic-gradient(#f27fb8 var(--p), var(--pk-surface-3) 0); }
.ring-in { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; background: var(--pk-surface); }
.ring-in b { font-size: 10px; }
.ring-in ion-icon { color: var(--pk-gold); font-size: 17px; }
.finished .ring { background: var(--pk-gold); }
.proj-copy { min-width: 0; }
.proj-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.proj-copy strong { overflow: hidden; font-size: 14px; white-space: nowrap; text-overflow: ellipsis; }
.proj-copy small { color: var(--pk-faint); font-size: 11px; }
.chev { flex: none; color: var(--pk-faint); transition: transform .2s; }
.open .chev { transform: rotate(180deg); }
.proj-body { padding: 0 12px 12px; }
.bar { height: 6px; overflow: hidden; border-radius: 99px; background: var(--pk-surface-3); }
.bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #f6a5cc, #f27fb8); transition: width .3s; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
.ghost {
  display: inline-flex; align-items: center; gap: 5px; min-height: 34px; padding: 0 10px;
  border: 1px solid var(--pk-line); border-radius: 10px; color: var(--pk-dim); background: var(--pk-surface-2);
  font: inherit; font-size: 12px; cursor: pointer;
}
.ghost.danger { color: var(--pk-danger); }
.confirm { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--pk-dim); font-size: 12px; }
.name-in { flex: 1 1 200px; min-height: 36px; padding: 0 10px; border: 1px solid #f27fb8; border-radius: 10px; color: var(--pk-text); background: var(--pk-surface-2); font: inherit; font-size: 16px; }
.owned-note { margin: 10px 0 0; padding: 8px 10px; border-radius: 10px; color: var(--pk-dim); font-size: 12px; line-height: 1.45; background: color-mix(in srgb, var(--pk-ok) 9%, var(--pk-surface-2)); }
.next { display: flex; align-items: baseline; gap: 8px; margin-top: 10px; }
.next small { color: #f27fb8; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.next strong { font-size: 15px; }
.done-all { display: flex; align-items: center; gap: 6px; margin: 10px 0 0; color: var(--pk-gold); font-size: 13px; font-weight: 700; }
.show-done { margin-top: 8px; }
.psteps { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.pstep { padding: 9px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.pstep.is-next { border-color: #f27fb8; box-shadow: 0 0 0 3px color-mix(in srgb, #f27fb8 18%, transparent); }
.pstep.blocked { opacity: 1; }
.pstep.done { padding: 7px 9px; opacity: .65; }
.pstep-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.pstep-head strong { font-size: 13px; }
.pstep-head small { color: var(--pk-faint); font-size: 11px; }
.pstep-head em { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; color: var(--pk-faint); font-size: 11px; font-style: normal; }
.now-tag { padding: 3px 8px; border-radius: 99px; color: #2a0a1c; background: #f6a5cc; font-size: 10.5px; font-weight: 800; }
.instr { margin: 6px 0 8px; color: var(--pk-dim); font-size: 12.5px; line-height: 1.4; }
.pstep.blocked .cross-row { opacity: .65; }
.pstep.done .pstep-head strong { text-decoration: line-through; }
.check {
  display: grid; place-items: center; width: 28px; height: 28px; flex: none; padding: 0;
  border: 2px solid var(--pk-line); border-radius: 8px; color: #062014; background: var(--pk-surface); cursor: pointer;
}
.done .check { border-color: transparent; background: #6fdca0; }
.is-next .check { border-color: #f27fb8; }
.cross-row { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(0,1fr) auto minmax(0,1fr); align-items: center; gap: 6px; margin-top: 8px; }
.op { display: grid; place-items: center; color: var(--pk-faint); }
@media (max-width: 720px) {
  .cross-row { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
  .cross-row .op:first-of-type { display: none; }
  .cross-row .op:last-of-type { grid-column: 1 / -1; transform: rotate(90deg); height: 16px; }
  .cross-row > :last-child { grid-column: 1 / -1; }
}
.cross-row { align-items: stretch !important; }
.cross-row .op { align-self: center; }

</style>
