import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { STORE_NAME } from '../../../core/config/store';
import { LEGAL_DOCS, LegalKind } from './legal.config';

/** /terms و /privacy: نفس الكمبوننت والنوع من data.kind، والنص في legal.config.ts. */
@Component({
  selector: 'app-legal',
  templateUrl: './legal.html',
  styleUrl: './legal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Legal {
  protected readonly doc = LEGAL_DOCS[(inject(ActivatedRoute).snapshot.data['kind'] as LegalKind) ?? 'terms'];

  constructor() {
    inject(Title).setTitle(`${this.doc.title} | ${STORE_NAME}`);
  }
}
