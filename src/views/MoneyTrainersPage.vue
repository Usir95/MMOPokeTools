<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { cashOutline, locationOutline, timeOutline, trophyOutline, walletOutline } from 'ionicons/icons';
import ModuleHero from '@/components/ModuleHero.vue';
import { REGION_LABEL, type Region } from '@/data/evSpots';
import { MONEY_BOOSTS, MONEY_TRAINERS, type MoneyBoost } from '@/data/moneyTrainers';

const regions: Region[] = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova'];
const boosts: MoneyBoost[] = ['none', 'amulet', 'riches'];
const region = ref<Region>('kanto');
const boost = ref<MoneyBoost>('amulet');
const trainers = computed(() => MONEY_TRAINERS[region.value]);
const payout = (base: number) => Math.round(base * MONEY_BOOSTS[boost.value].multiplier);
const total = computed(() => trainers.value.reduce((sum, trainer) => sum + payout(trainer.payout), 0));
const money = (value: number) => `$${value.toLocaleString('es-MX')}`;
</script>

<template>
  <IonPage><IonContent><div class="pk-pad money-page">
    <ModuleHero eyebrow="Farmeo de Pokéyen" title="Entrenadores con más dinero" description="Localiza las revanchas más rentables de cada región y calcula su recompensa." :icon="cashOutline" tone="orange" />
    <section class="filters">
      <label>Región</label><div class="tabs"><button v-for="item in regions" :key="item" :class="{ active: region === item }" @click="region = item">{{ REGION_LABEL[item] }}</button></div>
      <label>Bonificador</label><div class="tabs"><button v-for="item in boosts" :key="item" :class="{ active: boost === item }" @click="boost = item">{{ MONEY_BOOSTS[item].label }}</button></div>
    </section>
    <section class="summary"><div><small>Ruta recomendada · {{ REGION_LABEL[region] }}</small><strong>{{ money(total) }}</strong><span>por vuelta de {{ trainers.length }} combates</span></div><span class="summary-icon"><IonIcon :icon="walletOutline" /></span></section>
    <div class="ranking">
      <article v-for="(trainer, index) in trainers" :key="trainer.name" class="trainer-card">
        <span class="rank" :class="{ first: index === 0 }">{{ index + 1 }}</span>
        <div class="trainer"><small>{{ trainer.trainerClass }}</small><h2>{{ trainer.name }}</h2><p><IonIcon :icon="locationOutline" /> {{ trainer.location }}</p><em v-if="trainer.note">{{ trainer.note }}</em></div>
        <div class="reward"><small>Recompensa</small><strong>{{ money(payout(trainer.payout)) }}</strong><span v-if="boost !== 'none'">Base {{ money(trainer.payout) }}</span></div>
      </article>
    </div>
    <section class="info-card">
      <div><IonIcon :icon="timeOutline" /><span><strong>Revancha cada 6 horas</strong><small>Además debes derrotar a otros 5 entrenadores para volver a habilitarla.</small></span></div>
      <div><IonIcon :icon="trophyOutline" /><span><strong>Termina la historia regional</strong><small>Los importes mostrados corresponden a revanchas de final de juego.</small></span></div>
    </section>
    <p class="source-note">Recompensas orientativas de la comunidad de PokeMMO. El pago puede variar ligeramente y cambiar tras una actualización.</p>
  </div></IonContent></IonPage>
</template>

<style scoped>
.filters,.info-card{margin-bottom:13px;padding:18px;border:1px solid var(--pk-line);border-radius:20px;background:var(--pk-surface);box-shadow:0 13px 32px rgba(0,0,0,.16)}.filters label{display:block;margin:0 0 7px;color:var(--pk-faint);font-size:9px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.filters label:not(:first-child){margin-top:15px}.tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.tabs button{flex:1;min-width:max-content;padding:8px 11px;border:1px solid var(--pk-line);border-radius:10px;color:var(--pk-dim);background:var(--pk-surface-2);font:inherit;font-size:10px;font-weight:750;cursor:pointer}.tabs button.active{color:#1b1205;border-color:transparent;background:linear-gradient(145deg,#ffd078,#f2a84a);box-shadow:0 7px 16px rgba(242,168,74,.22)}
.summary{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;padding:19px 20px;border:1px solid rgba(242,168,74,.3);border-radius:20px;background:radial-gradient(circle at 100% 0,rgba(242,168,74,.2),transparent 45%),var(--pk-surface)}.summary div{display:flex;flex-direction:column}.summary small{color:#ffd078;font-size:9px;font-weight:800;text-transform:uppercase}.summary strong{margin:2px 0;color:#ffd078;font-family:'Fredoka',var(--ion-font-family);font-size:32px}.summary div span{color:var(--pk-dim);font-size:11px}.summary-icon{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;color:#211503;background:linear-gradient(145deg,#ffd078,#f2a84a)}.summary-icon ion-icon{font-size:25px}
.ranking{display:grid;gap:9px;margin-bottom:13px}.trainer-card{display:flex;align-items:center;gap:13px;padding:15px;border:1px solid var(--pk-line);border-radius:18px;background:var(--pk-surface)}.rank{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:11px;color:var(--pk-dim);background:var(--pk-surface-2);font-weight:900}.rank.first{color:#201500;background:linear-gradient(145deg,#ffe59e,#f2a84a)}.trainer{min-width:0;flex:1}.trainer small,.reward small{color:var(--pk-faint);font-size:8px;font-weight:800;text-transform:uppercase}.trainer h2{margin:1px 0 3px;font-size:18px}.trainer p{display:flex;align-items:center;gap:4px;margin:0;color:var(--pk-dim);font-size:10px}.trainer p ion-icon{color:var(--pk-warn)}.trainer em{display:block;margin-top:5px;color:#d6b982;font-size:9px;font-style:normal}.reward{display:flex;align-items:flex-end;flex-direction:column;text-align:right}.reward strong{color:#ffd078;font-size:17px}.reward span{color:var(--pk-faint);font-size:8px}
.info-card{display:grid;gap:13px}.info-card>div{display:flex;align-items:flex-start;gap:10px}.info-card>div+div{padding-top:13px;border-top:1px solid var(--pk-line)}.info-card ion-icon{padding:8px;flex:none;border-radius:10px;color:#201500;background:linear-gradient(145deg,#ffd078,#f2a84a);font-size:17px}.info-card span{display:flex;flex-direction:column}.info-card strong{font-size:11px}.info-card small{margin-top:2px;color:var(--pk-faint);font-size:9px;line-height:1.4}.source-note{margin:12px 5px 0;color:var(--pk-faint);font-size:9px;text-align:center}@media(max-width:480px){.filters,.info-card{padding:15px}.tabs button{flex:none}.trainer-card{gap:9px;padding:13px}.rank{width:29px;height:29px}.reward strong{font-size:15px}.trainer h2{font-size:16px}.summary strong{font-size:27px}}

/* Tableta vertical y celular horizontal: el ranking a dos columnas. */
@media (min-width: 700px), (orientation: landscape) and (max-height: 500px) {
  .ranking { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
/* Tableta horizontal y PC: filtros y resumen a la izquierda, ranking a la derecha. */
@media (min-width: 1024px) {
  .money-page { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); column-gap: 16px; align-items: start; }
  .money-page > .module-hero, .money-page > .source-note { grid-column: 1 / -1; }
  .money-page > .filters, .money-page > .summary, .money-page > .info-card { grid-column: 1; }
  .money-page > .ranking { grid-column: 2; grid-row: 2 / span 3; grid-template-columns: minmax(0, 1fr); }
}
</style>
