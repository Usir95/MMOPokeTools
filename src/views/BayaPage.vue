<script setup lang="ts">
import { computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent,
} from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';
import { BERRIES, BERRY_BY_ID } from '@/data/berries';
import { CRAFTS } from '@/data/crafts';
import { seedOptions, seedSources } from '@/lib/seeds';
import SeedChips from '@/components/SeedChips.vue';
import BerryIcon from '@/components/BerryIcon.vue';

const route = useRoute();
const router = useRouter();
const berry = computed(() => BERRY_BY_ID.get(String(route.params.id))!);
const options = computed(() => seedOptions(berry.value.flavors));

/** De qué bayas se cosecha cada semilla de la combinación recomendada. */
const sources = computed(() =>
  (options.value[0] ?? []).map((seed) => ({
    seed,
    from: seedSources(seed, BERRIES)
      .filter((b) => b.id !== berry.value.id)
      .slice(0, 3),
  })),
);

const usedBy = computed(() =>
  CRAFTS.filter((c) => c.ingredients.some((i) => i.id === berry.value.id)),
);
</script>

<template>
  <IonPage>
    <IonHeader class="ion-no-border">
      <IonToolbar>
        <IonButtons slot="start"><IonBackButton default-href="/recetario" text="" /></IonButtons>
        <IonTitle>{{ berry.es }}</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <div class="pk-pad">
        <div class="split">
          <div class="side">
            <div class="hero">
              <BerryIcon :id="berry.id" :name="berry.es" size="lg" />
              <div class="hero-copy">
                <p class="eyebrow">Baya</p>
                <h1>{{ berry.es }}</h1>
                <p class="en">{{ berry.en }} Berry</p>
                <p class="effect">{{ berry.effect }}</p>
              </div>
            </div>

            <div class="stats">
              <div class="stat">
                <span class="n">{{ berry.hours }} h</span>
                <span class="l">Crecimiento</span>
              </div>
              <div class="stat">
                <span class="n">{{ berry.yieldMin }}–{{ berry.yieldMax }}</span>
                <span class="l">Bayas por parcela</span>
              </div>
            </div>
          </div>
          <div>
            <h2 class="pk-h">Qué plantar</h2>
            <div class="pk-card">
              <div v-for="(opt, i) in options" :key="i" class="opt">
                <SeedChips :seeds="opt" />
                <span v-if="i === 0 && options.length > 1" class="tag">recomendada</span>
              </div>
              <p v-if="options.length > 1" class="pk-muted alt">
                Cualquiera de estas combinaciones da la misma baya. Una semilla Muy vale por dos Simples.
              </p>
            </div>

            <h2 class="pk-h">De dónde salen las semillas</h2>
            <div class="pk-card">
              <div v-for="(s, i) in sources" :key="i" class="from">
                <SeedChips :seeds="[s.seed]" />
                <p class="pick">
                  <span>Cosecha</span>
                  <button v-for="b in s.from" :key="b.id" class="bl" @click="router.push(`/baya/${b.id}`)">
                    {{ b.es }} <em>{{ b.hours }} h</em>
                  </button>
                </p>
              </div>
              <p class="pk-muted alt">
                La herramienta de recolección consume la baya y te devuelve semillas de sus sabores.
                Las Muy solo salen de bayas con ese sabor bien cargado.
              </p>
            </div>

            <template v-if="usedBy.length">
              <h2 class="pk-h">Se usa para</h2>
              <div class="links">
                <button v-for="c in usedBy" :key="c.id" class="link" @click="router.push(`/objeto/${c.id}`)">
                  {{ c.es }}
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.hero { display: flex; align-items: center; gap: 18px; margin: 2px 0 22px; padding: 10px 4px; }
.hero-copy { min-width: 0; }
.hero h1 { font-size: 32px; font-weight: 700; margin: 0; letter-spacing: -0.03em; }
.hero .eyebrow { margin: 0 0 2px; color: var(--pk-accent); font-size: 10px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.hero .en { margin: 3px 0 0; font-size: 13px; color: var(--pk-faint); }
.hero .effect { margin: 9px 0 0; font-size: 14px; color: var(--pk-dim); line-height: 1.45; }

.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; }
.stat {
  background: var(--pk-surface);
  border: 1px solid var(--pk-line);
  border-radius: var(--pk-radius);
  padding: 13px 12px;
  text-align: center;
}
.stat .n { display: block; font-size: 19px; font-weight: 700; font-variant-numeric: tabular-nums; }
.stat .l { display: block; margin-top: 4px; font-size: 10.5px; color: var(--pk-faint); text-transform: uppercase; letter-spacing: 0.05em; }

.opt { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
.opt + .opt { margin-top: 11px; padding-top: 11px; border-top: 1px solid var(--pk-line); }
.tag { font-size: 10.5px; color: var(--pk-ok); font-weight: 650; letter-spacing: 0.04em; text-transform: uppercase; }
.alt { margin: 12px 0 0; }

.from + .from { margin-top: 11px; padding-top: 11px; border-top: 1px solid var(--pk-line); }
.pick { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin: 9px 0 0; }
.pick > span { font-size: 12.5px; color: var(--pk-faint); }
.bl {
  background: var(--pk-surface-2); border: 1px solid var(--pk-line);
  border-radius: 999px; padding: 5px 11px; font: inherit; font-size: 12.5px;
  font-weight: 600; color: var(--pk-text); cursor: pointer;
}
.bl em { font-style: normal; font-weight: 500; color: var(--pk-faint); }

.links { display: flex; flex-wrap: wrap; gap: 8px; }
.link {
  background: var(--pk-surface); border: 1px solid var(--pk-line);
  border-radius: 999px; padding: 8px 15px; font: inherit; font-size: 13.5px;
  font-weight: 600; color: var(--pk-accent); cursor: pointer;
}

/* Tableta horizontal y PC: la ficha a la izquierda y los detalles a la derecha. */
.split { display: grid; gap: 0 22px; align-items: start; }
.split > div { min-width: 0; }
@media (min-width: 900px), (orientation: landscape) and (max-height: 500px) {
  .split { grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); }
  .split > .side { position: sticky; top: 12px; }
}
</style>
