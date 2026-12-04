<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon, IonModal } from '@ionic/vue';
import {
  bookOutline, calculatorOutline, leafOutline, layersOutline, cashOutline, pawOutline, eggOutline,
  trophyOutline, gridOutline, barbellOutline, peopleOutline, settingsOutline, sunnyOutline, moonOutline,
  cloudUploadOutline, cloudDownloadOutline, chevronForwardOutline,
} from 'ionicons/icons';
import { badges } from '@/lib/badges';
import { exportBackup, readBackup, summarize, applyBackup, type BackupFile } from '@/lib/backup';

type BadgeKey = keyof typeof badges;
interface Item { path: string; title: string; icon: string; color: string; badge?: BadgeKey }

const router = useRouter();

/* Ordenados por tema: combate, entrenamiento, granja. Ajustes cierra la cuadrícula (12 = 3×4). */
const items: Item[] = [
  { path: '/revanchas', title: 'Revanchas', icon: trophyOutline, color: '#f2a84a', badge: 'revanchas' },
  { path: '/equipo', title: 'Equipo', icon: peopleOutline, color: '#a58ff5' },
  { path: '/tipos', title: 'Tipos', icon: gridOutline, color: '#49b8da' },
  { path: '/pokedex', title: 'Pokédex', icon: pawOutline, color: '#f06972' },
  { path: '/crianza', title: 'Crianza', icon: eggOutline, color: '#f27fb8', badge: 'crianza' },
  { path: '/evs', title: 'EVs', icon: barbellOutline, color: '#43d68a' },
  { path: '/dinero', title: 'Dinero', icon: cashOutline, color: '#e9b44c' },
  { path: '/cultivos', title: 'Cultivos', icon: leafOutline, color: '#43d68a', badge: 'cultivos' },
  { path: '/recetario', title: 'Recetario', icon: bookOutline, color: '#6da6ff' },
  { path: '/calculadora', title: 'Calculadora', icon: calculatorOutline, color: '#ad83ff' },
  { path: '/sobrantes', title: 'Sobrantes', icon: layersOutline, color: '#ef9343' },
];

/* ---- Ajustes (engrane) --------------------------------------------- */
const settingsOpen = ref(false);
const lightMode = ref(document.documentElement.classList.contains('pk-light'));
function openSettings() {
  lightMode.value = document.documentElement.classList.contains('pk-light');
  settingsOpen.value = true;
}
/* ---- Respaldo ------------------------------------------------------- */
const fileInput = ref<HTMLInputElement | null>(null);
const pending = ref<BackupFile | null>(null);
const backupMsg = ref('');
const backupError = ref('');

async function doExport() {
  backupMsg.value = '';
  backupError.value = '';
  try {
    await exportBackup();
    backupMsg.value = 'Respaldo creado.';
  } catch {
    backupError.value = 'No se pudo crear el respaldo. Intenta de nuevo.';
  }
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  backupMsg.value = '';
  backupError.value = '';
  if (!file) return;
  try {
    pending.value = await readBackup(file);
  } catch (err) {
    backupError.value = (err as Error).message;
  }
}

const pendingSummary = () => (pending.value ? summarize(pending.value) : null);
const fmtDate = (iso: string) =>
  iso ? new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'fecha desconocida';

function doImport(mode: 'replace' | 'merge') {
  if (!pending.value) return;
  applyBackup(pending.value, mode);
  // Recargar para que cada módulo lea los datos nuevos (incluido el tema).
  window.location.reload();
}

function toggleTheme() {
  document.dispatchEvent(new Event('poketools:toggle-theme'));
  lightMode.value = document.documentElement.classList.contains('pk-light');
}
</script>

