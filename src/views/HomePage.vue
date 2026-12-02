<script setup lang="ts">
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { useRouter } from 'vue-router';
import {
  bookOutline, calculatorOutline, leafOutline, layersOutline, cashOutline,
  arrowForwardOutline, sparklesOutline, pawOutline, eggOutline, compassOutline, gridOutline, barbellOutline, peopleOutline,
} from 'ionicons/icons';

const router = useRouter();

const modules = [
  {
    path: '/dinero', title: 'Entrenadores con más dinero', eyebrow: 'Farmeo por región',
    description: 'Encuentra las revanchas con mejor recompensa y calcula tus ganancias.',
    icon: cashOutline, color: 'gold',
  },
  {
    path: '/crianza', title: 'Planificador de crianza', eyebrow: 'IVs y naturaleza',
    description: 'Define tu objetivo y calcula cuántos Pokémon y cruces necesitas.',
    icon: eggOutline, color: 'pink',
  },
  {
    path: '/equipo', title: 'Planificador de equipo', eyebrow: 'Cobertura y balance',
    description: 'Construye un equipo de seis y descubre sus puntos débiles.',
    icon: peopleOutline, color: 'indigo',
  },
  {
    path: '/evs', title: 'Entrenamiento EV', eyebrow: 'Hordas por región',
    description: 'Encuentra los mejores lugares y calcula las hordas necesarias.',
    icon: barbellOutline, color: 'lime',
  },
  {
    path: '/tipos', title: 'Tipos y cobertura', eyebrow: 'Estrategia de combate',
    description: 'Analiza debilidades, resistencias y cobertura ofensiva.',
    icon: gridOutline, color: 'cyan',
  },
  {
    path: '/pokedex', title: 'Pokédex', eyebrow: 'Generaciones I–V',
    description: 'Busca especies, tipos y estadísticas de las cinco regiones.',
    icon: pawOutline, color: 'red',
  },
  {
    path: '/recetario', title: 'Recetario', eyebrow: 'Bayas y objetos',
    description: 'Consulta sabores, semillas, tiempos, efectos y recetas.',
    icon: bookOutline, color: 'blue',
  },
  {
    path: '/calculadora', title: 'Calculadora', eyebrow: 'Planifica recetas',
    description: 'Calcula materiales, polvo, bayas y parcelas necesarias.',
    icon: calculatorOutline, color: 'purple',
  },
  {
    path: '/cultivos', title: 'Cultivos', eyebrow: 'Controla tu huerto',
    description: 'Registra siembras y sigue los horarios de riego y cosecha.',
    icon: leafOutline, color: 'green',
  },
  {
    path: '/sobrantes', title: 'Sobrantes', eyebrow: 'Optimiza semillas',
    description: 'Descubre cuánto puedes plantar con tu inventario actual.',
    icon: layersOutline, color: 'orange',
  },
] as const;
</script>

<template>
  <IonPage>
    <IonContent :fullscreen="true">
      <main class="home">
        <header class="hero">
          <div class="brand"><span class="brand-mark">P</span><span>PokeTools</span></div>
          <div class="hero-content">
            <div class="hero-copy">
              <p class="eyebrow"><IonIcon :icon="sparklesOutline" /> Compañero para PokeMMO</p>
              <h1>Tu aventura PokeMMO,<br /><span>mejor organizada.</span></h1>
              <p class="lead">Consulta Pokémon, prepara objetos, administra cultivos y reúne tus herramientas de juego en un solo lugar.</p>
            </div>
            <div class="berry-showcase">
              <div class="orbit orbit-one" />
              <div class="orbit orbit-two" />
              <div class="companion-mark">
                <IonIcon :icon="pawOutline" />
                <span class="mini-icon one"><IonIcon :icon="bookOutline" /></span>
                <span class="mini-icon two"><IonIcon :icon="leafOutline" /></span>
                <span class="mini-icon three"><IonIcon :icon="calculatorOutline" /></span>
              </div>
              <span class="berry-name"><IonIcon :icon="compassOutline" /> Compañero de aventura</span>
            </div>
          </div>
        </header>

        <section class="module-section">
          <div class="section-heading">
            <div>
              <p class="section-eyebrow">Menú principal</p>
              <h2>¿Qué quieres hacer?</h2>
            </div>
            <span class="module-count">{{ modules.length }} módulos</span>
          </div>

          <div class="module-grid">
            <button
              v-for="item in modules" :key="item.path"
              class="module-card" :class="item.color"
              @click="router.push(item.path)"
            >
              <span class="module-icon"><IonIcon :icon="item.icon" /></span>
              <span class="module-text">
                <small>{{ item.eyebrow }}</small>
                <strong>{{ item.title }}</strong>
                <span>{{ item.description }}</span>
              </span>
              <span class="go"><IonIcon :icon="arrowForwardOutline" /></span>
            </button>
          </div>
        </section>
      </main>
    </IonContent>
  </IonPage>
