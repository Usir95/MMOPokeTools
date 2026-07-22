<script setup lang="ts">
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterOutlet } from '@ionic/vue';
import { bookOutline, calculatorOutline, leafOutline, layersOutline } from 'ionicons/icons';
</script>

<template>
  <IonTabs>
    <IonRouterOutlet />
    <IonTabBar slot="bottom">
      <IonTabButton tab="recetario" href="/recetario">
        <IonIcon :icon="bookOutline" />
        <IonLabel>Recetario</IonLabel>
      </IonTabButton>
      <IonTabButton tab="calculadora" href="/calculadora">
        <IonIcon :icon="calculatorOutline" />
        <IonLabel>Calcular</IonLabel>
      </IonTabButton>
      <IonTabButton tab="cultivos" href="/cultivos">
        <IonIcon :icon="leafOutline" />
        <IonLabel>Cultivos</IonLabel>
      </IonTabButton>
      <IonTabButton tab="sobrantes" href="/sobrantes">
        <IonIcon :icon="layersOutline" />
        <IonLabel>Sobrantes</IonLabel>
      </IonTabButton>
    </IonTabBar>
  </IonTabs>
</template>

<style scoped>
ion-tab-bar {
  --border: 1px solid var(--pk-line);
  height: 64px;
  padding: 3px 8px 4px;
  backdrop-filter: blur(18px);
}
ion-tab-button {
  --color: var(--pk-faint);
  --color-selected: var(--pk-accent);
  font-size: 11px;
  font-weight: 700;
  --padding-start: 4px;
  --padding-end: 4px;
}
ion-icon {
  font-size: 22px;
}
</style>
