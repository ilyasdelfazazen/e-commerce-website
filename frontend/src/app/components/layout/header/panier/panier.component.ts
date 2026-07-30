import { Component, OnInit } from '@angular/core';
import { CartService, CartItem } from '../../../../core/services/cart/cart.service';
import { environment } from '../../../../../environments/environment';
import { GeneralService } from '../../../../core/services/general/general.service';

@Component({
  selector: 'app-panier',
  templateUrl: './panier.component.html',
  styleUrl: './panier.component.scss'
})
export class PanierComponent implements OnInit {
  public apiUpload = `${environment.uploadUrl}/product/images/`;
  cartItems: CartItem[] = [];
  totalPrice = 0;
  website: any = {};

  constructor(
    private cartService: CartService,
    private generalService: GeneralService
  ) { }

  ngOnInit(): void {
    this.loadCart();
    this.getGeneralInfo();

    // Subscribe to cart changes
    this.cartService.cartItems$.subscribe(() => {
      this.loadCart();
    });
  }

  getGeneralInfo() {
    this.generalService.getGeneral().subscribe({
      next: (res: any) => {
        this.website = res;
      },
      error: (err) => console.error(err)
    });
  }

  loadCart(): void {
    this.cartItems = this.cartService.getCartItems();
    this.totalPrice = this.cartService.getCartTotal();
  }

  updateQuantity(productId: string, quantity: number): void {
    this.cartService.updateQuantity(productId, quantity);
  }

  removeItem(productId: string): void {
    // if (confirm('Êtes-vous sûr de vouloir supprimer cet article?')) {
    //   this.cartService.removeFromCart(productId);
    // }
    this.cartService.removeFromCart(productId);
  }

  clearCart(): void {
    // if (confirm('Êtes-vous sûr de vouloir vider le panier?')) {
    //   this.cartService.clearCart();
    // }
    this.cartService.clearCart();
  }

  increaseQuantity(productId: string, currentQuantity: number): void {
    this.updateQuantity(productId, currentQuantity + 1);
  }

  decreaseQuantity(productId: string, currentQuantity: number): void {
    if (currentQuantity > 1) {
      this.updateQuantity(productId, currentQuantity - 1);
    }
  }

  checkoutWhatsApp(): void {
    if (!this.website?.telephone_website) {
      alert('WhatsApp number not available');
      return;
    }

    let message = "Salut je veux acheter:\n";
    this.cartItems.forEach(item => {
      const price = item.product.actualPrice;
      message += `- ${item.product.name} (${price} DH) x ${item.quantity}\n`;
    });
    message += `\nTotal: ${this.totalPrice} DH`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${this.website.telephone_website}?text=${encodedMessage}`;
    window.open(url, '_blank');
  }
}