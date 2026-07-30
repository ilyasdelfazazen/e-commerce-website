import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface Breadcrumb {
  label: string | any; // Can be string or category object with translations
  url: string;
}

@Injectable({
  providedIn: 'root'
})
export class BreadcrumbService {
  private breadcrumbsSubject = new BehaviorSubject<Breadcrumb[]>([]);
  public breadcrumbs$: Observable<Breadcrumb[]> = this.breadcrumbsSubject.asObservable();
  
  // Cache for category data
  private categoriesCache: Map<string, any> = new Map();

  constructor(private http: HttpClient) {
    this.loadCategories();
  }

  /**
   * Load all categories and cache them
   */
  private loadCategories(): void {
    this.http.get<any[]>('http://localhost:3000/category/active/all')
      .subscribe(
        categories => {
          categories.forEach(category => {
            // Store by both French name and ID for easy lookup
            if (category.name && category.name.fr) {
              this.categoriesCache.set(category.name.fr.toLowerCase(), category.name);
              this.categoriesCache.set(category._id, category.name);
            }
          });
        },
        error => console.error('Failed to load categories for breadcrumbs:', error)
      );
  }

  /**
   * Get category name object by category name string or ID
   */
  getCategoryName(categoryIdentifier: string): any {
    if (!categoryIdentifier) return null;
    
    // Try direct lookup
    let categoryName = this.categoriesCache.get(categoryIdentifier);
    if (categoryName) return categoryName;
    
    // Try case-insensitive lookup
    categoryName = this.categoriesCache.get(categoryIdentifier.toLowerCase());
    if (categoryName) return categoryName;
    
    // If not found, return the identifier as fallback
    return categoryIdentifier;
  }

  setBreadcrumbs(breadcrumbs: Breadcrumb[]): void {
    // Process breadcrumbs to replace category names with full objects
    const processedBreadcrumbs = breadcrumbs.map(breadcrumb => {
      // If the label looks like a category name (from URL), try to get the full object
      if (typeof breadcrumb.label === 'string' && 
          breadcrumb.url.includes('/produits/')) {
        const categoryName = this.getCategoryName(breadcrumb.label);
        if (categoryName && typeof categoryName === 'object') {
          return { ...breadcrumb, label: categoryName };
        }
      }
      return breadcrumb;
    });

    this.breadcrumbsSubject.next(processedBreadcrumbs);
  }

  getBreadcrumbs(): Breadcrumb[] {
    return this.breadcrumbsSubject.value;
  }

  addBreadcrumb(breadcrumb: Breadcrumb): void {
    const currentBreadcrumbs = this.breadcrumbsSubject.value;
    this.breadcrumbsSubject.next([...currentBreadcrumbs, breadcrumb]);
  }

  clear(): void {
    this.breadcrumbsSubject.next([]);
  }
}