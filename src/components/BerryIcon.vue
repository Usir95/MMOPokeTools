<script setup lang="ts">
import { ref, watch } from 'vue';
import { berrySprite } from '@/lib/sprites';

const props = withDefaults(defineProps<{ id: string; name: string; size?: 'sm' | 'md' | 'lg' }>(), {
  size: 'md',
});

const failed = ref(false);
watch(() => props.id, () => { failed.value = false; });
</script>

<template>
  <span class="berry-icon" :class="size" aria-hidden="true">
    <img v-if="!failed" :src="berrySprite(id)" :alt="name" loading="lazy" @error="failed = true" />
    <span v-else class="fallback">●</span>
  </span>
</template>

<style scoped>
.berry-icon {
  display: grid;
  place-items: center;
  flex: none;
  border: 1px solid color-mix(in srgb, var(--pk-accent) 18%, var(--pk-line));
  border-radius: 16px;
  background:
    radial-gradient(circle at 32% 25%, rgba(255,255,255,.11), transparent 42%),
    linear-gradient(145deg, var(--pk-surface-3), var(--pk-surface-2));
  box-shadow: inset 0 1px rgba(255,255,255,.04), 0 7px 18px rgba(0,0,0,.18);
}
.berry-icon.sm { width: 42px; height: 42px; border-radius: 13px; }
.berry-icon.md { width: 54px; height: 54px; }
.berry-icon.lg { width: 96px; height: 96px; border-radius: 26px; }
img { width: 76%; height: 76%; object-fit: contain; image-rendering: pixelated; filter: drop-shadow(0 5px 5px rgba(0,0,0,.3)); }
.lg img { width: 80%; height: 80%; }
.fallback { color: var(--pk-accent); font-size: 22px; opacity: .65; }
</style>
