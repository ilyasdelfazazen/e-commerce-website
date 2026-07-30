import { Component } from '@angular/core';
import { OffreService } from '../../../core/services/offre/offre.service';
import { CartService } from '../../../core/services/cart/cart.service';
import { ProductService } from '../../../core/services/product/product.service';
import { environment } from '../../../../environments/environment';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { LanguageService } from '../../../core/services/language/language.service';
@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  public apiUpload = `${environment.uploadUrl}/product/images/`;

  recent_products: any;
  discounted_products: any;

  // Pagination for recent products
  first: number = 0;
  rows: number = 12;
  totalRecords: number = 0;
  isRTL: boolean = false;

  carouselResponsiveOptions: any[] = [
    {
      breakpoint: '1400px',
      numVisible: 6,
      numScroll: 2
    },
    {
      breakpoint: '1200px',
      numVisible: 4,
      numScroll: 2
    },
    {
      breakpoint: '992px',
      numVisible: 3,
      numScroll: 1
    },
    {
      breakpoint: '768px',
      numVisible: 2,
      numScroll: 1
    },
    {
      breakpoint: '576px',
      numVisible: 2,
      numScroll: 1
    }
  ];

  constructor(
    private _offre: OffreService,
    private _cart: CartService,
    private _product: ProductService,
    private breakpointObserver: BreakpointObserver,
    public _language: LanguageService
  ) {
    this.breakpointObserver.observe([
      Breakpoints.Handset,
      Breakpoints.Tablet
    ]).subscribe(result => {
      if (result.matches) {
        this.rows = 6;
      } else {
        this.rows = 12;
      }
    });
  }

  ngOnInit(): void {
    this._product.getRecentProducts()
      .subscribe(
        res => {
          this.recent_products = res;
          this.totalRecords = (res as any[]).length;
        },
        err => {
          // console.log(err);
        }
      );

    this._product.getDiscountedProducts()
      .subscribe(
        res => {
          this.discounted_products = res;
        },
        err => {
          // console.log(err);
        }
      );

    // Check initial RTL status
    this.isRTL = this._language.isRTL();

    // Subscribe to language changes to update RTL status
    this._language.currentLang$.subscribe(() => {
      this.isRTL = this._language.isRTL();
    }); 
  }

  onPageChange(event: any) {
    this.first = event.first;
    this.rows = event.rows;
  }

  addToCart(product: any) {
    this._cart.addToCart(product);
    this._product.trackAddToCart(product._id).subscribe();
    // Optional: Show a success message or notification
    alert('Produit ajouté au panier!');
  }
}
