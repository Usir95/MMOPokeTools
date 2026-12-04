import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '@/views/TabsPage.vue';
import HomePage from '@/views/HomePage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: TabsPage,
    children: [
      { path: '', component: HomePage },
      { path: 'recetario', component: () => import('@/views/RecetarioPage.vue') },
      { path: 'calculadora', component: () => import('@/views/CalculadoraPage.vue') },
      { path: 'cultivos', component: () => import('@/views/CultivosPage.vue') },
      { path: 'sobrantes', component: () => import('@/views/SobrantesPage.vue') },
      { path: 'pokedex', component: () => import('@/views/PokedexPage.vue') },
      { path: 'tipos', component: () => import('@/views/TiposPage.vue') },
      { path: 'evs', component: () => import('@/views/EvTrainingPage.vue') },
      { path: 'dinero', component: () => import('@/views/MoneyTrainersPage.vue') },
      { path: 'revanchas', component: () => import('@/views/RevanchasPage.vue') },
      { path: 'red', redirect: { path: '/revanchas', query: { b: 'red' } } },
      { path: 'hooh', redirect: { path: '/revanchas', query: { b: 'hooh' } } },
      { path: 'crianza', component: () => import('@/views/CrianzaPage.vue') },
      { path: 'equipo', component: () => import('@/views/TeamPlannerPage.vue') },
    ],
  },
  { path: '/baya/:id', component: () => import('@/views/BayaPage.vue') },
  { path: '/objeto/:id', component: () => import('@/views/ObjetoPage.vue') },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
