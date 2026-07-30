import { Component, OnInit, OnDestroy } from '@angular/core';
import { ProductService } from '../../../../../core/services/product/product.service';
import { environment } from '../../../../../../environments/environment';
import { CategoryService } from '../../../../../core/services/category/category.service';
import { SortService } from '../../../../../core/services/sort/sort.service';
import { BrandService } from '../../../../../core/services/brand/brand.service';
import { TranslateService } from '@ngx-translate/core';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';

@Component({
  selector: 'app-product-management',
  templateUrl: './product-management.component.html'
})
export class ProductManagementComponent implements OnInit, OnDestroy {
  public ApiUpProdImgs = `${environment.uploadUrl}/product/images/`;

  // Dialog states
  displayDialog = false;
  isEditMode = false;

  // Product data
  activatedProducts: any[] = [];
  deactivatedProducts: any[] = [];
  selectedProduct: any = null;

  // Reference data
  allCategories: any[] = [];
  allSorts: any[] = [];
  allBrands: any[] = [];
  selectedSortId: string | null = null;

  // Image handling
  selectedMainImg: File | null = null;
  additionalImages: (File | null)[] = Array(9).fill(null);
  previewMainImg: string | null = null;
  previewAdditionalImgs: (string | null)[] = Array(9).fill(null);
  imagesToDelete: number[] = [];

  // Loading states
  isLoading = true;
  isSaving = false;

  // Messages
  errorMessage: string | null = null;
  successMessage: string | null = null;

  // Cleanup
  private destroy$ = new Subject<void>();

