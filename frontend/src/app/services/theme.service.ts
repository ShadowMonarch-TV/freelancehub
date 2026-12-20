import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly KEY = 'fh_theme';
  isDark = signal<boolean>(localStorage.getItem(this.KEY) === 'dark');

  constructor() {
    this.apply();
  }

  toggle() {
    this.isDark.update((v) => !v);
    localStorage.setItem(this.KEY, this.isDark() ? 'dark' : 'light');
    this.apply();
  }

  private apply() {
    document.documentElement.setAttribute('data-theme', this.isDark() ? 'dark' : 'light');
  }
}
