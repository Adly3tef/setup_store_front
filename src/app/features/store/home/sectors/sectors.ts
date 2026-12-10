import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Sector } from '../../../../shared/models/sector';
import { localized } from '../../../../shared/utils/localized';
import { HOME_SECTORS } from '../home.config';
import { HomeService } from '../home.service';
import { SectionHead } from '../section-head/section-head';
import { productsCountLabel } from './products-count';

/** "جهّز منشأتك حسب نشاطها": كروت القطاعات (اسم + عدد المنتجات لو الباك بعته). بتفتح /fitout/<slug>. */
@Component({
  selector: 'app-home-sectors',
  imports: [ImgPipe, RouterLink, SectionHead],
  templateUrl: './sectors.html',
  styleUrl: './sectors.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeSectors {
  protected readonly cfg = HOME_SECTORS;
  protected readonly label = localized;
  protected readonly countLabel = productsCountLabel;
  protected readonly placeholders = Array.from({ length: HOME_SECTORS.limit });

  private readonly loaded = toSignal<Sector[] | null>(
    inject(HomeService).sectors().pipe(map((list) => list.slice(0, HOME_SECTORS.limit)), catchError(() => of<Sector[]>([]))),
    { initialValue: null },
  );
  protected readonly loading = computed(() => this.loaded() === null);
  protected readonly sectors = computed(() => this.loaded() ?? []);
}