  // Validation
  readonly MAX_MAIN_IMG_SIZE = 2 * 1024 * 1024;
  readonly MAX_ADDITIONAL_IMG_SIZE = 2 * 1024 * 1024;
  readonly ALLOWED_IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  // Category-based products and search
  productsByCategory: Map<string, { activated: any[], deactivated: any[] }> = new Map();
  searchTerms: Map<string, string> = new Map();
  filteredProductsByCategory: Map<string, { activated: any[], deactivated: any[] }> = new Map();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private sortService: SortService,
    private brandService: BrandService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadAllData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.cleanupImagePreviews();
  }

  /**
   * Load all required data in parallel
   */
  private loadAllData(): void {
    this.isLoading = true;

    forkJoin({
      activatedProducts: this.productService.getAllActivatedProducts(),
      deactivatedProducts: this.productService.getDactivatedProducts(),
      categories: this.categoryService.getAllCategories(),
      sorts: this.sortService.getAllSorts(),
      brands: this.brandService.getAllBrands()
    })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (data: any) => {
          this.activatedProducts = data.activatedProducts || [];
          this.deactivatedProducts = data.deactivatedProducts || [];
          this.allCategories = data.categories || [];
          this.allSorts = data.sorts || [];
          this.allBrands = data.brands || [];

          // Organize products by category
          this.organizeProductsByCategory();
        },
        error: (err) => {
          console.error('Error loading data:', err);
          const message = this.translate.instant('productManagement.errorLoadingData');
          this.showError(message);
          this.showDialogError(message);
        }
      });
  }

  /**
   * Organize products by category
   */
  private organizeProductsByCategory(): void {
    this.productsByCategory.clear();
    this.filteredProductsByCategory.clear();

    this.allCategories.forEach(category => {
      const categoryId = category._id;

      const activatedInCategory = this.activatedProducts.filter(
        p => p.categoryId?._id === categoryId || p.categoryId === categoryId
      );

      const deactivatedInCategory = this.deactivatedProducts.filter(
        p => p.categoryId?._id === categoryId || p.categoryId === categoryId
      );

      this.productsByCategory.set(categoryId, {
        activated: activatedInCategory,
        deactivated: deactivatedInCategory
      });

      this.filteredProductsByCategory.set(categoryId, {
        activated: [...activatedInCategory],
        deactivated: [...deactivatedInCategory]
      });

      this.searchTerms.set(categoryId, '');
    });
  }

  /**
   * Search products within a specific category
   */
  searchInCategory(categoryId: string, searchTerm: string): void {
    this.searchTerms.set(categoryId, searchTerm);

    const categoryProducts = this.productsByCategory.get(categoryId);
    if (!categoryProducts) return;

    const term = searchTerm.toLowerCase().trim();

    if (!term) {
      // Reset to all products if search is empty
      this.filteredProductsByCategory.set(categoryId, {
        activated: [...categoryProducts.activated],
        deactivated: [...categoryProducts.deactivated]
      });
      return;
    }

    // Filter products by name
    const filteredActivated = categoryProducts.activated.filter(
      p => p.name?.toLowerCase().includes(term)
    );

    const filteredDeactivated = categoryProducts.deactivated.filter(
      p => p.name?.toLowerCase().includes(term)
    );

    this.filteredProductsByCategory.set(categoryId, {
      activated: filteredActivated,
      deactivated: filteredDeactivated
    });
  }

  /**
   * Get filtered products for a category
   */
  getFilteredProducts(categoryId: string): { activated: any[], deactivated: any[] } {
    return this.filteredProductsByCategory.get(categoryId) || { activated: [], deactivated: [] };
  }

  /**
   * Get search term for a category
   */
  getSearchTerm(categoryId: string): string {
    return this.searchTerms.get(categoryId) || '';
  }

  /**
   * Open dialog to update existing product
   */
  openUpdateDialog(product: any): void {
    this.isEditMode = true;
    this.selectedProduct = JSON.parse(JSON.stringify(product));

    if (!this.selectedProduct.specifications) {
      this.selectedProduct.specifications = {};
    }

    if (!this.selectedProduct.description) {
      this.selectedProduct.description = { fr: '', en: '', ar: '' };
    }
    if (!this.selectedProduct.etat) {
      this.selectedProduct.etat = { fr: '', en: '', ar: '' };
    }

    this.selectedSortId = product.sortId?._id || null;
    this.resetImages();
    this.imagesToDelete = [];
    this.displayDialog = true;
  }

  deleteProduct(product: any): void {
    const confirmMessage = this.translate.instant('productManagement.deleteConfirm');
    const confirmDelete = confirm(confirmMessage);

    if (confirmDelete) {
      this.productService.deleteProduct(product._id)
        .subscribe({
          next: (res) => {
            // console.log(res);
            const message = this.translate.instant('productManagement.deleteSuccess');
            this.showSuccess(message);
            this.showDialogSuccess(message);
            this.loadAllData();
          },
          error: (err) => {
            console.error(err);
            const message = this.translate.instant('productManagement.deleteError');
            this.showError(message);
            this.showDialogError(message);
          }
        });
    }
  }

  /**
   * Open dialog to add new product
   */
  openAddDialog(): void {
    this.isEditMode = false;
    this.selectedProduct = this.createEmptyProduct();
    this.selectedSortId = null;
    this.resetImages();
    this.imagesToDelete = [];
    this.displayDialog = true;
  }

  /**
   * Create empty product structure
   */
  private createEmptyProduct(): any {
    return {
      name: '',
      isActive: true,
      categoryId: { _id: '' },
      brandId: { _id: '' },
      sortId: null,
      description: { fr: '', en: '', ar: '' },
      etat: { fr: '', en: '', ar: '' },
      originalPrice: 0,
      actualPrice: 0,
      stock: 0,
      warranty: 12,
      images: [],
      specifications: {
        processor: '',
        graphics: '',
        color: '',
        ram: '',
        storage: '',
        battery: '',
        camera: '',
        operatingSystem: '',
        dateManufactured: new Date().getFullYear(),
        connectivities: '',
        display: '',
        keyboard: '',
        charger: '',
        alimentation: '',
        mainCamera: '',
        selfieCamera: '',
        size: '',
        weight: '',
        ports: '',
        frequency: '',
        wireless: '',
        connecteur: ''
      }
    };
  }

  onSortIdChange(sortId: string): void {
    this.selectedSortId = sortId;
  }

  deleteUploadedImage(imageIndex: number): void {
    if (!this.selectedProduct || !this.selectedProduct.images) return;

    if (!this.imagesToDelete.includes(imageIndex)) {
      this.imagesToDelete.push(imageIndex);
    }

    this.selectedProduct.images.splice(imageIndex, 1);
  }

  selectMainImg(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];

    if (!this.validateImage(file, this.MAX_MAIN_IMG_SIZE)) {
      input.value = '';
      return;
    }

    this.selectedMainImg = file;
    this.createImagePreview(file, (preview) => {
      this.previewMainImg = preview;
    });
  }

  selectAdditionalImg(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];

    if (!this.validateImage(file, this.MAX_ADDITIONAL_IMG_SIZE)) {
      input.value = '';
      return;
    }

    this.additionalImages[index] = file;
    this.createImagePreview(file, (preview) => {
      this.previewAdditionalImgs[index] = preview;
    });
  }

  removeImage(type: 'main' | 'additional', index?: number): void {
    if (type === 'main') {
      this.selectedMainImg = null;
      if (this.previewMainImg) {
        URL.revokeObjectURL(this.previewMainImg);
        this.previewMainImg = null;
      }
    } else if (type === 'additional' && index !== undefined) {
      this.additionalImages[index] = null;
      if (this.previewAdditionalImgs[index]) {
        URL.revokeObjectURL(this.previewAdditionalImgs[index]!);
        this.previewAdditionalImgs[index] = null;
      }
    }
  }

  private validateImage(file: File, maxSize: number): boolean {
    if (!this.ALLOWED_IMG_TYPES.includes(file.type)) {
      const message = this.translate.instant('code_545');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (file.size > maxSize) {
      const message = this.translate.instant('code_5461');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    return true;
  }

  private createImagePreview(file: File, callback: (preview: string) => void): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      callback(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  private validateProduct(): boolean {
    if (!this.selectedProduct.name?.trim()) {
      const message = this.translate.instant('productManagement.nameRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (!this.selectedProduct.description?.fr?.trim()) {
      const message = this.translate.instant('productManagement.descriptionRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (!this.selectedProduct.etat?.fr?.trim()) {
      const message = 'Etat (Français) est requis';
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (!this.selectedProduct.categoryId?._id) {
      const message = this.translate.instant('productManagement.categoryRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (!this.selectedProduct.brandId?._id) {
      const message = this.translate.instant('productManagement.brandRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (!this.selectedProduct.originalPrice || this.selectedProduct.originalPrice <= 0) {
      const message = this.translate.instant('productManagement.originalPriceRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    if (this.selectedProduct.stock === null || this.selectedProduct.stock === undefined || this.selectedProduct.stock < 0) {
      const message = this.translate.instant('productManagement.stockRequired');
      this.showError(message);
      this.showDialogError(message);
      return false;
    }

    return true;
  }

  private buildFormData(): FormData {
    const formData = new FormData();

    formData.append('name', this.selectedProduct.name.trim());
    formData.append('isActive', String(this.selectedProduct.isActive));
    formData.append('categoryId', this.selectedProduct.categoryId._id || this.selectedProduct.categoryId);
    formData.append('brandId', this.selectedProduct.brandId._id || this.selectedProduct.brandId);

    if (this.selectedSortId) {
      formData.append('sortId', this.selectedSortId);
    }

    if (this.imagesToDelete.length > 0) {
      formData.append('imagesToDelete', JSON.stringify(this.imagesToDelete));
    }

    if (this.selectedMainImg) {
      formData.append('images', this.selectedMainImg);
    }

    this.additionalImages.forEach((file) => {
      if (file) {
        formData.append('images', file);
      }
    });

    formData.append('originalPrice', String(this.selectedProduct.originalPrice));
    formData.append('actualPrice', String(this.selectedProduct.actualPrice || this.selectedProduct.originalPrice));
    formData.append('stock', String(this.selectedProduct.stock));
    formData.append('warranty', String(this.selectedProduct.warranty || 12));

    // Description field (multi-language)
    formData.append('description[fr]', this.selectedProduct.description.fr.trim());
    if (this.selectedProduct.description.en) {
      formData.append('description[en]', this.selectedProduct.description.en.trim());
    }
    if (this.selectedProduct.description.ar) {
      formData.append('description[ar]', this.selectedProduct.description.ar.trim());
    }

    // Etat field (multi-language)
    if (this.selectedProduct.etat && this.selectedProduct.etat.fr) {
      formData.append('etat[fr]', this.selectedProduct.etat.fr.trim());
      if (this.selectedProduct.etat.en) {
        formData.append('etat[en]', this.selectedProduct.etat.en.trim());
      }
      if (this.selectedProduct.etat.ar) {
        formData.append('etat[ar]', this.selectedProduct.etat.ar.trim());
      }
    }

    Object.keys(this.selectedProduct.specifications).forEach(key => {
      const value = this.selectedProduct.specifications[key];
      if (value !== null && value !== undefined && value !== '') {
        formData.append(`specifications[${key}]`, String(value));
      }
    });

    return formData;
  }

  submitForm(): void {
    if (!this.validateProduct()) return;

    if (!this.isEditMode && !this.selectedMainImg) {
      const message = this.translate.instant('productManagement.mainImageRequired');
      this.showError(message);
      this.showDialogError(message);
      return;
    }

    this.isSaving = true;
    const formData = this.buildFormData();

    const operation = this.isEditMode
      ? this.productService.updateProduct(this.selectedProduct._id, formData)
      : this.productService.createProduct(formData);

    operation
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isSaving = false)
      )
      .subscribe({
        next: (res) => {
          // console.log('Product saved:', res);
          const message = this.isEditMode
            ? this.translate.instant('productManagement.updateSuccess')
            : this.translate.instant('productManagement.createSuccess');
          this.showSuccess(message);
          this.showDialogSuccess(message);
          this.displayDialog = false;
          this.resetForm();
          this.loadAllData();
        },
        error: (err) => {
          console.error('Save error:', err);
          const message = this.isEditMode
            ? this.translate.instant('productManagement.updateError')
            : this.translate.instant('productManagement.createError');
          this.showError(message);
          this.showDialogError(message);
        }
      });
  }

  private resetForm(): void {
    this.selectedProduct = null;
    this.selectedSortId = null;
    this.resetImages();
    this.imagesToDelete = [];
  }

  private resetImages(): void {
    this.selectedMainImg = null;
    this.additionalImages = Array(9).fill(null);
    this.cleanupImagePreviews();
  }

  private cleanupImagePreviews(): void {
    if (this.previewMainImg) {
      URL.revokeObjectURL(this.previewMainImg);
      this.previewMainImg = null;
    }
    this.previewAdditionalImgs.forEach(preview => {
      if (preview) URL.revokeObjectURL(preview);
    });
    this.previewAdditionalImgs = Array(9).fill(null);
  }

  // Component message display (existing)
  private showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = null;
    setTimeout(() => {
      this.errorMessage = null;
    }, 5000);
  }

  private showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = null;
    setTimeout(() => {
      this.successMessage = null;
    }, 5000);
  }

  // JavaScript dialog prompts (new)
  private showDialogError(message: string): void {
    alert('' + message);
  }

  private showDialogSuccess(message: string): void {
    alert('' + message);
  }

  closeDialog(): void {
    this.displayDialog = false;
    this.resetForm();
  }

  trackByIndex(index: number): number {
    return index;
  }

  trackById(index: number, item: any): string {
    return item._id;
  }
}