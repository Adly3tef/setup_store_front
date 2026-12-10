import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * سبرايت الأيقونات (SVG symbols). بيتحط مرة واحدة في app.html،
 * وأي صفحة تستخدم الأيقونة كده: <svg class="ico"><use href="#i-user" /></svg>
 * لإضافة أيقونة جديدة: ضيف <symbol id="i-اسمها"> في icon-sprite.html.
 */
@Component({
  selector: 'app-icon-sprite',
  templateUrl: './icon-sprite.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconSprite {}
