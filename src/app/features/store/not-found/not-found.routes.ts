import { Routes } from '@angular/router';

/** أي رابط مش متعرّف: 404 جوّا إطار المتجر. بيتحط آخر راوت في app.routes.ts (بعد المتجر والدخول). */
export const NOT_FOUND_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('../store-shell/store-shell').then((m) => m.StoreShell),
    children: [{ path: '**', loadComponent: () => import('./not-found').then((m) => m.NotFound) }],
  },
];
