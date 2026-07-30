import { Component, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { ProductService } from '../../../../core/services/product/product.service';
import { ActivatedRoute } from '@angular/router';
import { CartService } from '../../../../core/services/cart/cart.service';
import { environment } from '../../../../../environments/environment';
import { LanguageService } from '../../../../core/services/language/language.service';
import { GeneralService } from '../../../../core/services/general/general.service';
import { MessageService } from 'primeng/api';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements AfterViewInit, OnDestroy {
  @ViewChild('thumbnailList') thumbnailList!: ElementRef;

  public apiUpload = `${environment.uploadUrl}/product/images/`;
  product: any;
  product_id: any;
  productsByCategoryName: any;
  categoryName: any;
  isRTL: boolean = false;
  website: any = {};
  activeTab: string = 'specifications';

  // Thumbnail navigation properties
  canScrollPrev: boolean = false;
  canScrollNext: boolean = false;

  // Image zoom properties
  selectedImageIndex = 0;
  quantity = 1;
  Math = Math;
  isZoomed = false;
  isFullscreen = false;
  transformOrigin = 'center center';
  isMobile = false;

  carouselResponsiveOptions: any[] = [
    {
      breakpoint: '1400px',
      numVisible: 6,
      numScroll: 2
    },
    {
      breakpoint: '1200px',
      numVisible: 4,
      numScroll: 2
    },
    {
      breakpoint: '992px',
      numVisible: 3,
      numScroll: 1
    },
    {
      breakpoint: '768px',
      numVisible: 2,
      numScroll: 1
    },
    {
      breakpoint: '576px',
      numVisible: 2,
      numScroll: 1
    }
  ];

  constructor(
    private _product: ProductService,
    private _routeActivated: ActivatedRoute,
    private _cart: CartService,
    public _language: LanguageService,
    private generalService: GeneralService,
    private _messageService: MessageService,
    private _translate: TranslateService
  ) { }

  ngOnInit(): void {
    this._routeActivated.paramMap.subscribe(params => {
      this.product_id = params.get('productId');
      this._product.trackView(this.product_id).subscribe();
      this._product.getProductById(this.product_id)
        .subscribe(
          res => {
            this.product = res;
            if (this.product.specifications) {
              this.activeTab = 'specifications';
            } else if (this.product.description) {
              this.activeTab = 'description';
            }
            // Check scroll state after product loads
            setTimeout(() => this.checkScrollState(), 100);
          },
          err => {
            // console.log(err);
          }
        )
    })

    this._routeActivated.paramMap.subscribe(params => {
      this.categoryName = params.get('categoryName');
      this._product.getFullActivatedProductsByCategoryName(this.categoryName)
        .subscribe(
          res => {
            this.productsByCategoryName = res;
          },
          err => {
            // console.log(err);
          }
        )
    })

    this.isRTL = this._language.isRTL();
    this._language.currentLang$.subscribe(() => {
      this.isRTL = this._language.isRTL();
    });

    this.getGeneralInfo();
    
    // Detect if mobile
    this.checkIfMobile();
    window.addEventListener('resize', this.onResize);
  }

  ngAfterViewInit(): void {
    // Add scroll event listener to thumbnail list
    if (this.thumbnailList) {
      const element = this.thumbnailList.nativeElement;
      element.addEventListener('scroll', () => this.checkScrollState());

      // Initial check
      setTimeout(() => this.checkScrollState(), 100);
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResize);
  }

  private onResize = () => {
    this.checkIfMobile();
  }

  checkIfMobile() {
    this.isMobile = window.innerWidth <= 992;
  }

  getGeneralInfo() {
    this.generalService.getGeneral().subscribe({
      next: (res: any) => {
        this.website = res;
      },
      error: (err) => console.error(err)
    });
  }

  // Select image and scroll it into view
  selectImage(index: number) {
    this.selectedImageIndex = index;

    if (this.thumbnailList) {
      const element = this.thumbnailList.nativeElement;
      const items = element.querySelectorAll('.thumbnail-item');

      if (items[index]) {
        items[index].scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'nearest'
        });
      }
    }
  }

  // Scroll thumbnails
  scrollThumbnails(direction: 'prev' | 'next') {
    if (!this.thumbnailList) return;

    const element = this.thumbnailList.nativeElement;
    const isDesktop = window.innerWidth > 992;
    const scrollAmount = isDesktop ? 120 : 100; // Thumbnail height/width + gap

    if (isDesktop) {
      // Vertical scroll for desktop
      element.scrollBy({
        top: direction === 'next' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
    } else {
      // Horizontal scroll for mobile
      element.scrollBy({
        left: direction === 'next' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
    }

    // Check scroll state after animation
    setTimeout(() => this.checkScrollState(), 300);
  }

  // Check if can scroll in either direction
  checkScrollState() {
    if (!this.thumbnailList) return;

    const element = this.thumbnailList.nativeElement;
    const isDesktop = window.innerWidth > 992;

    if (isDesktop) {
      // Vertical scroll check
      this.canScrollPrev = element.scrollTop > 0;
      this.canScrollNext = element.scrollTop < (element.scrollHeight - element.clientHeight - 1);
    } else {
      // Horizontal scroll check
      this.canScrollPrev = element.scrollLeft > 0;
      this.canScrollNext = element.scrollLeft < (element.scrollWidth - element.clientWidth - 1);
    }
  }

  increaseQuantity() {
    if (this.quantity < this.product.stock) {
      this.quantity++;
    }
  }

  decreaseQuantity() {
    if (this.quantity > 1) {
      this.quantity--;
    }
  }

  // Desktop: Hover to zoom
  onMouseMove(event: MouseEvent) {
    if (this.isFullscreen || this.isMobile) return;

    const container = event.currentTarget as HTMLElement;
    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    this.transformOrigin = `${x}% ${y}%`;
    this.isZoomed = true;
  }

  onMouseLeave() {
    if (this.isMobile) return;
    this.isZoomed = false;
    this.transformOrigin = 'center center';
  }

  // Mobile: Tap to toggle zoom
  onImageClick(event: MouseEvent | TouchEvent) {
    if (!this.isMobile || this.isFullscreen) return;

    const container = event.currentTarget as HTMLElement;
    const rect = container.getBoundingClientRect();
    
    let clientX: number, clientY: number;
    
    if (event instanceof MouseEvent) {
      clientX = event.clientX;
      clientY = event.clientY;
    } else if (event instanceof TouchEvent) {
      const touch = event.touches[0] || event.changedTouches[0];
      clientX = touch.clientX;
      clientY = touch.clientY;
    } else {
      return;
    }

    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    if (!this.isZoomed) {
      this.transformOrigin = `${x}% ${y}%`;
      this.isZoomed = true;
    } else {
      this.isZoomed = false;
      this.transformOrigin = 'center center';
    }
  }

  toggleFullscreen() {
    this.isFullscreen = !this.isFullscreen;
    const imageContainer = document.querySelector('.product-main-image .image-container');

    if (this.isFullscreen) {
      imageContainer?.classList.add('fullscreen');
      document.body.style.overflow = 'hidden';
    } else {
      imageContainer?.classList.remove('fullscreen');
      document.body.style.overflow = '';
      this.isZoomed = false;
    }
  }

  buyNow() {
    this._product.trackBuyClick(this.product_id).subscribe();

    if (!this.website?.telephone_website) {
      alert('WhatsApp number not available');
      return;
    }

    const price = this.product.actualPrice || this.product.originalPrice;
    const total = price * this.quantity;

    let message = "Salut je veux acheter:\n";
    message += `- ${this.product.name} (${price} DH) x ${this.quantity}\n`;
    message += `\nTotal: ${total} DH`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${this.website.telephone_website}?text=${encodedMessage}`;
    window.open(url, '_blank');
  }

  addToCart(product: any) {
    this._product.trackAddToCart(product._id).subscribe();

    for (let i = 0; i < this.quantity; i++) {
      this._cart.addToCart(product);
    }

    this._messageService.add({ severity: 'success', summary: 'Success', detail: this._translate.instant('code_76') });
  }

  get discountPercentage(): number {
    if (this.product?.actualPrice && this.product?.originalPrice &&
      this.product.actualPrice < this.product.originalPrice) {
      return Math.floor((1 - this.product.actualPrice / this.product.originalPrice) * 100);
    }
    return 0;
  }

  get hasDiscount(): boolean {
    return this.discountPercentage > 0;
  }
}