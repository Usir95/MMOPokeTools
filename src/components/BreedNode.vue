<script setup lang="ts">
import { computed } from 'vue';
import { STATS } from '@/data/breeding';
import { itemName, type TreeNode } from '@/lib/breedingTree';
import { heldSprite } from '@/lib/breedingText';
import { money } from '@/lib/breedingCost';

const props = withDefaults(defineProps<{
  node: TreeNode;
  species: string;
  natureName: string;
  eggGroups: string;
  /** Mostrar el objeto que lleva (como padre). */
  showHeld?: boolean;
  compact?: boolean;
  /** Papel en el cruce: "Madre", "Padre", "Resultado"… (en el árbol no se muestra). */
  role?: string;
  /** Precio aproximado si hay que comprarlo. */
  price?: number;
  /** Paso en el que se vuelve a usar el resultado (null = resultado final). */
  usedIn?: number | null;
}>(), { showHeld: true, compact: false, role: '', price: undefined, usedIn: undefined });

const isLeaf = computed(() => !props.node.parents);
const isResult = computed(() => props.role === 'Resultado');
const kind = computed(() => (isResult.value ? 'res' : props.node.owned ? 'own' : isLeaf.value ? 'buy' : 'step'));
const ribbon = computed(() => ({
  own: 'TUYO',
  buy: 'COMPRAR',
  step: props.node.depth === 0 ? 'FINAL' : `PASO ${props.node.step}`,
  res: props.node.depth === 0 ? 'FINAL' : 'SALE',
}[kind.value]));
const title = computed(() => props.node.owned?.label ?? (props.node.anySpecies ? 'De su grupo' : props.species));
const sub = computed(() => {
  if (props.node.owned) return props.node.owned.where.replace(/\s·\s\d+×31$/, '');
  if (kind.value === 'buy') {
    const parts = [props.node.anySpecies ? props.eggGroups : ''];
    if (props.price) parts.push(`~${money(props.price)}`);
    return parts.filter(Boolean).join(' · ');
  }
  if (kind.value === 'step') return `Sale del paso ${props.node.step}`;
  if (isResult.value && props.usedIn !== undefined) return props.usedIn === null ? 'Tu objetivo terminado' : `Para el paso ${props.usedIn}`;
  return '';
});
const sexIcon = computed(() => (props.node.sex === 'f' ? '♀' : props.node.sex === 'm' ? '♂' : ''));
const short = (id: string) => STATS.find((s) => s.id === id)!.short;
const icon = computed(() => heldSprite(props.node.held));
</script>

<template>
  <div class="bn" :class="[kind, { compact, root: node.depth === 0 && isResult }]">
    <span class="rib">{{ ribbon }}</span>
    <span v-if="role" class="role" :class="node.sex">{{ sexIcon }} {{ role }}</span>
    <strong class="name"><b v-if="!role && sexIcon" class="sex" :class="node.sex">{{ sexIcon }}</b>{{ title }}</strong>
    <small v-if="sub" class="sub">{{ sub }}</small>
    <div class="ivs">
      <span v-for="id in node.ivs" :key="id" class="iv">31 {{ short(id) }}</span>
      <span v-if="node.nature" class="iv nat">{{ natureName }}</span>
      <span v-if="!node.ivs.length && !node.nature" class="iv none">Sin IVs</span>
    </div>
    <div v-if="showHeld && node.held" class="held">
      <img v-if="icon" :src="icon" alt="" />
      <span>{{ itemName(node.held) }}</span>
    </div>
  </div>
</template>

<style scoped>
.bn {
  position: relative; display: flex; min-width: 0; flex-direction: column; gap: 3px;
  padding: 9px 10px 10px; border: 1px solid var(--pk-line); border-radius: 13px; background: var(--pk-surface-2);
}
/* De dónde sale cada uno: tuyo, a comprar, de un paso anterior o el resultado */
.bn.own { border: 1.5px solid #36bd7a; background: color-mix(in srgb, #36bd7a 11%, var(--pk-surface-2)); }
.bn.buy { border: 1.5px dashed #e9b44c; background: color-mix(in srgb, #e9b44c 8%, var(--pk-surface-2)); }
.bn.step { border-color: color-mix(in srgb, #9c7cff 45%, var(--pk-line)); }
.bn.res { background: color-mix(in srgb, var(--pk-surface-2) 80%, transparent); }
.bn.root { border-color: #f27fb8; background: color-mix(in srgb, #f27fb8 12%, var(--pk-surface-2)); }

.rib {
  position: absolute; top: -1px; right: -1px; padding: 3px 8px; border-radius: 0 12px 0 9px;
  font-size: 9.5px; font-weight: 800; letter-spacing: .05em;
}
.own .rib { color: #062014; background: #36bd7a; }
.buy .rib { color: #2a1c02; background: #e9b44c; }
.step .rib { color: #1a0f3a; background: #b9a8ff; }
.res .rib { color: var(--pk-dim); background: var(--pk-surface-3); }
.root .rib { color: #2a0a1c; background: #f6a5cc; }

.role { padding-right: 62px; font-size: 10px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--pk-dim); }
.role.f { color: #f27fb8; }
.role.m { color: #5aa6ff; }
.name { overflow: hidden; padding-right: 58px; font-size: 13.5px; white-space: nowrap; text-overflow: ellipsis; }
.role + .name { padding-right: 0; }
.sex { margin-right: 4px; }
.sex.f { color: #f27fb8; }
.sex.m { color: #5aa6ff; }
.sub { overflow: hidden; color: var(--pk-faint); font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }
.own .sub { color: color-mix(in srgb, #36bd7a 70%, var(--pk-text)); }
.buy .sub { color: color-mix(in srgb, #e9b44c 70%, var(--pk-text)); }

.ivs { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
.iv { padding: 2px 6px; border-radius: 6px; color: #2a0a1c; background: #f6a5cc; font-size: 10.5px; font-weight: 800; white-space: nowrap; }
.iv.nat { color: #06281a; background: #7fe0a8; }
.iv.none { color: var(--pk-faint); background: var(--pk-surface-3); }

.held { display: flex; align-items: center; gap: 7px; margin-top: auto; padding-top: 7px; font-size: 11.5px; font-weight: 700; }
.held img { width: 26px; height: 26px; flex: none; padding: 1px; border-radius: 7px; background: var(--pk-surface-3); image-rendering: pixelated; }
.held span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

.compact { padding: 7px 8px 8px; }
.compact .name { font-size: 12.5px; }
.compact .held img { width: 22px; height: 22px; }
</style>
