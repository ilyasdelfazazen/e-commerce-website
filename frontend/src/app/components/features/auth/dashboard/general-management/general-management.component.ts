import { Component, OnDestroy, ViewChild } from '@angular/core';
import { GeneralService } from '../../../../../core/services/general/general.service';
import { Router } from '@angular/router';
import { environment } from '../../../../../../environments/environment';
import { SliderService } from '../../../../../core/services/slider/slider.service';
import { Subject, takeUntil, finalize } from 'rxjs';
import { NgForm } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';

interface Slide {
  _id: string;
  isActive: boolean;
  isMobile: boolean;
  image?: string;
  createdAt?: string;
}

interface Website {
  name_website: string;
  logo_website: string;
  email_website: string;
  telephone_website: string;
  store_address: string;
  store_googleMapLink: string;
  store_latitude: number;
  store_longitude: number;
  facebook_link?: string;
  instagram_link?: string;
}

@Component({
  selector: 'app-general-management',
  templateUrl: './general-management.component.html',
  styleUrl: './general-management.component.scss',
})
export class GeneralManagementComponent implements OnDestroy {
  @ViewChild('slideForm') slideForm?: NgForm;
  @ViewChild('websiteForm') websiteForm?: NgForm;

  public readonly apiUploadLogo = `${environment.uploadUrl}/general/website-logo/`;
  public readonly apiUploadSlider = `${environment.uploadUrl}/slides/images/`;

  public readonly apiUploadIcon = `${environment.uploadUrl}/general/website-icon/`;
  selectedIcon: File | null = null;

  private destroy$ = new Subject<void>();

  // Loading states
  isLoadingWebsite = false;
  isLoadingSlides = false;
  isSubmittingWebsite = false;
  isSubmittingSlide = false;

  // Data
  defaultWebsite: Website | null = null;
  website: any = {};
  selectedLogo: File | null = null;
  selectedSlide: File | null = null;

  slide: any = {
    isMobile: false,
    isActive: true,
  };

  desktopSlides: Slide[] = [];
  mobileSlides: Slide[] = [];

  // Error handling
  errorMessage: string | null = null;
  successMessage: string | null = null;