</template>

<style scoped>
.home { min-height: 100%; padding: max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) calc(34px + env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left)); }
.hero, .module-section { width: 100%; max-width: 1050px; margin-inline: auto; }
.brand { display: flex; align-items: center; gap: 9px; font-family: 'Outfit', var(--ion-font-family); font-size: 17px; font-weight: 700; }
.brand-mark {
  display: grid; place-items: center; width: 32px; height: 32px; border-radius: 11px;
  color: #10182a; background: linear-gradient(145deg, #8ab5ff, #7f82ff);
  box-shadow: 0 8px 20px rgba(109,166,255,.28);
}
.hero-content { display: flex; align-items: center; justify-content: space-between; gap: 36px; padding: clamp(38px, 7vw, 78px) 0 48px; }
.hero-copy { max-width: 610px; }
.eyebrow, .section-eyebrow { margin: 0 0 8px; color: #8fb7ff; font-size: 11px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.eyebrow { display: flex; align-items: center; gap: 6px; }
.hero h1 { margin: 0; font-size: clamp(40px, 7vw, 70px); font-weight: 700; line-height: .98; letter-spacing: -.045em; }
.hero h1 span { color: transparent; background: linear-gradient(90deg, #77afff, #bc8cff 60%, #65dca0); background-clip: text; -webkit-background-clip: text; }
.lead { max-width: 550px; margin: 20px 0 0; color: var(--pk-dim); font-size: 16px; line-height: 1.6; }
.berry-showcase { position: relative; display: grid; place-items: center; width: 210px; height: 210px; flex: none; }
.companion-mark { position: relative; z-index: 2; display: grid; place-items: center; width: 100px; height: 100px; border: 1px solid rgba(255,255,255,.14); border-radius: 32px; color: #0b1422; background: linear-gradient(145deg,#92bdff,#9a7bea 55%,#63d99d); box-shadow: 0 22px 45px rgba(94,125,224,.28),inset 0 1px rgba(255,255,255,.45); }.companion-mark > ion-icon { font-size: 47px; }.mini-icon { position: absolute; display: grid; place-items: center; width: 29px; height: 29px; border: 2px solid #18243a; border-radius: 10px; color: #fff; box-shadow: 0 6px 15px rgba(0,0,0,.25); }.mini-icon ion-icon { font-size: 14px; }.mini-icon.one { top: -14px; right: -15px; background:#5b8cff; }.mini-icon.two { right: -22px; bottom: 1px; background:#36bd7a; }.mini-icon.three { bottom: -16px; left: 7px; background:#9270ed; }
.berry-name { position: absolute; z-index: 3; bottom: 5px; display: flex; align-items: center; gap: 5px; padding: 5px 11px; border: 1px solid rgba(255,255,255,.12); border-radius: 999px; color: var(--pk-dim); background: rgba(18,29,46,.82); font-size: 11px; backdrop-filter: blur(8px); }.berry-name ion-icon { color: var(--pk-accent); }
.orbit { position: absolute; border: 1px solid rgba(109,166,255,.16); border-radius: 50%; }
.orbit-one { width: 178px; height: 178px; }
.orbit-two { width: 218px; height: 120px; transform: rotate(-22deg); border-color: rgba(173,131,255,.17); }
.section-heading { display: flex; align-items: end; justify-content: space-between; gap: 15px; margin-bottom: 17px; }
.section-heading h2 { margin: 0; font-size: 25px; font-weight: 650; }
.section-eyebrow { margin-bottom: 3px; color: var(--pk-faint); }
.module-count { padding: 5px 10px; border: 1px solid var(--pk-line); border-radius: 999px; color: var(--pk-faint); background: var(--pk-surface); font-size: 11px; }
.module-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
.module-card {
  position: relative; display: flex; align-items: center; gap: 15px; width: 100%; min-height: 126px;
  padding: 20px; overflow: hidden; text-align: left; color: var(--pk-text); font: inherit; cursor: pointer;
  border: 1px solid var(--pk-line); border-radius: 21px; background: var(--pk-surface);
  box-shadow: 0 14px 36px rgba(0,0,0,.18), inset 0 1px rgba(255,255,255,.04);
  transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
}
.module-card::after { content: ''; position: absolute; width: 130px; height: 130px; right: -55px; top: -65px; border-radius: 50%; background: var(--glow); filter: blur(4px); opacity: .18; }
.module-card:hover { transform: translateY(-3px); border-color: var(--accent); box-shadow: 0 19px 42px rgba(0,0,0,.23); }
.module-card:active { transform: scale(.985); }
.module-card.blue { --accent: #6da6ff; --accent-2: #80bdff; --glow: #6da6ff; }
.module-card.purple { --accent: #ad83ff; --accent-2: #d09cff; --glow: #ad83ff; }
.module-card.green { --accent: #43d68a; --accent-2: #78e7ab; --glow: #43d68a; }
.module-card.orange { --accent: #f2a84a; --accent-2: #ffd078; --glow: #f2a84a; }
.module-card.red { --accent: #f06972; --accent-2: #ff9ca3; --glow: #f06972; }
.module-card.cyan { --accent: #49b8da; --accent-2: #87d9ef; --glow: #49b8da; }
.module-card.lime { --accent: #43d68a; --accent-2: #92edb9; --glow: #43d68a; }
.module-card.indigo { --accent: #8b78ee; --accent-2: #c0a7ff; --glow: #8b78ee; }
.module-card.gold { --accent: #f2a84a; --accent-2: #ffd078; --glow: #f2a84a; }
.module-card.pink { --accent: #f27fb8; --accent-2: #ffb3d9; --glow: #f27fb8; }
.module-icon { display: grid; place-items: center; width: 52px; height: 52px; flex: none; border-radius: 16px; color: #0b1422; background: linear-gradient(145deg, var(--accent-2), var(--accent)); box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 25%, transparent); }
.module-icon ion-icon { font-size: 26px; }
.module-text { display: flex; flex: 1; min-width: 0; flex-direction: column; }
.module-text small { color: var(--accent-2); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.module-text strong { margin: 2px 0 4px; font-family: 'Outfit', var(--ion-font-family); font-size: 21px; font-weight: 650; }
.module-text > span { color: var(--pk-dim); font-size: 12px; line-height: 1.4; }
.go { display: grid; place-items: center; width: 31px; height: 31px; flex: none; border-radius: 50%; color: var(--accent-2); background: color-mix(in srgb, var(--accent) 11%, transparent); }
.go ion-icon { font-size: 16px; }

@media (max-width: 680px) {
  .home { padding-top: 18px; }
  .hero-content { padding: 30px 0 29px; }
  .berry-showcase { display: none; }
  .hero h1 { font-size: clamp(34px, 10vw, 48px); }
  .lead { margin-top: 14px; font-size: 13px; line-height: 1.5; }
  .section-heading { align-items: center; }
  .section-heading h2 { font-size: 21px; }
  .module-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .module-card { align-items: flex-start; min-height: 168px; padding: 14px; flex-direction: column; gap: 10px; border-radius: 18px; }
  .module-icon { width: 45px; height: 45px; border-radius: 14px; }
  .module-icon ion-icon { font-size: 23px; }
  .module-text strong { margin-top: 2px; font-size: 16px; line-height: 1.15; }
  .module-text small { font-size: 8px; }
  .module-text > span { display: -webkit-box; overflow: hidden; font-size: 10.5px; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .go { position: absolute; right: 12px; top: 21px; width: 28px; height: 28px; }
}

@media (max-width: 350px) {
  .module-grid { grid-template-columns: 1fr; }
  .module-card { min-height: 112px; flex-direction: row; align-items: center; }
  .go { position: static; }
}
</style>
