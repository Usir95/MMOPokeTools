<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { trophyOutline, flashOutline, peopleOutline, eggOutline, bulbOutline, arrowForwardOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import { STATS, NATURE_BY_ID } from '@/data/breeding';
import {
  RED_TEAM, RED_TIPS, RED_GENS, RED_OPENERS, RED_CREDITS, MON, EMBOAR_ID, SIGUE_EMBOAR_TEXT, STAT_ORDER,
  type RedMember,
} from '@/data/redGuide';

const router = useRouter();
const sprite = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
const nameOf = (id: number) => MON[id] ?? RED_TEAM.find((m) => m.id === id)?.name ?? `#${id}`;

/* ---- estado recordado ---------------------------------------------- */
const KEY = 'pokeapp.red';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') as { tab?: string; opener?: number | null; gen?: number }; } catch { return {}; } })();
const tab = ref<'combate' | 'equipo'>(saved.tab === 'equipo' ? 'equipo' : 'combate');
const opener = ref<number | null>(typeof saved.opener === 'number' ? saved.opener : null);
const gen = ref<number>(saved.gen && saved.gen >= 1 && saved.gen <= 5 ? saved.gen : 1);
watch([tab, opener, gen], () => {
  try { localStorage.setItem(KEY, JSON.stringify({ tab: tab.value, opener: opener.value, gen: gen.value })); } catch { /* sin almacenamiento */ }
});

/* ---- combate ----------------------------------------------------------- */
const genLabel = (gens: number[]) => (gens.length > 1 ? `Gen ${gens.join(' o ')}` : `Gen ${gens[0]}`);

function pickOpener(id: number) {
  opener.value = opener.value === id ? null : id;
  const o = RED_OPENERS.find((x) => x.id === id);
  if (opener.value !== null && o && !o.gens.includes(gen.value)) gen.value = o.gens[0];
}

/** Aperturas que corresponden al Pokémon elegido (Pikachu tiene dos). */
const openings = computed(() => {
  if (opener.value === null) return [];
  return RED_GENS.flatMap((g) => g.leads
    .filter((l) => l.mons.includes(opener.value!))
    .map((l) => ({ gen: g.gen, lead: l })));
});
const emboarSteps = RED_GENS.find((g) => g.gen === 5)!.leads.find((l) => l.mons.includes(EMBOAR_ID))!.steps;
const ambiguous = computed(() => openings.value.length > 1);
const genData = computed(() => RED_GENS.find((g) => g.gen === gen.value)!);

/* ---- equipo ------------------------------------------------------------- */
const fmt = (v: number | null) => (v === null ? '—' : String(v));

/** Manda el Pokémon al planificador de Crianza como objetivo. */
function breed(m: RedMember) {
  const ivs = STAT_ORDER.filter((_, i) => m.ivs[i] === 31);
  const goal = {
    species: { id: m.id, name: m.name, eggGroups: m.eggGroups, genderRate: m.genderRate },
    ivs,
    nature: NATURE_BY_ID.has(m.natureId) ? m.natureId : '',
    gender: 'any',
    alpha: false,
  };
  try {
    localStorage.setItem('pokeapp.breeding.goal', JSON.stringify(goal));
    localStorage.setItem('pokeapp.breeding.tab', 'plan');
  } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event('pokeapp:breeding-goal'));
  void router.push('/crianza');
}
</script>

