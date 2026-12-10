import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminUsersService } from '../admin-users.service';
import { AdminCustomerDetails } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { PageHeader } from '../shared/page-header';
import { NotifyButton } from '../shared/notify-button';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';

/** تفاصيل عميل: إحصائيات + إيقاف/تفعيل + تغيير كلمة السر (الأدمن بيبلّغ العميل بالموبايل). */
@Component({
  selector: 'adm-user-details',
  imports: [ReactiveFormsModule, PageHeader, StateBox, ConfirmDialog, PurgeButton, NotifyButton],
  templateUrl: './user-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(AdminUsersService);
  private readonly router = inject(Router);
  protected afterDelete(): void { void this.router.navigateByUrl(ADMIN_PATHS.users); }
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();
  protected readonly listPath = ADMIN_PATHS.users;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;

  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), { initialValue: this.route.snapshot.paramMap.get('id') ?? '' });
  protected readonly data = signal<AdminCustomerDetails | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly user = computed(() => this.data()?.user ?? null);
  protected readonly confirmStatus = signal(false);
  protected readonly confirmReset = signal(false);
  protected readonly confirmRole = signal(false);
  protected readonly password = this.nn.control('', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]);

  constructor() { this.load(); }

  protected load(): void {
    this.state.set('loading');
    this.service.byId(this.id()).subscribe({
      next: (d) => { this.data.set(d); this.state.set('ready'); },
      error: (e: unknown) => { this.loadError.set(apiMessage(e, 'العميل مش موجود.')); this.state.set('error'); },
    });
  }

  protected toggle(): void {
    const u = this.user()!;
    this.act.run('status', this.service.setStatus(u._id, !u.isActive), {
      ok: u.isActive ? 'تم إيقاف الحساب' : 'تم تفعيل الحساب', toastError: false,
      done: (r) => { this.data.update((d) => d && { ...d, user: { ...d.user, ...r } }); this.confirmStatus.set(false); },
    });
  }

  protected toggleRole(): void {
    const u = this.user()!;
    const emp = u.role === 'employee';
    this.act.run('role', emp ? this.service.removeEmployee(u._id) : this.service.makeEmployee(u._id), {
      ok: emp ? 'اتلغت صفة الموظف' : 'اتعيّن كموظف', toastError: false,
      done: (r) => { this.data.update((d) => d && { ...d, user: { ...d.user, ...r, role: emp ? 'customer' : 'employee' } }); this.confirmRole.set(false); },
    });
  }

  protected openReset(): void { this.act.clearError(); this.password.reset(''); this.confirmReset.set(true); }

  protected reset(): void {
    if (this.password.invalid) { this.password.markAsTouched(); return; }
    this.act.run('reset', this.service.resetPassword(this.user()!._id, this.password.value), {
      ok: 'تم تغيير كلمة السر. بلّغ العميل بيها.', toastError: false,
      done: () => { this.password.reset(''); this.confirmReset.set(false); },
    });
  }
}
