import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  private document = inject(DOCUMENT);
  private translate = inject(TranslateService);
  private router = inject(Router);

  private currentLangSubject = new BehaviorSubject<string>('fr');
  public currentLang$: Observable<string> = this.currentLangSubject.asObservable();

  private readonly STORAGE_KEY = 'lang';
  private readonly DEFAULT_LANG = 'fr';
  private readonly AVAILABLE_LANGS = ['en', 'fr', 'ar'];
  private readonly RTL_LANGS = ['ar']; // Languages that use RTL

  constructor() {
    this.initializeLanguage();
  }

  /**
   * Initialize language from localStorage or use default
   */
  private initializeLanguage(): void {
    const savedLang = this.getSavedLanguage();
    this.translate.setDefaultLang(this.DEFAULT_LANG);
    this.translate.use(savedLang);
    this.currentLangSubject.next(savedLang);
    this.setDirection(savedLang);
  }

  /**
   * Get saved language from localStorage
   */
  private getSavedLanguage(): string {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    return saved && this.AVAILABLE_LANGS.includes(saved) ? saved : this.DEFAULT_LANG;
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): string {
    return this.currentLangSubject.value;
  }

  /**
   * Change language and refresh the current page
   */
  changeLanguage(lang: string): void {
    if (!this.AVAILABLE_LANGS.includes(lang)) {
      console.warn(`Language "${lang}" is not available. Using default.`);
      lang = this.DEFAULT_LANG;
    }

    // Update language
    this.translate.use(lang);
    localStorage.setItem(this.STORAGE_KEY, lang);
    this.currentLangSubject.next(lang);

    // Set text direction based on language
    this.setDirection(lang);

    // Refresh current route to apply translations
    this.refreshCurrentRoute();
  }

  /**
   * Set text direction (LTR or RTL) based on language
   */
  private setDirection(lang: string): void {
    const htmlElement = this.document.documentElement;
    const bodyElement = this.document.body;
    
    if (this.RTL_LANGS.includes(lang)) {
      // Set RTL for Arabic
      htmlElement.setAttribute('dir', 'rtl');
      htmlElement.setAttribute('lang', lang);
      bodyElement.classList.add('rtl');
      bodyElement.classList.remove('ltr');
    } else {
      // Set LTR for other languages
      htmlElement.setAttribute('dir', 'ltr');
      htmlElement.setAttribute('lang', lang);
      bodyElement.classList.add('ltr');
      bodyElement.classList.remove('rtl');
    }
  }

  /**
   * Refresh the current route to reload translations
   */
  private refreshCurrentRoute(): void {
    const currentUrl = this.router.url;
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate([currentUrl]);
    });
  }

  /**
   * Get available languages
   */
  getAvailableLanguages(): string[] {
    return [...this.AVAILABLE_LANGS];
  }

  /**
   * Check if a language is available
   */
  isLanguageAvailable(lang: string): boolean {
    return this.AVAILABLE_LANGS.includes(lang);
  }

  /**
   * Check if current language is RTL
   */
  isRTL(): boolean {
    return this.RTL_LANGS.includes(this.currentLangSubject.value);
  }

  /**
   * Get current text direction
   */
  getDirection(): 'ltr' | 'rtl' {
    return this.isRTL() ? 'rtl' : 'ltr';
  }
}