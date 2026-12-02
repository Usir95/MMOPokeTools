<script setup lang="ts">
import BreedNode from '@/components/BreedNode.vue';
import type { TreeNode } from '@/lib/breedingTree';

/** Rama del árbol: padres a la izquierda, hijo a la derecha. Se llama a sí misma. */
defineProps<{ node: TreeNode; species: string; natureName: string; eggGroups: string }>();
</script>

<template>
  <div class="branch">
    <div v-if="node.parents" class="kids">
      <div v-for="p in node.parents" :key="p.id" class="kid">
        <BreedTree :node="p" :species="species" :nature-name="natureName" :egg-groups="eggGroups" />
      </div>
    </div>
    <BreedNode class="card" :node="node" :species="species" :nature-name="natureName" :egg-groups="eggGroups" compact />
  </div>
</template>

<style scoped>
.branch { display: flex; align-items: center; }
.card { width: 178px; flex: none; }
.kids { position: relative; display: flex; flex-direction: column; justify-content: center; padding-right: 26px; }
/* Línea del punto medio de los padres hacia el hijo. */
.kids::after { content: ''; position: absolute; top: 50%; right: 0; width: 13px; border-top: 2px solid var(--pk-line); }
.kid { position: relative; display: flex; justify-content: flex-end; padding: 4px 0; }
/* Línea de cada padre hacia la barra vertical. */
.kid::after { content: ''; position: absolute; top: 50%; right: -13px; width: 13px; border-top: 2px solid var(--pk-line); }
/* Media barra vertical: el primero baja, el segundo sube. */
.kid::before { content: ''; position: absolute; right: -13px; border-right: 2px solid var(--pk-line); }
.kid:first-child::before { top: 50%; bottom: 0; }
.kid:last-child::before { top: 0; bottom: 50%; }
</style>
