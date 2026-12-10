import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';

/** الشريط الرفيع فوق الناف بار (topBarText من إعدادات الموقع). لو الأدمن سابه فاضي مبيظهرش. */
@Component({
  selector: 'app-top-bar',
  template: `@if (text(); as t) { <p class="bar" role="note"><span class="container">{{ t }}</span></p> }`,
  styles: `
    :host { display: block; }
    .bar { margin: 0; padding-block: 8px; text-align: center; font-size: 13.5px; font-weight: 600; line-height: 1.6; color: var(--white); background: var(--green-dark); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBar {
  private readonly settings = toSignal(inject(CatalogService).settings().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly text = computed(() => localized(this.settings()?.topBarText).trim() || null);
}
