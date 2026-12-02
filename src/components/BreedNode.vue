<script setup lang="ts">
import { computed } from 'vue';
import { STATS } from '@/data/breeding';
import { itemName, type TreeNode } from '@/lib/breedingTree';

const props = withDefaults(defineProps<{
  node: TreeNode;
  species: string;
  natureName: string;
  eggGroups: string;
  /** Mostrar el objeto que lleva (como padre). */
  showHeld?: boolean;
  compact?: boolean;
}>(), { showHeld: true, compact: false });

const isLeaf = computed(() => !props.node.parents);
const title = computed(() => props.node.owned?.label ?? (props.node.anySpecies ? 'De su grupo' : props.species));
const sub = computed(() => props.node.owned?.where ?? (props.node.anySpecies ? props.eggGroups : ''));
const sexIcon = computed(() => (props.node.sex === 'f' ? '♀' : props.node.sex === 'm' ? '♂' : ''));
</script>

<template>
  <div class="bn" :class="{ leaf: isLeaf && !node.owned, owned: !!node.owned, compact, root: node.depth === 0 }">
    <div class="top">
      <span class="who">
        <b v-if="sexIcon" class="sex" :class="node.sex">{{ sexIcon }}</b>
        <strong>{{ title }}</strong>
      </span>
      <em v-if="node.owned" class="badge mine">Tuyo</em>
      <em v-else-if="isLeaf" class="badge buy">Conseguir</em>
      <em v-else class="badge step">{{ node.depth === 0 ? 'Final' : `Paso ${node.step}` }}</em>
    </div>
    <small v-if="sub" class="sub">{{ sub }}</small>
    <div class="pips">
      <span v-for="s in STATS" :key="s.id" :class="{ on: node.ivs.includes(s.id) }">{{ s.short }}</span>
      <span v-if="node.nature" class="nat">{{ natureName }}</span>
    </div>
    <div v-if="showHeld && node.held" class="held" :class="node.held.type">
      lleva <strong>{{ itemName(node.held) }}</strong>
    </div>
  </div>
</template>

<style scoped>
.bn {
  min-width: 0; padding: 9px 10px; border: 1px solid var(--pk-line); border-radius: 13px;
  background: var(--pk-surface-2);
}
.bn.leaf { border-style: dashed; background: color-mix(in srgb, var(--pk-surface-2) 70%, transparent); }
.bn.root { border-color: #f27fb8; background: color-mix(in srgb, #f27fb8 14%, var(--pk-surface-2)); }
.top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.who { display: flex; min-width: 0; align-items: center; gap: 5px; }
.who strong { overflow: hidden; font-size: 12.5px; white-space: nowrap; text-overflow: ellipsis; }
.sex { flex: none; font-size: 13px; }
.sex.f { color: #f27fb8; }
.sex.m { color: #5aa6ff; }
.badge { flex: none; padding: 2px 6px; border-radius: 99px; font-size: 9px; font-style: normal; font-weight: 800; white-space: nowrap; }
.badge.buy { color: var(--pk-dim); background: var(--pk-surface-3); }
.badge.mine { color: #062014; background: #6fdca0; }
.bn.owned { border-color: color-mix(in srgb, var(--pk-ok) 55%, var(--pk-line)); background: color-mix(in srgb, var(--pk-ok) 10%, var(--pk-surface-2)); }
.badge.step { color: #2a0a1c; background: #f6a5cc; }
.sub { display: block; margin-top: 1px; overflow: hidden; color: var(--pk-faint); font-size: 10px; white-space: nowrap; text-overflow: ellipsis; }
.pips { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 7px; }
.pips span {
  min-width: 27px; padding: 2px 0; border-radius: 5px; text-align: center; font-size: 9px; font-weight: 800;
  color: var(--pk-faint); background: var(--pk-surface-3); opacity: .55;
}
.pips span.on { color: #2a0a1c; background: #f6a5cc; opacity: 1; }
.pips span.nat { padding: 2px 6px; color: #10261a; background: #7fe0a8; opacity: 1; }
.held { margin-top: 7px; color: var(--pk-faint); font-size: 10.5px; }
.held strong { color: var(--pk-text); }
.held.piedra strong { color: var(--pk-ok); }
.compact { padding: 7px 8px; }
.compact .pips { margin-top: 5px; }
.compact .pips span { min-width: 23px; font-size: 8.5px; }
.compact .held { margin-top: auto; font-size: 10px; }
.bn { display: flex; flex-direction: column; }
.held { margin-top: auto; padding-top: 7px; }
.compact .held { padding-top: 5px; }
</style>
