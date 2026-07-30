import { Component, OnInit, OnDestroy } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Observable, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';
import { CartService } from '../../../core/services/cart/cart.service';
import { LanguageService } from '../../../core/services/language/language.service';
import { AuthService } from '../../../core/services/auth/auth.service';
import { GeneralService } from '../../../core/services/general/general.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit, OnDestroy {
  public apiUpload = `${environment.uploadUrl}/general/website-logo/`;
  
  isMobile$: Observable<boolean>;
  isMenuOpen = false;
  cartCount = 0;
  selectedLang = 'fr';

  website: any = {};
  private langSubscription?: Subscription;

  constructor(
    private breakpointObserver: BreakpointObserver,
    private cartService: CartService,
    private languageService: LanguageService,
    private _general: GeneralService,
    public _auth: AuthService
  ) {
    this.isMobile$ = this.breakpointObserver
      .observe([Breakpoints.Handset, Breakpoints.Tablet])
      .pipe(map((result) => result.matches));
  }

  ngOnInit(): void {
    this._general.getGeneral().subscribe({
      next: (res) => (this.website = res),
      // error: (err) =>  console.log(err),
    });
    // Subscribe to cart changes
    this.cartService.cartItems$.subscribe(() => {
      this.cartCount = this.cartService.getCartCount();
    });

    // Initialize cart count
    this.cartCount = this.cartService.getCartCount();

    // Subscribe to language changes
    this.langSubscription = this.languageService.currentLang$.subscribe(
      (lang) => {
        this.selectedLang = lang;
      }
    );

    // Set initial language
    this.selectedLang = this.languageService.getCurrentLanguage();
  }

  ngOnDestroy(): void {
    // Clean up subscription
    if (this.langSubscription) {
      this.langSubscription.unsubscribe();
    }
  }

  /**
   * Handle language change from dropdown
   */
  onLangChange(event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const lang = selectElement?.value || 'fr';
    this.languageService.changeLanguage(lang);
  }

  scrollToFooter(event: Event): void {
    // Only trigger scroll if on mobile/small screens
    if (window.innerWidth < 768) {
      event.preventDefault();
      const footer = document.getElementById('main-footer');
      if (footer) {
        footer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }
}