<template>
  <IonPage>
    <IonContent :fullscreen="true">
      <main class="home">
        <h1 class="title">Inicio</h1>
        <nav class="apps" aria-label="Módulos">
          <button
            v-for="item in items" :key="item.path" type="button" class="app"
            :style="{ '--c': item.color }" @click="router.push(item.path)"
          >
            <span class="app-icon">
              <IonIcon :icon="item.icon" />
              <b v-if="item.badge && badges[item.badge]" class="dot" :aria-label="`${badges[item.badge]} pendiente(s)`" />
            </span>
            <span class="app-name">{{ item.title }}</span>
          </button>
          <button type="button" class="app settings-app" style="--c: #8fa0c0" @click="openSettings">
            <span class="app-icon"><IonIcon :icon="settingsOutline" /></span>
            <span class="app-name">Ajustes</span>
          </button>
        </nav>
      </main>

      <IonModal :is-open="settingsOpen" :initial-breakpoint="0.62" :breakpoints="[0, 0.62, 0.95]" @did-dismiss="settingsOpen = false; pending = null">
        <section class="settings">
          <h2>Ajustes</h2>
          <button class="theme-setting" type="button" @click="toggleTheme">
            <span><IonIcon :icon="lightMode ? moonOutline : sunnyOutline" /></span>
            <div><strong>{{ lightMode ? 'Activar modo oscuro' : 'Activar modo claro' }}</strong><small>La preferencia se guarda automáticamente</small></div>
            <i :class="{ active: lightMode }"><b /></i>
          </button>

          <h3>Tus datos</h3>
          <p class="hint">Guarda cultivos, crianza, equipo y ajustes en un archivo para pasarlos a otro dispositivo o no perderlos.</p>
          <button class="row-setting" type="button" @click="doExport">
            <span class="export"><IonIcon :icon="cloudUploadOutline" /></span>
            <div><strong>Exportar datos</strong><small>Crea un archivo de respaldo</small></div>
            <IonIcon class="go" :icon="chevronForwardOutline" />
          </button>
          <button class="row-setting" type="button" @click="fileInput?.click()">
            <span class="import"><IonIcon :icon="cloudDownloadOutline" /></span>
            <div><strong>Importar datos</strong><small>Carga un respaldo guardado</small></div>
            <IonIcon class="go" :icon="chevronForwardOutline" />
          </button>
          <input ref="fileInput" class="file" type="file" accept="application/json,.json" @change="onFile">

          <p v-if="backupMsg" class="ok">{{ backupMsg }}</p>
          <p v-if="backupError" class="err" role="alert">{{ backupError }}</p>

          <div v-if="pending" class="confirm">
            <strong>Respaldo del {{ fmtDate(pendingSummary()!.exportedAt) }}</strong>
            <small>{{ pendingSummary()!.crops }} cultivos · {{ pendingSummary()!.projects }} proyectos de crianza · {{ pendingSummary()!.team }} en el equipo</small>
            <div class="confirm-actions">
              <button type="button" class="merge" @click="doImport('merge')">Combinar</button>
              <button type="button" class="replace" @click="doImport('replace')">Reemplazar todo</button>
            </div>
            <small class="note">Combinar suma lo del respaldo a lo que ya tienes. Reemplazar borra lo de este dispositivo.</small>
          </div>
        </section>
      </IonModal>
    </IonContent>
  </IonPage>
</template>

