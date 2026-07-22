import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '@/views/TabsPage.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/recetario' },
  {
    path: '/',
    component: TabsPage,
    children: [
      { path: 'recetario', component: () => import('@/views/RecetarioPage.vue') },
      { path: 'calculadora', component: () => import('@/views/CalculadoraPage.vue') },
      { path: 'cultivos', component: () => import('@/views/CultivosPage.vue') },
      { path: 'sobrantes', component: () => import('@/views/SobrantesPage.vue') },
    ],
  },
  { path: '/baya/:id', component: () => import('@/views/BayaPage.vue') },
  { path: '/objeto/:id', component: () => import('@/views/ObjetoPage.vue') },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
