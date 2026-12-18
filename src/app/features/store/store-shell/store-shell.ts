import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { VisitTracker } from '../../../core/visits/visit-tracker.service';
import { Chatbot } from '../chatbot/chatbot';
import { Footer } from '../footer/footer';
import { Navbar } from '../navbar/navbar';
import { Ticker } from '../ticker/ticker';
import { TopBar } from '../top-bar/top-bar';

/** إطار صفحات المتجر: الشريط العلوي والناف بار فوق وتحتهم الصفحة وبعدها الفوتر. صفحات الدخول والتسجيل مش جواه. */
@Component({
  selector: 'app-store-shell',
  imports: [TopBar, Navbar, Ticker, RouterOutlet, Footer, Chatbot],
  template: `<app-top-bar /><app-navbar /><app-ticker /><main><router-outlet /></main><app-footer /><app-chatbot />`,
  styles: `:host { display: flex; flex-direction: column; min-height: 100vh; background: var(--page-bg); } main { flex: 1; }`,
})
export class StoreShell {
  constructor() {
    // تسجيل الزيارة (مرة لكل جلسة، والأدمن والموظف مش بيتعدّوا)
    inject(VisitTracker).track();
  }
}
