import { Component, OnInit } from '@angular/core';
import { SortService } from '../../../../../core/services/sort/sort.service';
import { CategoryService } from '../../../../../core/services/category/category.service';
import { ProductService } from '../../../../../core/services/product/product.service';
import { TranslateService } from '@ngx-translate/core';
import { BOOTSTRAP_ICONS } from '../../../../../core/constants/bootstrap-icons.constants';

@Component({
  selector: 'app-sort-management',
  templateUrl: './sort-management.component.html',
  styleUrl: './sort-management.component.scss'
})
export class SortManagementComponent implements OnInit {
  sorts: any[] = [];
  categories: any[] = [];
  displayDialog: boolean = false;
  selectedSort: any = null;
  isEditMode: boolean = false;
  
  // Icon search
  iconSearchQuery: string = '';
  filteredIconOptions: string[] = [];

  newSort = {
    name: {
      fr: '',
      en: '',
      ar: ''
    },
    categoryId: '',
    icon: '',
    isActive: true
  };

  // Bootstrap Icons for sorts
  iconOptions = BOOTSTRAP_ICONS;

  constructor(
    private sortService: SortService,
    private categoryService: CategoryService,
    private productService: ProductService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
    this.loadSorts();
    this.filteredIconOptions = [...this.iconOptions];
  }

  loadCategories() {
    this.categoryService.getAllCategories().subscribe(
      (res: any) => {
        this.categories = res;
      },
      (error: any) => {
        console.error('Error loading categories:', error);
        this.translate.get('sortManagement.errorLoadingData').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  loadSorts() {
    this.sortService.getAllSorts().subscribe(
      (res: any) => {
        this.sorts = res;
        this.loadProductCounts();
      },
      (error: any) => {
        console.error('Error loading sorts:', error);
        this.translate.get('sortManagement.errorLoadingData').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  loadProductCounts() {
    this.productService.getAllProducts().subscribe(
      (products: any) => {
        this.sorts.forEach(sort => {
          sort.productCount = products.filter(
            (p: any) => p.sortId && p.sortId._id === sort._id
          ).length;
        });
      },
      (error: any) => {
        console.error('Error loading product counts:', error);
      }
    );
  }

  openCreateDialog() {
    this.isEditMode = false;
    this.newSort = {
      name: {
        fr: '',
        en: '',
        ar: ''
      },
      categoryId: '',
      icon: '',
      isActive: true
    };
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
    this.displayDialog = true;
  }

  openEditDialog(sort: any) {
    this.isEditMode = true;
    this.selectedSort = sort;
    this.newSort = {
      name: {
        fr: sort.name.fr || '',
        en: sort.name.en || '',
        ar: sort.name.ar || ''
      },
      categoryId: sort.categoryId?._id || '',
      icon: sort.icon || '',
      isActive: sort.isActive
    };
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
    this.displayDialog = true;
  }

  selectIcon(icon: string) {
    this.newSort.icon = icon;
  }

  searchIcons() {
    const query = this.iconSearchQuery.toLowerCase().trim();
    
    if (!query) {
      this.filteredIconOptions = [...this.iconOptions];
      return;
    }

    this.filteredIconOptions = this.iconOptions.filter(icon => {
      const iconName = icon.replace('bi-', '');
      return iconName.includes(query);
    });
  }

  clearIconSearch() {
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
  }

  saveSort() {
    if (!this.newSort.name.fr) {
      this.translate.get('sortManagement.frenchRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    if (!this.newSort.categoryId) {
      this.translate.get('sortManagement.categoryRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    if (this.isEditMode && this.selectedSort) {
      this.sortService.updateSort(this.selectedSort._id, this.newSort).subscribe(
        (res: any) => {
          this.loadSorts();
          this.displayDialog = false;
          this.translate.get('sortManagement.updateSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error updating sort:', error);
          this.translate.get('sortManagement.updateError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    } else {
      this.sortService.createSort(this.newSort).subscribe(
        (res: any) => {
          this.loadSorts();
          this.displayDialog = false;
          this.translate.get('sortManagement.createSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error creating sort:', error);
          this.translate.get('sortManagement.createError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    }
  }

  deleteSort(id: string) {
    const sort = this.sorts.find(s => s._id === id);
    
    if (sort && sort.productCount > 0) {
      // Show warning about cascade delete
      this.translate.get([
        'sortManagement.deleteCascadeWarning',
        'sortManagement.deleteConfirm'
      ]).subscribe((translations: any) => {
        const warningMessage = translations['sortManagement.deleteCascadeWarning']
          .replace('{count}', sort.productCount);
        
        if (!confirm(warningMessage + '\n\n' + translations['sortManagement.deleteConfirm'])) {
          return;
        }
        this.performDelete(id);
      });
    } else {
      this.translate.get('sortManagement.deleteConfirm').subscribe((message: string) => {
        if (!confirm(message)) {
          return;
        }
        this.performDelete(id);
      });
    }
  }

  private performDelete(id: string) {
    this.sortService.deleteSort(id).subscribe(
      (res: any) => {
        this.loadSorts();
        
        // Show success message with deleted products count
        if (res.deletedProductsCount > 0) {
          this.translate.get('sortManagement.deleteSuccessWithProducts').subscribe((message: string) => {
            this.showSuccess(message.replace('{count}', res.deletedProductsCount));
          });
        } else {
          this.translate.get('sortManagement.deleteSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        }
      },
      (error: any) => {
        console.error('Error deleting sort:', error);
        this.translate.get('sortManagement.deleteError').subscribe((message: string) => {
          this.showError(message + ': ' + (error.error?.message || error.message));
        });
      }
    );
  }

  toggleActive(sort: any) {
    const updatedData = {
      ...sort,
      categoryId: sort.categoryId._id,
      isActive: !sort.isActive
    };

    this.sortService.updateSort(sort._id, updatedData).subscribe(
      (res: any) => {
        this.loadSorts();
        const statusKey = updatedData.isActive ? 'sortManagement.activated' : 'sortManagement.deactivated';
        this.translate.get(statusKey).subscribe((message: string) => {
          this.showSuccess(message);
        });
      },
      (error: any) => {
        console.error('Error toggling sort status:', error);
        this.translate.get('sortManagement.toggleError').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  getCategoryName(categoryId: any): string {
    if (!categoryId) return 'N/A';
    return categoryId.name || 'N/A';
  }

  private showSuccess(message: string) {
    alert(message);
  }

  private showError(message: string) {
    alert(message);
  }
}