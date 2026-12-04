<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonInput,
} from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';
import { CRAFT_BY_ID, MATERIAL_BY_ID, NPC_LABEL } from '@/data/crafts';
import { BERRY_BY_ID } from '@/data/berries';
import { expand, toPlots, nameOf, fmt } from '@/lib/calc';
import SeedChips from '@/components/SeedChips.vue';

const route = useRoute();
const router = useRouter();
const craft = computed(() => CRAFT_BY_ID.get(String(route.params.id))!);

const qty = ref(1);
const n = computed(() => Math.max(1, Math.floor(Number(qty.value) || 1)));
const needs = computed(() => expand(craft.value.id, n.value));

const plots = computed(() =>
  [...needs.value.berries].map(([id, amount]) => toPlots(BERRY_BY_ID.get(id)!, amount, 'min')),
);

/** El polvo sale de machacar bayas cualesquiera; las de 16 h son las más rápidas. */
const powderPlots = computed(() => {
  if (!needs.value.powder) return null;
  return toPlots(BERRY_BY_ID.get('cheri')!, needs.value.powder, 'min');
});
</script>

<template>
  <IonPage>
    <IonHeader class="ion-no-border">
      <IonToolbar>
        <IonButtons slot="start"><IonBackButton default-href="/recetario" text="" /></IonButtons>
        <IonTitle>{{ craft.es }}</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <div class="pk-pad">
        <div class="split">
          <div class="side">
            <div class="hero">
              <h1>{{ craft.es }}</h1>
              <p class="en">{{ craft.en }}</p>
              <p class="effect">{{ craft.effect }}</p>
              <span class="pk-chip">{{ NPC_LABEL[craft.npc] }}</span>
            </div>

            <div v-if="craft.warn" class="pk-warn">
              <span>⚠</span>
              <span>{{ craft.warn }}</span>
            </div>

            <h2 class="pk-h">Receta</h2>
            <div class="pk-card">
              <div v-if="craft.powder" class="pk-row">
                <span class="k">Polvo de Baya</span><span class="v">{{ craft.powder }}</span>
              </div>
              <div v-for="i in craft.ingredients" :key="i.id" class="pk-row">
                <span class="k">{{ nameOf(i.id) }}</span><span class="v">{{ i.qty }}</span>
              </div>
              <div v-if="craft.makes > 1" class="pk-row">
                <span class="k">Salen</span><span class="v ok">{{ craft.makes }}</span>
              </div>
            </div>
          </div>
          <div>
            <h2 class="pk-h">Cuánto necesito</h2>
            <div class="qty">
              <span>Quiero fabricar</span>
              <IonInput v-model="qty" type="number" inputmode="numeric" min="1" />
            </div>

            <div class="pk-card total">
              <div v-if="needs.powder" class="pk-row">
                <span class="k">Polvo de Baya</span>
                <span class="v big">{{ fmt(needs.powder) }}</span>
              </div>
              <div v-for="[id, amount] in needs.berries" :key="id" class="pk-row">
                <span class="k">{{ nameOf(id) }}</span>
                <span class="v big">{{ fmt(amount) }}</span>
              </div>
              <div v-for="[id, amount] in needs.materials" :key="id" class="pk-row">
                <span class="k">{{ nameOf(id) }}</span>
                <span class="v big">{{ fmt(amount) }}</span>
              </div>
            </div>

            <template v-if="powderPlots || plots.length">
              <h2 class="pk-h">Qué hay que plantar</h2>

              <div v-if="powderPlots" class="pk-card">
                <p class="pk-label">{{ fmt(needs.powder) }} polvo = {{ fmt(needs.powder) }} bayas cualesquiera</p>
                <div class="pk-row">
                  <span class="k">Parcelas de baya de 16 h</span>
                  <span class="v">{{ fmt(powderPlots.plots) }}</span>
                </div>
                <div class="seeds-block">
                  <SeedChips :seeds="powderPlots.totalSeeds" />
                </div>
                <p class="pk-muted note">Vale cualquier baya. Las de 16 h son las más rápidas y solo piden un riego.</p>
              </div>

              <div v-for="p in plots" :key="p.berry.id" class="pk-card">
                <p class="pk-label">{{ fmt(p.berries) }} {{ p.berry.es }} · {{ p.berry.hours }} h</p>
                <div class="pk-row">
                  <span class="k">Parcelas</span>
                  <span class="v">{{ fmt(p.plots) }}</span>
                </div>
                <div class="seeds-block">
                  <SeedChips :seeds="p.totalSeeds" />
                </div>
              </div>

              <p class="pk-muted foot">
                Las parcelas se calculan con el rendimiento mínimo, así nunca te quedas corto.
                Un personaje tiene 33 parcelas en Hoenn y 156 en Unova
                (72 Mistralton + 84 Santuario Abundante).
              </p>
            </template>

            <template v-if="needs.materials.size">
              <h2 class="pk-h">Dónde conseguir lo demás</h2>
              <div class="pk-card">
                <div v-for="[id] in needs.materials" :key="id" class="src">
                  <strong>{{ nameOf(id) }}</strong>
                  <span>{{ MATERIAL_BY_ID.get(id)?.source ?? '—' }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.hero { margin-bottom: 16px; }
.hero h1 { font-size: 27px; font-weight: 750; margin: 0; letter-spacing: -0.02em; }
.hero .en { margin: 3px 0 0; font-size: 13px; color: var(--pk-faint); }
.hero .effect { margin: 10px 0 11px; font-size: 14.5px; color: var(--pk-dim); line-height: 1.5; }

.qty { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.qty > span { font-size: 14px; color: var(--pk-dim); white-space: nowrap; }
ion-input {
  --background: var(--pk-surface);
  --color: var(--pk-text);
  --padding-start: 12px;
  --border-radius: 10px;
  border: 1px solid var(--pk-line);
  border-radius: 10px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
}

.total .v.big { font-size: 18px; }
.v.ok { color: var(--pk-ok); }

.seeds-block { margin-top: 11px; }
.note { margin: 11px 0 0; }
.foot { margin: -2px 2px 0; }

.src { padding: 8px 0; font-size: 13.5px; }
.src + .src { border-top: 1px solid var(--pk-line); }
.src strong { display: block; font-weight: 650; margin-bottom: 2px; }
.src span { color: var(--pk-dim); }

/* Tableta horizontal y PC: la ficha a la izquierda y los detalles a la derecha. */
.split { display: grid; gap: 0 22px; align-items: start; }
.split > div { min-width: 0; }
@media (min-width: 900px), (orientation: landscape) and (max-height: 500px) {
  .split { grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); }
  .split > .side { position: sticky; top: 12px; }
}
</style>
