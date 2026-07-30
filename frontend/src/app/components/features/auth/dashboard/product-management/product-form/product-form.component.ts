import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { environment } from '../../../../../../../environments/environment';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html'
})
export class ProductFormComponent implements OnInit {
  @Input() product: any;
  @Input() allCategories: any[] = [];
  @Input() allSorts: any[] = [];
  @Input() allBrands: any[] = [];
  @Input() selectedSortId: string | null = null;
  @Input() isEditMode: boolean = false;
  @Input() isSaving: boolean = false;
  @Input() previewMainImg: string | null = null;
  @Input() previewAdditionalImgs: (string | null)[] = Array(9).fill(null);

  @Output() sortIdChange = new EventEmitter<string>();
  @Output() submitForm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
  @Output() mainImageSelected = new EventEmitter<Event>();
  @Output() additionalImageSelected = new EventEmitter<{ event: Event, index: number }>();
  @Output() imageRemoved = new EventEmitter<{ type: 'main' | 'additional', index?: number }>();
  @Output() uploadedImageDeleted = new EventEmitter<number>();

  public ApiUpProdImgs = `${environment.uploadUrl}/product/images/`;

  // Image handling
  selectedMainImg: File | null = null;
  additionalImages: (File | null)[] = Array(9).fill(null);

  constructor(private translate: TranslateService) { }

  ngOnInit(): void {
  }

  /**
   * Handle sort selection change
   */
  onSortChange(sortId: string): void {
    this.sortIdChange.emit(sortId);
  }

  /**
   * Handle main image selection
   */
  onMainImageSelect(event: Event): void {
    this.mainImageSelected.emit(event);
  }

  /**
   * Handle additional image selection
   */
  onAdditionalImageSelect(event: Event, index: number): void {
    this.additionalImageSelected.emit({ event, index });
  }

  /**
   * Handle image removal (for newly selected images)
   */
  onImageRemove(type: 'main' | 'additional', index?: number): void {
    this.imageRemoved.emit({ type, index });
  }

  /**
   * Handle deletion of already uploaded images
   */
  onDeleteUploadedImage(imageIndex: number): void {
    const confirmMessage = this.translate.instant('productManagement.confirmDeleteImage');

    if (confirm(confirmMessage)) {
      this.uploadedImageDeleted.emit(imageIndex);
    }
  }

  /**
   * Submit form
   */
  onSubmit(): void {
    this.submitForm.emit();
  }

  /**
   * Cancel form
   */
  onCancel(): void {
    this.cancel.emit();
  }

  /**
   * Track by function for ngFor optimization
   */
  trackByIndex(index: number): number {
    return index;
  }

  trackById(index: number, item: any): string {
    return item._id;
  }
}