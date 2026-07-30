import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BrandService } from '../../../core/services/brand/brand.service';
import { SortService } from '../../../core/services/sort/sort.service';

@Component({
  selector: 'app-filter',
  templateUrl: './filter.component.html',
  styleUrl: './filter.component.scss'
})
export class FilterComponent implements OnInit {
  brands: any[] = [];
  sorts: any[] = [];
  categoryName: string = '';

  // Multi-select arrays
  selectedBrandIds: string[] = [];
  selectedSortIds: string[] = [];

  // Price range
  minPrice: number = 0;
  maxPrice: number = 20000;
  priceRange = {
    min: 0,
    max: 20000
  };

  // UI state
  sectionsExpanded = {
    sorts: true,
    brands: true,
    price: true
  };

  showAllBrands: boolean = false;
  initialBrandCount: number = 7;

  @Output() filterChanged = new EventEmitter<any>();

  constructor(
    private _brand: BrandService,
    private _sort: SortService,
    private _routeActiv: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this._routeActiv.paramMap.subscribe(params => {
      this.categoryName = params.get('categoryName') || '';
      if (this.categoryName && this.categoryName !== 'all') {
        this.loadBrands();
        this.loadSorts();
      }
    });
  }

  loadBrands(): void {
    this._brand.getBrandsByCategoryName(this.categoryName).subscribe((res: any) => {
      this.brands = res;
    });
  }

  loadSorts(): void {
    this._sort.getSortsByCategoryName(this.categoryName).subscribe((res: any) => {
      this.sorts = res;
    });
  }

  get displayedBrands(): any[] {
    if (this.showAllBrands || this.brands.length <= this.initialBrandCount) {
      return this.brands;
    }
    return this.brands.slice(0, this.initialBrandCount);
  }

  toggleSection(section: 'sorts' | 'brands' | 'price'): void {
    this.sectionsExpanded[section] = !this.sectionsExpanded[section];
  }

  toggleShowAllBrands(): void {
    this.showAllBrands = !this.showAllBrands;
  }

  onSortChange(event: any, sortId: string): void {
    if (event.target.checked) {
      this.selectedSortIds.push(sortId);
    } else {
      this.selectedSortIds = this.selectedSortIds.filter(id => id !== sortId);
    }
    this.emitFilters();
  }

  onBrandChange(event: any, brandId: string): void {
    if (event.target.checked) {
      this.selectedBrandIds.push(brandId);
    } else {
      this.selectedBrandIds = this.selectedBrandIds.filter(id => id !== brandId);
    }
    this.emitFilters();
  }

  toggleSort(sortId: string): void {
    const index = this.selectedSortIds.indexOf(sortId);
    if (index > -1) {
      this.selectedSortIds.splice(index, 1);
    } else {
      this.selectedSortIds.push(sortId);
    }
    this.emitFilters();
  }

  toggleBrand(brandId: string): void {
    const index = this.selectedBrandIds.indexOf(brandId);
    if (index > -1) {
      this.selectedBrandIds.splice(index, 1);
    } else {
      this.selectedBrandIds.push(brandId);
    }
    this.emitFilters();
  }

  onPriceChange(): void {
    // Ensure minPrice doesn't go below 0
    if (this.minPrice < 0) {
      this.minPrice = 0;
    }

    // Ensure maxPrice doesn't exceed the maximum range
    if (this.maxPrice > this.priceRange.max) {
      this.maxPrice = this.priceRange.max;
    }

    // Ensure minPrice doesn't exceed maxPrice
    if (this.minPrice > this.maxPrice) {
      this.minPrice = this.maxPrice;
    }

    // Ensure maxPrice is at least minPrice
    if (this.maxPrice < this.minPrice) {
      this.maxPrice = this.minPrice;
    }

    this.emitFilters();
  }

  clearSortFilters(): void {
    this.selectedSortIds = [];
    this.emitFilters();
  }

  clearFilters(): void {
    this.selectedBrandIds = [];
    this.selectedSortIds = [];
    this.minPrice = 0;
    this.maxPrice = 20000;
    this.emitFilters();
  }

  hasActiveFilters(): boolean {
    return this.selectedBrandIds.length > 0 ||
      this.selectedSortIds.length > 0 ||
      this.minPrice !== 0 ||
      this.maxPrice !== 20000;
  }

  emitFilters(): void {
    this.filterChanged.emit({
      brandIds: this.selectedBrandIds.length > 0 ? this.selectedBrandIds : null,
      sortIds: this.selectedSortIds.length > 0 ? this.selectedSortIds : null,
      minPrice: this.minPrice,
      maxPrice: this.maxPrice
    });
  }
}