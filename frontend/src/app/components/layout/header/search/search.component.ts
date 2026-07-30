import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CategoryService } from '../../../../core/services/category/category.service';
import { ProductService } from '../../../../core/services/product/product.service';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss']
})
export class SearchComponent implements OnInit, OnDestroy {
  public apiUpload = `${environment.uploadUrl}/product/images/`;
  categories: any;
  searchTerm: string = '';
  selectedCategory: string = 'all';

  // Live search properties
  searchResults: any[] = [];
  isSearching: boolean = false;
  showSuggestions: boolean = false;
  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  constructor(
    private _category: CategoryService,
    private _product: ProductService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Load categories
    this._category.getActivatedCategories().subscribe(res => {
      this.categories = res;
    });

    // Set up debounced search
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(searchTerm => {
        if (!searchTerm || searchTerm.trim().length < 2) {
          this.searchResults = [];
          this.isSearching = false;
          return [];
        }

        this.isSearching = true;

        // Search by category or all products
        if (this.selectedCategory === 'all') {
          return this._product.searchProducts(searchTerm);
        } else {
          return this._product.searchProductsByCategory(this.selectedCategory, searchTerm);
        }
      })
    ).subscribe({
      next: (results: any) => {
        this.searchResults = results;
        this.isSearching = false;
        this.showSuggestions = true;
      },
      error: (error) => {
        console.error('Search error:', error);
        this.searchResults = [];
        this.isSearching = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchTermChange(): void {
    // Normalize search term: trim whitespace and lowercase for consistent searching
    const normalizedTerm = this.searchTerm.trim().toLowerCase();
    this.searchSubject.next(normalizedTerm);
  }

  onSearch(): void {
    this.hideSuggestions();

    // Trim whitespace from search term
    const trimmedSearchTerm = this.searchTerm.trim();

    if (trimmedSearchTerm) {
      // Navigate to product-list with category and trimmed search term
      if (this.selectedCategory === 'all') {
        this.router.navigate(['/produits/all'], {
          queryParams: { search: trimmedSearchTerm }
        });
      } else {
        this.router.navigate(['/produits', this.selectedCategory], {
          queryParams: { search: trimmedSearchTerm }
        });
      }
    } else if (this.selectedCategory !== 'all') {
      // If no search term but category selected, navigate to category
      this.router.navigate(['/produits', this.selectedCategory]);
    }
  }

  selectProduct(product: any): void {
    this.hideSuggestions();
    this.router.navigate(['/produit/', product.categoryId.name.fr, product._id]);
    // // console.log('product:',product)
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.selectedCategory = 'all';
    this.searchResults = [];
    this.showSuggestions = false;
  }

  hideSuggestions(): void {
    // Delay to allow click events to fire
    setTimeout(() => {
      this.showSuggestions = false;
    }, 200);
  }

  onFocus(): void {
    if (this.searchResults.length > 0) {
      this.showSuggestions = true;
    }
  }
}