  constructor(
    private generalService: GeneralService,
    private slideService: SliderService,
    private router: Router,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.loadWebsiteData();
    this.loadSlides();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadWebsiteData(): void {
    this.isLoadingWebsite = true;
    this.errorMessage = null;

    // Load current website data
    this.generalService
      .getGeneral()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isLoadingWebsite = false))
      )
      .subscribe({
        next: (res) => {
          this.website = res;
        },
        error: (err) => {
          console.error('Error loading website data:', err);
          this.showError(this.translate.instant('code_565'));
        },
      });

    // Load default values
    this.generalService
      .getDefaults()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.defaultWebsite = res as Website;
        },
        error: (err) => {
          console.error('Error loading defaults:', err);
        },
      });
  }

  private loadSlides(): void {
    this.isLoadingSlides = true;

    // Load desktop slides
    this.slideService
      .getDesktopSlides()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.desktopSlides = res as Slide[];
        },
        error: (err) => {
          console.error('Error loading desktop slides:', err);
          this.showError(this.translate.instant('code_566'));
        },
      });

    // Load mobile slides
    this.slideService
      .getMobileSlides()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isLoadingSlides = false))
      )
      .subscribe({
        next: (res: any) => {
          this.mobileSlides = res as Slide[];
        },
        error: (err) => {
          console.error('Error loading mobile slides:', err);
          this.showError(this.translate.instant('code_567'));
        },
      });
  }

  selectLogoImg(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.showError(this.translate.instant('code_545'));
        input.value = '';
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.showError(this.translate.instant('code_546'));
        input.value = '';
        return;
      }

      this.selectedLogo = file;
    }
  }
  selectIconImg(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      // Validate file type
      const validTypes = ['image/x-icon', 'image/png', 'image/svg+xml'];
      if (!validTypes.includes(file.type)) {
        this.showError(this.translate.instant('code_545'));
        input.value = '';
        return;
      }

      // Validate file size (max 1MB for icons)
      if (file.size > 1 * 1024 * 1024) {
        this.showError(this.translate.instant('code_5461')); // Using existing 2MB error code
        input.value = '';
        return;
      }

      this.selectedIcon = file;
    }
  }

  selectSlideImg(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.showError(this.translate.instant('code_545'));
        input.value = '';
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        this.showError(this.translate.instant('code_564'));
        input.value = '';
        return;
      }

      this.selectedSlide = file;
    }
  }

  createSlide(): void {
    // Validation
    if (!this.selectedSlide) {
      this.showError(this.translate.instant('code_547'));
      return;
    }

    if (
      this.slide.isMobile === undefined ||
      this.slide.isActive === undefined
    ) {
      this.showError(this.translate.instant('code_548'));
      return;
    }

    this.isSubmittingSlide = true;
    this.errorMessage = null;

    const formDataSlide = new FormData();
    formDataSlide.append('isMobile', String(this.slide.isMobile));
    formDataSlide.append('isActive', String(this.slide.isActive));
    formDataSlide.append('image', this.selectedSlide);

    this.slideService
      .createOneSlide(formDataSlide)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isSubmittingSlide = false))
      )
      .subscribe({
        next: (res: any) => {
          // console.log('Slide created:', res);
          this.showSuccess(this.translate.instant('code_549'));

          const newSlide = res as Slide;

          // Add to appropriate array
          if (newSlide.isMobile) {
            this.mobileSlides.push(newSlide);
          } else {
            this.desktopSlides.push(newSlide);
          }

          // Reset form
          this.resetSlideForm();
        },
        error: (err) => {
          console.error('Error creating slide:', err);
          this.showError(this.translate.instant('code_550'));
        },
      });
  }

  updateWebsite(): void {
    if (!this.websiteForm?.valid) {
      this.showError(this.translate.instant('code_551'));
      return;
    }

    this.isSubmittingWebsite = true;
    this.errorMessage = null;

    const formData = new FormData();

    // Append text fields
    formData.append('name_website', this.website.name_website);
    formData.append('email_website', this.website.email_website);
    formData.append('telephone_website', this.website.telephone_website);
    formData.append('store_address', this.website.store_address);
    formData.append('store_googleMapLink', this.website.store_googleMapLink);
    formData.append('store_latitude', this.website.store_latitude);
    formData.append('store_longitude', this.website.store_longitude);
    formData.append('facebook_link', this.website.facebook_link || '');
    formData.append('instagram_link', this.website.instagram_link || '');

    // Append logo file only if selected
    if (this.selectedLogo) {
      formData.append('logo_website', this.selectedLogo);
    }

    // ADD THIS: Append icon file only if selected
    if (this.selectedIcon) {
      formData.append('icon_website', this.selectedIcon);
    }

    this.generalService.updateGeneral(formData)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isSubmittingWebsite = false)
      )
      .subscribe({
        next: (res) => {
          // console.log('Website updated:', res);
          this.website = res;
          this.selectedLogo = null;
          this.selectedIcon = null; // ADD THIS: Clear selected icon
          this.showSuccess(this.translate.instant('code_552'));
        },
        error: (err) => {
          console.error('Error updating website:', err);
          this.showError(this.translate.instant('code_553'));
        }
      });
  }

  resetToDefault(): void {
    if (!this.defaultWebsite) {
      this.showError(this.translate.instant('code_554'));
      return;
    }

    if (!confirm(this.translate.instant('code_555'))) {
      return;
    }

    // Reset to default values but keep current logo
    this.website = {
      ...this.defaultWebsite,
      logo_website: this.website.logo_website,
    };

    this.selectedLogo = null;

    // Clear file input
    const fileInput = document.querySelector(
      'input[name="logo_website"]'
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }

    this.isSubmittingWebsite = true;

    const formData = new FormData();
    formData.append('name_website', this.website.name_website);
    formData.append('email_website', this.website.email_website);
    formData.append('telephone_website', this.website.telephone_website);
    formData.append('store_address', this.website.store_address);
    formData.append('store_googleMapLink', this.website.store_googleMapLink);
    formData.append('store_latitude', this.website.store_latitude);
    formData.append('store_longitude', this.website.store_longitude);
    formData.append('facebook_link', this.website.facebook_link || '');
    formData.append('instagram_link', this.website.instagram_link || '');

    this.generalService
      .updateGeneral(formData)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isSubmittingWebsite = false))
      )
      .subscribe({
        next: (res) => {
          // console.log('Reset to defaults successfully:', res);
          this.website = res;
          this.showSuccess(this.translate.instant('code_556'));
        },
        error: (err) => {
          console.error('Error resetting to defaults:', err);
          this.showError(this.translate.instant('code_557'));
        },
      });
  }

  updateSlide(slide: Slide): void {
    this.slideService
      .updateOneSlide(slide._id, {
        isActive: slide.isActive,
        isMobile: slide.isMobile,
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedSlide) => {
          Object.assign(slide, updatedSlide);
          this.showSuccess(this.translate.instant('code_558'));

          // Update arrays if isMobile changed
          this.reorganizeSlides();
        },
        error: (err) => {
          console.error('Error updating slide:', err);
          this.showError(this.translate.instant('code_559'));
        },
      });
  }

  confirmDeleteSlide(slide: Slide): void {
    const deviceType = slide.isMobile
      ? this.translate.instant('code_530')
      : this.translate.instant('code_529');
    const confirmMessage = `${this.translate.instant(
      'code_560'
    )} ${deviceType.toLowerCase()} ${this.translate.instant('code_561')}`;

    if (!confirm(confirmMessage)) {
      return;
    }

    this.deleteSlide(slide);
  }

  deleteSlide(slide: Slide): void {
    this.slideService
      .deleteOneSlide(slide._id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          // Remove from arrays
          this.desktopSlides = this.desktopSlides.filter(
            (s) => s._id !== slide._id
          );
          this.mobileSlides = this.mobileSlides.filter(
            (s) => s._id !== slide._id
          );
          this.showSuccess(this.translate.instant('code_562'));
        },
        error: (err) => {
          console.error('Error deleting slide:', err);
          this.showError(this.translate.instant('code_563'));
        },
      });
  }

  private resetSlideForm(): void {
    this.slide = {
      isMobile: false,
      isActive: true,
    };
    this.selectedSlide = null;

    const fileInput = document.querySelector(
      'input[name="slideImage"]'
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }

    if (this.slideForm) {
      this.slideForm.resetForm({
        isMobile: false,
        isActive: true,
      });
    }
  }

  public resetSlideFormPublic(): void {
    this.resetSlideForm();
  }

  private reorganizeSlides(): void {
    const allSlides = [...this.desktopSlides, ...this.mobileSlides];
    this.desktopSlides = allSlides.filter((s) => !s.isMobile);
    this.mobileSlides = allSlides.filter((s) => s.isMobile);
  }

  private showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = null;
    setTimeout(() => {
      this.successMessage = null;
    }, 5000);
  }

  private showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = null;
    setTimeout(() => {
      this.errorMessage = null;
    }, 5000);
  }

  // Helper method to track slides by id for better performance
  trackBySlideId(index: number, slide: Slide): string {
    return slide._id;
  }
}
