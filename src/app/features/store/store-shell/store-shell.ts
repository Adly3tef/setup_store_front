import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Chatbot } from '../chatbot/chatbot';
import { Footer } from '../footer/footer';
import { Navbar } from '../navbar/navbar';
import { TopBar } from '../top-bar/top-bar';

/** إطار صفحات المتجر: الشريط العلوي والناف بار فوق وتحتهم الصفحة وبعدها الفوتر. صفحات الدخول والتسجيل مش جواه. */
@Component({
  selector: 'app-store-shell',
  imports: [TopBar, Navbar, RouterOutlet, Footer, Chatbot],
  template: `<app-top-bar /><app-navbar /><main><router-outlet /></main><app-footer /><app-chatbot />`,
  styles: `:host { display: flex; flex-direction: column; min-height: 100vh; background: var(--page-bg); } main { flex: 1; }`,
})
export class StoreShell {}
