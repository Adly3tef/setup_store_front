import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { IconSprite } from './shared/ui/icon-sprite/icon-sprite';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, IconSprite],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  constructor() {
    // لو فيه جلسة محفوظة نتأكد إنها لسه صالحة (من غير ما نوقّف تحميل الصفحة)
    const auth = inject(AuthService);
    if (auth.isLoggedIn()) auth.refresh().pipe(takeUntilDestroyed()).subscribe();
  }
}
