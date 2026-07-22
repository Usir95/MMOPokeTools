<script setup lang="ts">
import type { Seed } from '@/types';
import { seedLabel } from '@/lib/seeds';

defineProps<{ seeds: Seed[] }>();
</script>

<template>
  <div class="pk-seeds">
    <span
      v-for="(s, i) in seeds"
      :key="i"
      class="pk-seed"
      :class="{ muy: s.muy }"
      :style="{ '--c': `var(--pk-${s.flavor})` }"
    >
      <i class="dot" />
      <span class="n">{{ s.qty }}</span>
      {{ seedLabel(s) }}
    </span>
  </div>
</template>
