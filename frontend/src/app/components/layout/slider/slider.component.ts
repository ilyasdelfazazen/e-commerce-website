import { Component, OnInit, OnDestroy } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { SliderService } from '../../../core/services/slider/slider.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-slider',
  templateUrl: './slider.component.html',
  styleUrl: './slider.component.scss'
})
export class SliderComponent implements OnInit, OnDestroy {
  public apiUpload = `${environment.uploadUrl}/slides/images/`;
  public isMobile = false;
  public currentIndex = 0;
  public imageLoaded = false;

  slides: any;
  filteredSlides: any[] = [];
  private autoSlideInterval: any;
  private readonly AUTO_SLIDE_DELAY = 10000; // 10 seconds

  constructor(
    public _slide: SliderService,
    private breakpointObserver: BreakpointObserver
  ) { }

  ngOnInit(): void {
    // Detect screen size
    this.breakpointObserver.observe([
      Breakpoints.Handset,
      Breakpoints.TabletPortrait
    ]).subscribe(result => {
      const wasMobile = this.isMobile;
      this.isMobile = result.matches;

      // Update filtered slides when device type changes
      this.updateFilteredSlides();

      // Reset index when device type changes
      if (wasMobile !== this.isMobile) {
        this.currentIndex = 0;
      }
    });

    // Load slides
    this._slide.getActivatedSlides().subscribe(res => {
      this.slides = res;
      this.updateFilteredSlides();
      this.imageLoaded = true;

      // Start auto-slide if there are multiple slides
      if (this.filteredSlides.length > 1) {
        this.startAutoSlide();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopAutoSlide();
  }

  // Filter slides based on device type and cache the result
  updateFilteredSlides() {
    if (!this.slides) {
      this.filteredSlides = [];
      return;
    }
    this.filteredSlides = this.slides.filter((slide: any) => slide.isMobile === this.isMobile);
  }

  // Navigation methods
  nextSlide(): void {
    if (this.filteredSlides.length > 0) {
      this.currentIndex = (this.currentIndex + 1) % this.filteredSlides.length;
      this.resetAutoSlide();
    }
  }

  prevSlide(): void {
    if (this.filteredSlides.length > 0) {
      this.currentIndex = this.currentIndex === 0
        ? this.filteredSlides.length - 1
        : this.currentIndex - 1;
      this.resetAutoSlide();
    }
  }

  goToSlide(index: number): void {
    this.currentIndex = index;
    this.resetAutoSlide();
  }

  // Auto-slide functionality
  private startAutoSlide(): void {
    // Clear any existing interval first
    this.stopAutoSlide();

    this.autoSlideInterval = setInterval(() => {
      this.nextSlide();
    }, this.AUTO_SLIDE_DELAY);
  }

  private stopAutoSlide(): void {
    if (this.autoSlideInterval) {
      clearInterval(this.autoSlideInterval);
      this.autoSlideInterval = null;
    }
  }

  private resetAutoSlide(): void {
    this.stopAutoSlide();
    this.startAutoSlide();
  }
}