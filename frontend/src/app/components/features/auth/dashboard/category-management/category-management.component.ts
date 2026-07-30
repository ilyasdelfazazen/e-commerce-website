import { Component, OnInit } from '@angular/core';
import { CategoryService } from '../../../../../core/services/category/category.service';
import { ProductService } from '../../../../../core/services/product/product.service';
import { TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { BOOTSTRAP_ICONS } from '../../../../../core/constants/bootstrap-icons.constants';

@Component({
  selector: 'app-category-management',
  templateUrl: './category-management.component.html',
  styleUrl: './category-management.component.scss'
})
export class CategoryManagementComponent implements OnInit {
  categories: any[] = [];
  displayDialog: boolean = false;
  selectedCategory: any = null;
  isEditMode: boolean = false;
  
  // Icon search
  iconSearchQuery: string = '';
  filteredIconOptions: string[] = [];

  newCategory = {
    name: {
      fr: '',
      en: '',
      ar: ''
    },
    icon: '',
    isActive: true
  };

  // Bootstrap Icons for categories
  iconOptions= BOOTSTRAP_ICONS;

  constructor(
    private categoryService: CategoryService,
    private productService: ProductService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
    this.filteredIconOptions = [...this.iconOptions];
  }

  loadCategories() {
    this.categoryService.getAllCategories().subscribe(
      (res: any) => {
        this.categories = res;
        this.loadProductCounts();
      },
      (error: any) => {
        console.error('Error loading categories:', error);
        this.translate.get('categoryManagement.errorLoadingData').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  loadProductCounts() {
    this.productService.getAllProducts().subscribe(
      (products: any) => {
        this.categories.forEach(category => {
          category.productCount = products.filter(
            (p: any) => p.categoryId._id === category._id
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
    this.newCategory = {
      name: {
        fr: '',
        en: '',
        ar: ''
      },
      icon: '',
      isActive: true
    };
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
    this.displayDialog = true;
  }

  openEditDialog(category: any) {
    this.isEditMode = true;
    this.selectedCategory = category;
    this.newCategory = {
      name: {
        fr: category.name.fr || '',
        en: category.name.en || '',
        ar: category.name.ar || ''
      },
      icon: category.icon || '',
      isActive: category.isActive
    };
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
    this.displayDialog = true;
  }

  selectIcon(icon: string) {
    this.newCategory.icon = icon;
  }

  searchIcons() {
    const query = this.iconSearchQuery.toLowerCase().trim();
    
    if (!query) {
      this.filteredIconOptions = [...this.iconOptions];
      return;
    }

    this.filteredIconOptions = this.iconOptions.filter(icon => {
      // Remove 'bi-' prefix for searching
      const iconName = icon.replace('bi-', '');
      return iconName.includes(query);
    });
  }

  clearIconSearch() {
    this.iconSearchQuery = '';
    this.filteredIconOptions = [...this.iconOptions];
  }

  saveCategory() {
    if (!this.newCategory.name.fr) {
      this.translate.get('categoryManagement.frenchRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    if (!this.newCategory.icon) {
      this.translate.get('categoryManagement.iconRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    if (this.isEditMode && this.selectedCategory) {
      this.categoryService.updateCategory(this.selectedCategory._id, this.newCategory).subscribe(
        (res: any) => {
          this.loadCategories();
          this.displayDialog = false;
          this.translate.get('categoryManagement.updateSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error updating category:', error);
          this.translate.get('categoryManagement.updateError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    } else {
      this.categoryService.createCategory(this.newCategory).subscribe(
        (res: any) => {
          this.loadCategories();
          this.displayDialog = false;
          this.translate.get('categoryManagement.createSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error creating category:', error);
          this.translate.get('categoryManagement.createError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    }
  }

  deleteCategory(id: string) {
    const category = this.categories.find(c => c._id === id);
    
    if (category && category.productCount > 0) {
      // Show warning about cascade delete
      this.translate.get([
        'categoryManagement.deleteCascadeWarning',
        'categoryManagement.deleteConfirm'
      ]).subscribe((translations: any) => {
        const warningMessage = translations['categoryManagement.deleteCascadeWarning']
          .replace('{count}', category.productCount);
        
        if (!confirm(warningMessage + '\n\n' + translations['categoryManagement.deleteConfirm'])) {
          return;
        }
        this.performDelete(id);
      });
    } else {
      this.translate.get('categoryManagement.deleteConfirm').subscribe((message: string) => {
        if (!confirm(message)) {
          return;
        }
        this.performDelete(id);
      });
    }
  }

  private performDelete(id: string) {
    this.categoryService.deleteCategory(id).subscribe(
      (res: any) => {
        this.loadCategories();
        
        const { deletedProductsCount, deletedBrandsCount, deletedSortsCount } = res;
        const hasDeletes = deletedProductsCount > 0 || deletedBrandsCount > 0 || deletedSortsCount > 0;
        
        if (hasDeletes) {
          // Build dynamic message based on what was deleted
          this.translate.get([
            'categoryManagement.deleteSuccessWithDetails',
            'categoryManagement.products',
            'categoryManagement.brands',
            'categoryManagement.sorts'
          ]).subscribe((translations: any) => {
            const details: string[] = [];
            
            if (deletedProductsCount > 0) {
              details.push(`${deletedProductsCount} ${translations['categoryManagement.products']}`);
            }
            if (deletedBrandsCount > 0) {
              details.push(`${deletedBrandsCount} ${translations['categoryManagement.brands']}`);
            }
            if (deletedSortsCount > 0) {
              details.push(`${deletedSortsCount} ${translations['categoryManagement.sorts']}`);
            }
            
            const detailsText = details.join(', ');
            const message = translations['categoryManagement.deleteSuccessWithDetails']
              .replace('{details}', detailsText);
            
            this.showSuccess(message);
          });
        } else {
          this.translate.get('categoryManagement.deleteSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        }
      },
      (error: any) => {
        console.error('Error deleting category:', error);
        this.translate.get('categoryManagement.deleteError').subscribe((message: string) => {
          this.showError(message + ': ' + (error.error?.message || error.message));
        });
      }
    );
  }

  toggleActive(category: any) {
    const updatedData = {
      ...category,
      isActive: !category.isActive
    };

    this.categoryService.updateCategory(category._id, updatedData).subscribe(
      (res: any) => {
        this.loadCategories();
        const statusKey = updatedData.isActive ? 'categoryManagement.activated' : 'categoryManagement.deactivated';
        this.translate.get(statusKey).subscribe((message: string) => {
          this.showSuccess(message);
        });
      },
      (error: any) => {
        console.error('Error toggling category status:', error);
        this.translate.get('categoryManagement.toggleError').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  private showSuccess(message: string) {
    alert(message);
  }

  private showError(message: string) {
    alert(message);
  }
}