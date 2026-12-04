<script setup lang="ts">
import { IonIcon } from '@ionic/vue';

defineProps<{
  eyebrow: string;
  title: string;
  description: string;
  icon: string;
  tone: 'blue' | 'purple' | 'green' | 'orange' | 'red' | 'pink';
}>();
</script>

<template>
  <section class="module-hero" :class="tone">
    <span class="hero-icon"><IonIcon :icon="icon" /></span>
    <div class="hero-copy">
      <p>{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <span>{{ description }}</span>
    </div>
    <div class="orb" />
  </section>
</template>

<style scoped>
.module-hero {
  --tone: #6da6ff;
  --tone-light: #8fc0ff;
  position: relative;
  display: flex;
  align-items: center;
  gap: 17px;
  min-height: 116px;
  overflow: hidden;
  margin: 4px 0 18px;
  padding: 21px;
  border: 1px solid color-mix(in srgb, var(--tone) 30%, var(--pk-line));
  border-radius: 23px;
  background:
    radial-gradient(circle at 91% 10%, color-mix(in srgb, var(--tone) 20%, transparent), transparent 31%),
    linear-gradient(135deg, color-mix(in srgb, var(--tone) 17%, var(--pk-surface)), var(--pk-surface));
  box-shadow: 0 18px 42px rgba(0,0,0,.2), inset 0 1px rgba(255,255,255,.07);
}
.module-hero.purple { --tone: #ad83ff; --tone-light: #d0a5ff; }
.module-hero.green { --tone: #43d68a; --tone-light: #82edb3; }
.module-hero.orange { --tone: #f2a84a; --tone-light: #ffd27e; }
.module-hero.red { --tone: #f06972; --tone-light: #ff9ca3; }
.module-hero.pink { --tone: #f27fb8; --tone-light: #ffb3d9; }
.hero-icon {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 62px;
  height: 62px;
  flex: none;
  border-radius: 19px;
  color: #091321;
  background: linear-gradient(145deg, var(--tone-light), var(--tone));
  box-shadow: 0 12px 28px color-mix(in srgb, var(--tone) 28%, transparent), inset 0 1px rgba(255,255,255,.42);
}
.hero-icon ion-icon { font-size: 31px; }
.hero-copy { position: relative; z-index: 1; min-width: 0; }
.hero-copy p { margin: 0 0 3px; color: var(--tone-light); font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.hero-copy h1 { margin: 0; font-size: 27px; font-weight: 700; letter-spacing: -.025em; }
.hero-copy span { display: block; margin-top: 5px; color: var(--pk-dim); font-size: 13px; line-height: 1.4; }
.orb { position: absolute; right: -36px; bottom: -75px; width: 165px; height: 165px; border: 20px solid rgba(255,255,255,.035); border-radius: 50%; }

@media (max-width: 520px) {
  .module-hero { min-height: 96px; padding: 16px; border-radius: 20px; }
  .hero-icon { width: 52px; height: 52px; border-radius: 16px; }
  .hero-icon ion-icon { font-size: 26px; }
  .hero-copy h1 { font-size: 22px; }
  .hero-copy span { display: none; }
}

/* Celular en horizontal: poco alto, así que el encabezado se reduce a una línea. */
@media (orientation: landscape) and (max-height: 500px) {
  .module-hero { min-height: 0; margin: 0 0 10px; padding: 8px 12px; gap: 11px; border-radius: 16px; }
  .hero-icon { width: 36px; height: 36px; border-radius: 11px; }
  .hero-icon ion-icon { font-size: 19px; }
  .hero-copy p, .hero-copy span, .orb { display: none; }
  .hero-copy h1 { font-size: 19px; }
}
</style>
