import { Pipe, PipeTransform } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
  name: 'translateCategory',
  pure: false // Makes it update when language changes
})
export class TranslateCategoryPipe implements PipeTransform {
  constructor(private translate: TranslateService) {}

  transform(value: any): string {
    if (!value) {
      return '';
    }

    // If it's already a string (like a breadcrumb label key), translate it
    if (typeof value === 'string') {
      // Check if it's a translation key
      const translated = this.translate.instant(value);
      // If translation exists and is different from key, return it
      if (translated && translated !== value) {
        return translated;
      }
      // Otherwise return the original string
      return value;
    }

    // If it's an object with language properties (category name object)
    if (typeof value === 'object') {
      const currentLang = this.translate.currentLang || this.translate.defaultLang || 'fr';
      
      // Return current language or fallback to fr, then en, then ar, then first available
      return value[currentLang] || 
             value['fr'] || 
             value['en'] || 
             value['ar'] || 
             Object.values(value)[0] || 
             '';
    }

    return value;
  }
}