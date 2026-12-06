import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

export type ThemePreference = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'planilha-financeira:theme';

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly view = this.document.defaultView;
  private readonly systemTheme = this.view?.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  private readonly onSystemThemeChange = (): void => this.applyThemeToDocument();

  readonly preference = signal<ThemePreference>(this.loadPreference());

  constructor() {
    this.applyThemeToDocument();
    this.systemTheme?.addEventListener('change', this.onSystemThemeChange);
    inject(DestroyRef).onDestroy(() => {
      this.systemTheme?.removeEventListener('change', this.onSystemThemeChange);
    });
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    this.applyThemeToDocument();

    if (!this.view) {
      return;
    }

    try {
      this.view.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch (error) {
      console.error('Não foi possível salvar a preferência de tema.', error);
    }
  }

  private loadPreference(): ThemePreference {
    if (!this.view) {
      return 'light';
    }

    try {
      const savedPreference = this.view.localStorage.getItem(THEME_STORAGE_KEY);
      return isThemePreference(savedPreference) ? savedPreference : 'light';
    } catch (error) {
      console.error('Não foi possível carregar a preferência de tema.', error);
      return 'light';
    }
  }

  private applyThemeToDocument(): void {
    const preference = this.preference();
    const useDarkTheme =
      preference === 'dark' ||
      (preference === 'system' && this.systemTheme?.matches === true);

    this.document.documentElement.setAttribute('data-theme', useDarkTheme ? 'dark' : 'light');
  }
}
