import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { apiMessage } from './action-runner';
import { Page } from '../admin.models';

/** فلاتر القايمة + رقم الصفحة، كلها من الرابط (يعني الـ Back والمشاركة والريفريش شغالين). */
export interface ListQuery { page: number; filters: Record<string, string> }

export type ListState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; page: Page<T> };

function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function readQuery(p: ParamMap, keys: readonly string[]): ListQuery {
  const filters: Record<string, string> = {};
  for (const k of keys) {
    const v = p.get(k);
    if (v) filters[k] = v;
  }
  return { page: parsePage(p.get('page')), filters };
}

const same = (a: ListQuery, b: ListQuery) => a.page === b.page && JSON.stringify(a.filters) === JSON.stringify(b.filters);

export interface ListResource<T> {
  query: Signal<ListQuery>;
  state: Signal<ListState<T>>;
  /** غيّر فلتر (أو أكتر) وارجع للصفحة الأولى. قيمة فاضية = شيل الفلتر. */
  setFilters(patch: Record<string, string | undefined>): void;
  reload(): void;
}

/**
 * قايمة بفلاتر وترقيم من الرابط. استخدمها في constructor/field initializer لكل شاشة قايمة:
 *   readonly list = listResource(['status','q'], (q) => this.service.list(q));
 * بتلغي الطلب القديم لو الفلتر اتغيّر (switchMap) فمفيش نتيجة قديمة تظهر غلط.
 */
export function listResource<T>(keys: readonly string[], load: (q: ListQuery) => Observable<Page<T>>): ListResource<T> {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const reload$ = new BehaviorSubject<void>(undefined);

  const query$ = route.queryParamMap.pipe(map((p) => readQuery(p, keys)), distinctUntilChanged(same));
  const query = toSignal(query$, { initialValue: readQuery(route.snapshot.queryParamMap, keys) });

  const state = toSignal<ListState<T>, ListState<T>>(
    combineLatest([query$, reload$]).pipe(
      switchMap(([q]) =>
        load(q).pipe(
          map((page): ListState<T> => ({ status: 'ready', page })),
          catchError((err: unknown) => of<ListState<T>>({ status: 'error', message: apiMessage(err, 'حصلت مشكلة في تحميل القايمة.') })),
          startWith<ListState<T>>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } },
  );

  return {
    query,
    state,
    setFilters: (patch) => {
      const queryParams: Record<string, string | null> = { page: null };
      for (const [k, v] of Object.entries(patch)) queryParams[k] = v ? v : null;
      void router.navigate([], { relativeTo: route, queryParams, queryParamsHandling: 'merge' });
    },
    reload: () => reload$.next(),
  };
}
