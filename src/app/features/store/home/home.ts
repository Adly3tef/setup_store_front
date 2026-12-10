import { Component } from '@angular/core';
import { ComebackBanner } from '../comeback/comeback-banner';
import { HomeCategoryStrip } from './category-strip/category-strip';
import { HomeContact } from './contact/home-contact';
import { Hero } from './hero/hero';
import { HomeFeatured } from './featured/featured';
import { HomeRows } from './rows/rows';
import { HomeSectors } from './sectors/sectors';
import { HomeReviews } from './reviews/home-reviews';
import { HomeSteps } from './steps/steps';
import { HomeTrust } from './trust/trust';
import { HomeValues } from './values/values';

/** الصفحة الرئيسية (شكل متجر): لافتة، كروت أقسام فوقها، شريط ثقة، صفوف منتجات، قطاعات، خطوات التجهيز. */
@Component({
  selector: 'app-home',
  imports: [ComebackBanner, HomeCategoryStrip, Hero, HomeTrust, HomeRows, HomeFeatured, HomeSectors, HomeSteps, HomeValues, HomeReviews, HomeContact],
  host: { class: 'home' },
  styles: `:host { display: block; padding-bottom: 40px; background: var(--page-bg); } .stack > app-home-sectors, .stack > app-home-steps, .stack > app-home-values, .stack > app-home-contact { content-visibility: auto; contain-intrinsic-size: auto 420px; } .tail { margin-top: 28px; } .stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; margin-top: 16px; }`,
  template: `
    <app-hero />
    <div class="container stack">
      <app-home-category-strip />
    </div>
    <div class="stack"><app-home-sectors /></div>
    <div class="container stack">
      <app-comeback-banner />
      <app-home-rows />
      <app-home-featured />
    </div>
    <div class="stack">
      <app-home-steps />
      <app-home-values />
      <app-home-reviews />
      <app-home-contact />
    </div>
    <div class="container tail"><app-home-trust /></div>
  `,
})
export class Home {}
