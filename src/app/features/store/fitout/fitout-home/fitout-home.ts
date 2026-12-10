import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { STORE_NAME } from '../../../../core/config/store';
import { Sector } from '../../../../shared/models/sector';
import { localized } from '../../../../shared/utils/localized';
import { STORE_PATHS } from '../../store-paths';
import { FITOUT_HOME, HOW_IT_WORKS } from '../fitout.config';
import { FitoutService } from '../fitout.service';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; sectors: Sector[] };

/** /fitout: شرح الفكرة وقايمة القطاعات (GET /sectors). الضغط على قطاع بيفتح /fitout/:slug. */
@Component({
  selector: 'app-fitout-home',
  imports: [ImgPipe, RouterLink],
  templateUrl: './fitout-home.html',
  styleUrl: './fitout-home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutHome {
  private readonly fitout = inject(FitoutService);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly text = FITOUT_HOME;
  protected readonly steps = HOW_IT_WORKS;
  protected readonly label = localized;
  protected readonly base = STORE_PATHS.fitout;
  protected readonly myRequestsPath = STORE_PATHS.accountFitout;
  protected readonly loggedIn = inject(AuthService).isLoggedIn;

  protected readonly state = toSignal<State, State>(
    this.reload$.pipe(switchMap(() => this.load())),
    { initialValue: { status: 'loading' } },
  );
  protected readonly sectors = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.sectors : [];
  });

  constructor() {
    inject(Title).setTitle(`${FITOUT_HOME.title} | ${STORE_NAME}`);
  }

  protected retry(): void { this.reload$.next(); }

  private load(): Observable<State> {
    return this.fitout.sectors().pipe(
      map((sectors): State => ({ status: 'ready', sectors })),
      catchError(() => of<State>({ status: 'error' })),
      startWith<State>({ status: 'loading' }),
    );
  }
}