<template>
  <IonPage>
    <IonContent>
      <div class="pk-pad">
        <ModuleHero
          eyebrow="Revancha" title="Red"
          description="Cómo vencer todas sus variantes con un mismo equipo."
          :icon="trophyOutline" tone="red"
        />

        <nav class="tabs" role="tablist" aria-label="Secciones de Red">
          <button type="button" role="tab" :aria-selected="tab === 'combate'" :class="{ on: tab === 'combate' }" @click="tab = 'combate'">
            <IonIcon :icon="flashOutline" /> Combate
          </button>
          <button type="button" role="tab" :aria-selected="tab === 'equipo'" :class="{ on: tab === 'equipo' }" @click="tab = 'equipo'">
            <IonIcon :icon="peopleOutline" /> Equipo
          </button>
        </nav>

        <!-- ================= COMBATE ================= -->
        <template v-if="tab === 'combate'">
          <section class="panel">
            <header class="panel-head">
              <h2>¿Con quién abre Red?</h2>
              <span class="head-note">Toca su primer Pokémon</span>
            </header>
            <div class="openers">
              <button
                v-for="o in RED_OPENERS" :key="o.id" type="button" class="tile"
                :class="{ on: opener === o.id }" :aria-pressed="opener === o.id" @click="pickOpener(o.id)"
              >
                <img :src="sprite(o.id)" alt="" loading="lazy" />
                <strong>{{ nameOf(o.id) }}</strong>
                <small>{{ genLabel(o.gens) }}</small>
              </button>
            </div>
          </section>

          <section v-if="opener !== null" class="panel">
            <header class="panel-head">
              <h2>Apertura contra {{ nameOf(opener) }}</h2>
              <span class="gen-badge">{{ genLabel(openings.map((o) => o.gen)) }}</span>
            </header>
            <p v-if="ambiguous" class="note">
              <IonIcon :icon="bulbOutline" />
              <span>Pikachu abre en Gen 1 y en Gen 5. Haz Intercambio y Teletransporte: el Pokémon que entre te dice cuál es.</span>
            </p>
            <div class="openings" :class="{ two: ambiguous }">
              <div v-for="o in openings" :key="o.gen" class="opening">
                <div class="opening-head">
                  <span class="mini-sprites"><img v-for="id in o.lead.mons" :key="id" :src="sprite(id)" alt="" /></span>
                  <strong>Gen {{ o.gen }}</strong>
                </div>
                <ol class="steps">
                  <template v-for="(s, i) in o.lead.steps" :key="i">
                    <li v-if="s !== SIGUE_EMBOAR_TEXT">{{ s }}</li>
                    <template v-else>
                      <li class="then">Después, igual que contra Emboar:</li>
                      <li v-for="(e, j) in emboarSteps" :key="`e${j}`" class="sub">{{ e }}</li>
                    </template>
                  </template>
                </ol>
              </div>
            </div>
          </section>

          <section class="panel">
            <header class="panel-head">
              <h2>Resto del combate</h2>
              <div class="seg gens" role="tablist" aria-label="Generación">
                <button v-for="g in RED_GENS" :key="g.gen" type="button" role="tab" :aria-selected="gen === g.gen" :class="{ on: gen === g.gen }" @click="gen = g.gen">Gen {{ g.gen }}</button>
              </div>
            </header>
            <div v-for="s in genData.sections" :key="s.title" class="section">
              <h3>{{ s.title }}</h3>
              <div class="targets">
                <div v-for="t in s.targets" :key="`${s.title}-${t.id}`" class="tile static">
                  <img :src="sprite(t.id)" alt="" loading="lazy" />
                  <strong>{{ nameOf(t.id) }}</strong>
                  <small :class="{ act: !!t.action }">{{ t.action ?? s.title.replace('Ataca con ', '') }}</small>
                </div>
              </div>
            </div>
          </section>
        </template>

        <!-- ================= EQUIPO ================= -->
        <template v-else>
          <section class="panel">
            <header class="panel-head"><h2>Antes de empezar</h2></header>
            <div class="tips">
              <p v-for="t in RED_TIPS" :key="t" class="note"><IonIcon :icon="bulbOutline" /><span>{{ t }}</span></p>
            </div>
          </section>

          <div class="team">
            <article v-for="m in RED_TEAM" :key="m.id" class="panel member">
              <header class="member-head">
                <img :src="sprite(m.id)" alt="" />
                <div><h2>{{ m.name }}</h2><small>Nv. 100</small></div>
              </header>
              <dl class="facts">
                <div><dt>Objeto</dt><dd>{{ m.item }}</dd></div>
                <div><dt>Habilidad</dt><dd>{{ m.ability }}</dd></div>
                <div><dt>Naturaleza</dt><dd>{{ m.nature }}</dd></div>
              </dl>
              <div class="statrow">
                <span class="row-label">IVs</span>
                <span v-for="(st, i) in STATS" :key="st.id" class="stat" :class="{ on: m.ivs[i] === 31 }"><small>{{ st.short }}</small>{{ fmt(m.ivs[i]) }}</span>
              </div>
              <div class="statrow">
                <span class="row-label">EVs</span>
                <span v-for="(st, i) in STATS" :key="st.id" class="stat" :class="{ ev: !!m.evs[i] }"><small>{{ st.short }}</small>{{ fmt(m.evs[i]) }}</span>
              </div>
              <div class="moves">
                <span v-for="mv in m.moves" :key="mv">{{ mv }}</span>
              </div>
              <p class="iv-note">{{ m.ivNote ?? '' }}</p>
              <button class="breed" type="button" @click="breed(m)">
                <IonIcon :icon="eggOutline" /> Planificar su crianza <IonIcon class="go" :icon="arrowForwardOutline" />
              </button>
            </article>
          </div>

          <p class="credits">{{ RED_CREDITS }}</p>
        </template>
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
.panel + .panel, .tabs + .panel { margin-top: 14px; }
.panel-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
.panel-head h2 { margin: 0; font-size: 20px; }
.head-note { margin-left: auto; color: var(--pk-faint); font-size: 12px; }

