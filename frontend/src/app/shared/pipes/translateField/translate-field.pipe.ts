import { Pipe, PipeTransform } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
  name: 'translateField',
  pure: false // Makes it update when language changes
})
export class TranslateFieldPipe implements PipeTransform {
  constructor(private translate: TranslateService) {}

  transform(value: any, fallbackLang: string = 'fr'): string {
    if (!value || typeof value !== 'object') {
      return value;
    }

    const currentLang = this.translate.currentLang || this.translate.defaultLang || 'fr';
    
    // Return current language or fallback to fr, then en, then first available
    return value[currentLang] || 
           value[fallbackLang] || 
           value['en'] || 
           value['ar'] || 
           Object.values(value)[0] || 
           '';
  }
}