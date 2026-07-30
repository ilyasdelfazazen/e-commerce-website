import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../../../core/services/product/product.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SortService } from '../../../../core/services/sort/sort.service';
import { CartService } from '../../../../core/services/cart/cart.service';
import { environment } from '../../../../../environments/environment';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { LanguageService } from '../../../../core/services/language/language.service';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
})
export class ProductListComponent implements OnInit {
  public apiUpload = `${environment.uploadUrl}/product/images/`;

  // Pagination for recent products
  first: number = 0;
  rows: number = 12;
  totalRecords: number = 0;
  isRTL: boolean = false;

  products: any[] = [];
  allProducts: any[] = []; // Store all products for client-side filtering
  sorts: any[] = [];
  categoryName: string = '';
  sortId: string = '';
  currentParams: any;
  currentFilters: any = {};
  searchTerm: string = '';

  constructor(
    private _prod: ProductService,
    private _sort: SortService,
    private _product: ProductService,
    private _cart: CartService,
    private routeActiv: ActivatedRoute,
    private router: Router,
    public _language: LanguageService,
    private breakpointObserver: BreakpointObserver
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
    this.routeActiv.paramMap.subscribe((params) => {
      this.categoryName = params.get('categoryName') || '';
      this.currentParams = this.categoryName;
      this.sortId = params.get('sortId') || '';

      this.routeActiv.queryParams.subscribe((queryParams) => {
        this.searchTerm = queryParams['search'] || '';

        if (this.categoryName) {
          this.loadProducts();

          if (this.categoryName !== 'all') {
            this._sort
              .getSortsByCategoryName(this.categoryName)
              .subscribe((res:any) => {
                this.sorts = res;
              });
          }
        }
      });
    });
  }

  loadProducts() {
    if (this.searchTerm) {
      if (this.categoryName === 'all') {
        this._prod.searchProducts(this.searchTerm).subscribe((res :any) => {
          this.allProducts = res;
          this.applyClientSideFilters();
        });
      } else {
        this._prod
          .searchProductsByCategory(this.categoryName, this.searchTerm)
          .subscribe((res:any) => {
            this.allProducts = res;
            this.applyClientSideFilters();
          });
      }
    } else if (this.sortId) {
      this._prod
        .getProductsBySortName(this.categoryName, this.sortId)
        .subscribe((res:any) => {
          this.allProducts = res;
          this.applyClientSideFilters();
        });
    } else {
      if (this.categoryName === 'all') {
        this._prod.getFullyActivatedProducts().subscribe((res) => {
          this.allProducts = res;
          this.applyClientSideFilters();
        });
      } else {
        this._prod
          .getFullActivatedProductsByCategoryName(this.categoryName)
          .subscribe((res:any) => {
            this.allProducts = res;
            this.applyClientSideFilters();
          });
      }
    }
  }

  applyFilters(filters: any) {
    this.currentFilters = filters;
    this.applyClientSideFilters();
  }

  applyClientSideFilters() {
    let filteredProducts = [...this.allProducts];

    // Apply brand filter (multi-select)
    if (this.currentFilters.brandIds && this.currentFilters.brandIds.length > 0) {
      filteredProducts = filteredProducts.filter(product =>
        this.currentFilters.brandIds.includes(product.brandId?._id)
      );
    }

    // Apply sort filter (multi-select)
    if (this.currentFilters.sortIds && this.currentFilters.sortIds.length > 0) {
      filteredProducts = filteredProducts.filter(product =>
        this.currentFilters.sortIds.includes(product.sortId?._id)
      );
    }

    // Apply price range filter
    if (this.currentFilters.minPrice !== null && this.currentFilters.minPrice !== undefined) {
      filteredProducts = filteredProducts.filter(product => {
        const price = product.actualPrice || product.originalPrice;
        return price >= this.currentFilters.minPrice;
      });
    }

    if (this.currentFilters.maxPrice !== null && this.currentFilters.maxPrice !== undefined) {
      filteredProducts = filteredProducts.filter(product => {
        const price = product.actualPrice || product.originalPrice;
        return price <= this.currentFilters.maxPrice;
      });
    }

    this.products = filteredProducts;
    this.totalRecords = filteredProducts.length;
    this.first = 0; // Reset to first page when filters change
  }

  addToCart(product: any) {
    this._cart.addToCart(product);
    this._product.trackAddToCart(product._id).subscribe();
    // Optional: Show a success message or notification
    alert('Produit ajouté au panier!');
  }

  navigate(params: string) {
    this.router.navigate(['/produits', params]);
  }
  
  onPageChange(event: any) {
    this.first = event.first;
    this.rows = event.rows;
  }
}