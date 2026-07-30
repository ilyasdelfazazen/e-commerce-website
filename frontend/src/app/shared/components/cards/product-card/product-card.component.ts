import { Component, Input } from '@angular/core';
import { CartService } from '../../../../core/services/cart/cart.service';
import { ProductService } from '../../../../core/services/product/product.service';
import { environment } from '../../../../../environments/environment';
import { MessageService } from 'primeng/api';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss'
})
export class ProductCardComponent {
  @Input() product: any;
  @Input() apiUpload: string = '';

  Math = Math;

  constructor(
    private _cart: CartService,
    private _product: ProductService,
    private _messageService: MessageService,
    private _translate: TranslateService
  ) { }

  onAddToCart() {
    this._cart.addToCart(this.product);
    this._product.trackAddToCart(this.product._id).subscribe();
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