.tabs {
  position: sticky; top: 6px; z-index: 5; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px;
  margin-bottom: 14px; padding: 4px; border: 1px solid var(--pk-line); border-radius: 15px;
  background: color-mix(in srgb, var(--pk-surface) 92%, transparent); backdrop-filter: blur(12px);
}
.tabs button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px;
  border: 0; border-radius: 11px; color: var(--pk-dim); background: transparent; font: inherit; font-size: 13.5px; font-weight: 800; cursor: pointer;
}
.tabs button.on { color: #fff; background: linear-gradient(135deg, #ff8f97, #e85f69); }

.seg { display: grid; gap: 4px; padding: 4px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2); }
.seg button { min-height: 34px; border: 0; border-radius: 9px; color: var(--pk-dim); background: transparent; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.seg button.on { color: var(--pk-text); background: var(--pk-surface-3); box-shadow: 0 3px 9px rgba(0,0,0,.18); }
.seg.gens { margin-left: auto; width: 360px; max-width: 100%; grid-template-columns: repeat(5, minmax(0, 1fr)); }

.tile {
  display: flex; min-width: 0; flex-direction: column; align-items: center; gap: 1px; padding: 6px 6px 9px;
  border: 1px solid var(--pk-line); border-radius: 14px; color: var(--pk-text); background: var(--pk-surface-2); font: inherit; text-align: center;
}
button.tile { cursor: pointer; transition: border-color .15s, background .15s, transform .1s; }
button.tile:active { transform: scale(.97); }
.tile img { width: 72px; height: 72px; image-rendering: pixelated; }
.tile strong { overflow: hidden; width: 100%; font-size: 12.5px; white-space: nowrap; text-overflow: ellipsis; }
.tile small { color: var(--pk-faint); font-size: 10.5px; }
.tile small.act { color: #ff9ca3; font-weight: 700; }
.tile.on { border-color: #e85f69; background: color-mix(in srgb, #e85f69 16%, var(--pk-surface-2)); }
.openers { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }

.gen-badge { padding: 4px 10px; border-radius: 99px; color: #fff; background: #e85f69; font-size: 12px; font-weight: 800; }
.note { display: flex; gap: 8px; margin: 0 0 10px; padding: 9px 11px; border-radius: 11px; color: var(--pk-dim); font-size: 13px; line-height: 1.45; background: color-mix(in srgb, var(--pk-gold) 10%, var(--pk-surface-2)); }
.note ion-icon { flex: none; margin-top: 2px; color: var(--pk-gold); }
.openings { display: grid; gap: 10px; }
.openings.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.opening { padding: 12px; border: 1px solid var(--pk-line); border-radius: 14px; background: var(--pk-surface-2); }
.opening-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.opening-head strong { color: #ff9ca3; font-size: 13px; }
.mini-sprites { display: flex; }
.mini-sprites img { width: 48px; height: 48px; margin-right: -8px; image-rendering: pixelated; }
.steps { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; counter-reset: s; }
.steps li { position: relative; padding: 9px 11px 9px 40px; border-radius: 11px; font-size: 14px; line-height: 1.4; background: var(--pk-surface); counter-increment: s; }
.steps li::before {
  content: counter(s); position: absolute; top: 8px; left: 10px; display: grid; place-items: center; width: 22px; height: 22px;
  border-radius: 7px; color: #fff; background: #e85f69; font-size: 12px; font-weight: 800;
}
.steps li.then { padding-left: 11px; color: var(--pk-faint); font-size: 12px; background: none; counter-increment: none; }
.steps li.then::before { display: none; }
.steps li.sub { margin-left: 14px; }

.section + .section { margin-top: 14px; }
.section h3 { margin: 0 0 8px; color: var(--pk-faint); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.targets { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.targets .tile { width: calc((100% - 24px) / 4); }

.tips .note:last-child { margin-bottom: 0; }
.team { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 14px; }
.team .panel + .panel { margin-top: 0; }
.member { display: flex; flex-direction: column; }
.member-head { display: flex; align-items: center; gap: 10px; }
.member-head img { width: 64px; height: 64px; flex: none; border-radius: 16px; background: var(--pk-surface-2); image-rendering: pixelated; }
.member-head h2 { margin: 0; font-size: 18px; }
.member-head small { color: var(--pk-faint); font-size: 12px; }
.facts { display: grid; gap: 4px; margin: 12px 0 0; }
.facts div { display: flex; justify-content: space-between; gap: 10px; padding: 6px 10px; border-radius: 9px; background: var(--pk-surface-2); }
.facts dt { color: var(--pk-faint); font-size: 12px; }
.facts dd { margin: 0; font-size: 12.5px; font-weight: 700; text-align: right; }
.statrow { display: grid; grid-template-columns: 34px repeat(6, minmax(0, 1fr)); align-items: center; gap: 3px; margin-top: 8px; }
.row-label { color: var(--pk-faint); font-size: 10.5px; font-weight: 800; }
.stat { display: flex; flex-direction: column; align-items: center; padding: 3px 0; border-radius: 7px; color: var(--pk-faint); background: var(--pk-surface-2); font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; }
.stat small { font-size: 8.5px; font-weight: 700; opacity: .8; }
.stat.on { color: #2a0a1c; background: #f6a5cc; }
.stat.ev { color: #10261a; background: #7fe0a8; }
.moves { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; margin-top: 10px; }
.moves span { display: flex; align-items: center; justify-content: center; min-height: 36px; padding: 4px 6px; border: 1px solid var(--pk-line); border-radius: 9px; font-size: 11.5px; font-weight: 700; line-height: 1.15; text-align: center; }
.iv-note { min-height: 16px; margin: 8px 0 10px; color: var(--pk-faint); font-size: 10.5px; line-height: 1.4; }
.breed {
  display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; min-height: 40px; margin-top: auto;
  border: 1px solid color-mix(in srgb, #f27fb8 50%, var(--pk-line)); border-radius: 11px; color: var(--pk-text);
  background: color-mix(in srgb, #f27fb8 12%, var(--pk-surface-2)); font: inherit; font-size: 12.5px; font-weight: 800; cursor: pointer;
}
.breed ion-icon { color: #f27fb8; }
.breed .go { opacity: .6; }
.credits { margin: 14px 2px 0; color: var(--pk-faint); font-size: 11px; line-height: 1.5; }

@media (max-width: 900px) { .team { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .openers { gap: 4px; }
  .openers .tile { padding: 2px; border-radius: 11px; }
  .openers .tile img { width: 100%; height: auto; aspect-ratio: 1; }
  .openers .tile strong, .openers .tile small { display: none; }
  .targets .tile img { width: 56px; height: 56px; }
  .targets .tile strong { font-size: 11.5px; }
  .openings.two { grid-template-columns: minmax(0, 1fr); }
  .seg.gens { width: 100%; margin-left: 0; }
  .team { grid-template-columns: minmax(0, 1fr); }
  .head-note { display: none; }
}
html.pk-light .tile small.act, html.pk-light .opening-head strong { color: #c52e3a; }
</style>