<style scoped>
/* La cuadrícula ocupa todo el alto disponible: sin huecos abajo. */
.home {
  display: flex; flex-direction: column; min-height: 100%;
  padding: max(16px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 30px max(14px, env(safe-area-inset-left));
}
.title { width: 100%; max-width: 760px; margin: 0 auto 8px; padding: 0 6px; font-size: 26px; font-weight: 600; }
.apps {
  flex: 1; width: 100%; max-width: 760px; margin-inline: auto;
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(104px, 1fr); gap: 6px;
}
.app {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; min-width: 0;
  padding: 0; border: 0; border-radius: 20px; background: transparent; color: var(--pk-text); font: inherit; cursor: pointer;
  transition: background .18s ease;
}
.app-icon {
  --size: clamp(62px, 9.4vh, 88px);
  position: relative; display: grid; place-items: center; width: var(--size); height: var(--size); border-radius: 50%;
  color: var(--c);
  background: color-mix(in srgb, var(--c) 17%, var(--pk-bg));
  border: 1.5px solid color-mix(in srgb, var(--c) 48%, transparent);
  transition: transform .18s ease;
}
.app-icon ion-icon { font-size: calc(var(--size) * .46); }
.app:active .app-icon { transform: scale(.92); }
.app-name { max-width: 100%; overflow: hidden; font-size: clamp(12.5px, 1.65vh, 14.5px); font-weight: 700; white-space: nowrap; text-overflow: ellipsis; color: var(--pk-dim); }
html.pk-light .app-icon { color: color-mix(in srgb, var(--c) 82%, black); }
.dot {
  position: absolute; top: 1px; right: 1px; width: 14px; height: 14px; border-radius: 50%;
  background: var(--pk-danger); border: 2.5px solid var(--pk-bg);
}
@media (hover: hover) {
  .app:hover { background: color-mix(in srgb, var(--c) 7%, transparent); }
  .app:hover .app-icon { transform: translateY(-2px); }
}
@media (min-width: 700px) {
  .apps { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(120px, 1fr); }
  .app-icon { --size: clamp(66px, 10vh, 92px); }
}
/* Celular en horizontal: 6×2 para que todo quepa encima de la barra. */
@media (orientation: landscape) and (max-height: 500px) {
  .home { padding-top: max(8px, env(safe-area-inset-top)); padding-bottom: 14px; }
  .title { max-width: 900px; margin-bottom: 2px; font-size: 20px; }
  .apps { max-width: 900px; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-rows: minmax(88px, 1fr); gap: 2px; }
  .app { gap: 6px; }
  .app-icon { --size: clamp(48px, 15vh, 62px); }
}

.settings { padding: 20px max(16px, env(safe-area-inset-right)) calc(20px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); color: var(--pk-text); }
.settings h2 { margin: 0 0 12px; font-size: 21px; }
.settings h3 { margin: 20px 0 4px; font-size: 16px; }
.hint { margin: 0 0 10px; color: var(--pk-dim); font-size: 12px; line-height: 1.4; }
.file { display: none; }
.row-setting { display: flex; align-items: center; gap: 11px; width: 100%; margin-bottom: 8px; padding: 12px; color: var(--pk-text); text-align: left; font: inherit; cursor: pointer; border: 1px solid var(--pk-line); border-radius: 16px; background: var(--pk-surface); }
.row-setting > span { display: grid; place-items: center; width: 39px; height: 39px; flex: none; border-radius: 12px; color: #0b1422; }
.row-setting > span ion-icon { font-size: 20px; }
.row-setting .export { background: linear-gradient(145deg, #8fc0ff, #5b8cff); }
.row-setting .import { background: linear-gradient(145deg, #78e7ab, #36bd7a); }
.row-setting > div { display: flex; min-width: 0; flex: 1; flex-direction: column; }
.row-setting strong { font-size: 13px; }
.row-setting small { margin-top: 2px; color: var(--pk-dim); font-size: 11px; }
.row-setting .go { flex: none; color: var(--pk-faint); }
.ok, .err { margin: 4px 2px 8px; font-size: 12px; font-weight: 700; }
.ok { color: var(--pk-success, #43d68a); }
.err { color: var(--pk-danger); }
.confirm { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; padding: 12px; border: 1px solid color-mix(in srgb, var(--pk-accent) 45%, var(--pk-line)); border-radius: 16px; background: color-mix(in srgb, var(--pk-accent) 8%, var(--pk-surface)); }
.confirm strong { font-size: 13px; }
.confirm small { color: var(--pk-dim); font-size: 11.5px; }
.confirm .note { margin-top: 2px; }
.confirm-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 8px 0 4px; }
.confirm-actions button { min-height: 40px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
.confirm-actions .merge { color: #0b1422; border: 0; background: linear-gradient(145deg, #78e7ab, #36bd7a); }
.confirm-actions .replace { color: var(--pk-danger); border: 1px solid color-mix(in srgb, var(--pk-danger) 55%, transparent); background: transparent; }
.theme-setting{display:flex;align-items:center;gap:11px;width:100%;padding:12px;color:var(--pk-text);text-align:left;font:inherit;cursor:pointer;border:1px solid var(--pk-line);border-radius:16px;background:var(--pk-surface)}.theme-setting>span{display:grid;place-items:center;width:39px;height:39px;flex:none;border-radius:12px;color:#161006;background:linear-gradient(145deg,#ffe28d,#f2a84a)}.theme-setting>span ion-icon{font-size:20px}.theme-setting>div{display:flex;min-width:0;flex:1;flex-direction:column}.theme-setting strong{font-size:13px}.theme-setting small{margin-top:2px;color:var(--pk-dim);font-size:11px}.theme-setting i{display:flex;width:38px;height:22px;padding:3px;border-radius:99px;background:var(--pk-surface-3);transition:background .2s}.theme-setting i b{width:16px;height:16px;border-radius:50%;background:var(--pk-text);transition:transform .2s}.theme-setting i.active{background:var(--pk-accent)}.theme-setting i.active b{transform:translateX(16px)}
</style>
