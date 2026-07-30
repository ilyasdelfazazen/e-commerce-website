import { Component, OnInit } from '@angular/core';
import { BrandService } from '../../../../../core/services/brand/brand.service';
import { CategoryService } from '../../../../../core/services/category/category.service';
import { ProductService } from '../../../../../core/services/product/product.service';
import { TranslateService } from '@ngx-translate/core';
import { environment } from '../../../../../../environments/environment';

@Component({
  selector: 'app-brand-management',
  templateUrl: './brand-management.component.html',
  styleUrl: './brand-management.component.scss'
})
export class BrandManagementComponent implements OnInit {
  brands: any[] = [];
  categories: any[] = [];
  displayDialog: boolean = false;
  selectedBrand: any = null;
  isEditMode: boolean = false;
  
  // Image upload
  selectedIconFile: File | null = null;
  iconPreviewUrl: string | null = null;
  apiUrl = environment.apiUrl;

  newBrand = {
    name: '',
    categoryId: '',
    icon: '',
    isActive: true
  };

  constructor(
    private brandService: BrandService,
    private categoryService: CategoryService,
    private productService: ProductService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
    this.loadBrands();
  }

  loadCategories() {
    this.categoryService.getAllCategories().subscribe(
      (res: any) => {
        this.categories = res;
      },
      (error: any) => {
        console.error('Error loading categories:', error);
        this.translate.get('brandManagement.errorLoadingData').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  loadBrands() {
    this.brandService.getAllBrands().subscribe(
      (res: any) => {
        this.brands = res;
        this.loadProductCounts();
      },
      (error: any) => {
        console.error('Error loading brands:', error);
        this.translate.get('brandManagement.errorLoadingData').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  loadProductCounts() {
    this.productService.getAllProducts().subscribe(
      (products: any) => {
        this.brands.forEach(brand => {
          brand.productCount = products.filter(
            (p: any) => p.brandId && p.brandId._id === brand._id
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
    this.newBrand = {
      name: '',
      categoryId: '',
      icon: '',
      isActive: true
    };
    this.selectedIconFile = null;
    this.iconPreviewUrl = null;
    this.displayDialog = true;
  }

  openEditDialog(brand: any) {
    this.isEditMode = true;
    this.selectedBrand = brand;
    this.newBrand = {
      name: brand.name || '',
      categoryId: brand.categoryId?._id || '',
      icon: brand.icon || '',
      isActive: brand.isActive
    };
    this.selectedIconFile = null;
    this.iconPreviewUrl = brand.icon ? `${this.apiUrl}/getimage/brands/icons/${brand.icon}` : null;
    this.displayDialog = true;
  }

  onIconSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        this.translate.get('brandManagement.invalidImageType').subscribe((message: string) => {
          this.showError(message);
        });
        event.target.value = '';
        return;
      }

      // Validate file size (2MB)
      if (file.size > 2 * 1024 * 1024) {
        this.translate.get('code_5461').subscribe((message: string) => {
          this.showError(message);
        });
        event.target.value = '';
        return;
      }

      this.selectedIconFile = file;

      // Create preview
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.iconPreviewUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeSelectedIcon() {
    this.selectedIconFile = null;
    this.iconPreviewUrl = null;
    this.newBrand.icon = '';
  }

  saveBrand() {
    if (!this.newBrand.name.trim()) {
      this.translate.get('brandManagement.frenchRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    if (!this.newBrand.categoryId) {
      this.translate.get('brandManagement.categoryRequired').subscribe((message: string) => {
        this.showError(message);
      });
      return;
    }

    // Create FormData for file upload
    const formData = new FormData();
    
    // Append simple name
    formData.append('name', this.newBrand.name.trim());
    formData.append('categoryId', this.newBrand.categoryId);
    formData.append('isActive', this.newBrand.isActive.toString());
    
    // Append icon file if selected
    if (this.selectedIconFile) {
      formData.append('icon', this.selectedIconFile);
    }

    if (this.isEditMode && this.selectedBrand) {
      this.brandService.updateBrand(this.selectedBrand._id, formData).subscribe(
        (res: any) => {
          this.loadBrands();
          this.displayDialog = false;
          this.translate.get('brandManagement.updateSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error updating brand:', error);
          this.translate.get('brandManagement.updateError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    } else {
      // For create, icon is required
      if (!this.selectedIconFile) {
        this.translate.get('brandManagement.logoRequired').subscribe((message: string) => {
          this.showError(message);
        });
        return;
      }

      this.brandService.createBrand(formData).subscribe(
        (res: any) => {
          this.loadBrands();
          this.displayDialog = false;
          this.translate.get('brandManagement.createSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        },
        (error: any) => {
          console.error('Error creating brand:', error);
          this.translate.get('brandManagement.createError').subscribe((message: string) => {
            this.showError(message + ': ' + (error.error?.message || error.message));
          });
        }
      );
    }
  }

  deleteBrand(id: string) {
    const brand = this.brands.find(b => b._id === id);
    
    if (brand && brand.productCount > 0) {
      // Show warning about cascade delete
      this.translate.get([
        'brandManagement.deleteCascadeWarning',
        'brandManagement.deleteConfirm'
      ]).subscribe((translations: any) => {
        const warningMessage = translations['brandManagement.deleteCascadeWarning']
          .replace('{count}', brand.productCount);
        
        if (!confirm(warningMessage + '\n\n' + translations['brandManagement.deleteConfirm'])) {
          return;
        }
        this.performDelete(id);
      });
    } else {
      this.translate.get('brandManagement.deleteConfirm').subscribe((message: string) => {
        if (!confirm(message)) {
          return;
        }
        this.performDelete(id);
      });
    }
  }

  private performDelete(id: string) {
    this.brandService.deleteBrand(id).subscribe(
      (res: any) => {
        this.loadBrands();
        
        // Show success message with deleted products count
        if (res.deletedProductsCount > 0) {
          this.translate.get('brandManagement.deleteSuccessWithProducts').subscribe((message: string) => {
            this.showSuccess(message.replace('{count}', res.deletedProductsCount));
          });
        } else {
          this.translate.get('brandManagement.deleteSuccess').subscribe((message: string) => {
            this.showSuccess(message);
          });
        }
      },
      (error: any) => {
        console.error('Error deleting brand:', error);
        this.translate.get('brandManagement.deleteError').subscribe((message: string) => {
          this.showError(message + ': ' + (error.error?.message || error.message));
        });
      }
    );
  }

  toggleActive(brand: any) {
    const formData = new FormData();
    formData.append('name', brand.name);
    formData.append('categoryId', brand.categoryId._id);
    formData.append('isActive', (!brand.isActive).toString());

    this.brandService.updateBrand(brand._id, formData).subscribe(
      (res: any) => {
        this.loadBrands();
        const statusKey = !brand.isActive ? 'brandManagement.activated' : 'brandManagement.deactivated';
        this.translate.get(statusKey).subscribe((message: string) => {
          this.showSuccess(message);
        });
      },
      (error: any) => {
        console.error('Error toggling brand status:', error);
        this.translate.get('brandManagement.toggleError').subscribe((message: string) => {
          this.showError(message);
        });
      }
    );
  }

  getCategoryName(categoryId: any): string {
    if (!categoryId) return 'N/A';
    return categoryId.name || 'N/A';
  }

  getBrandIconUrl(icon: string): string {
    return `${this.apiUrl}/getimage/brands/icons/${icon}`;
  }

  private showSuccess(message: string) {
    alert(message);
  }

  private showError(message: string) {
    alert(message);
  }
}