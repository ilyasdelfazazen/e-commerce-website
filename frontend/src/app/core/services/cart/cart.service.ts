import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface CartItem {
  product: any;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly CART_KEY = 'shopping_cart';
  private cartItemsSubject = new BehaviorSubject<CartItem[]>(this.getCartFromStorage());
  public cartItems$: Observable<CartItem[]> = this.cartItemsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.validateCart();
  }

  private validateCart(): void {
    const currentCart = this.getCartFromStorage();
    if (currentCart.length === 0) return;

    const productIds = currentCart.map(item => item.product._id);

    this.http.post<any[]>(`${environment.apiUrl}/product/validate-cart`, { productIds })
      .subscribe({
        next: (validProducts) => {
          // Filter cart to keep only valid products
          const validCart = currentCart.filter(item =>
            validProducts.some(p => p._id === item.product._id)
          );

          // Update product details for valid items (e.g. price changes)
          validCart.forEach(item => {
            const updatedProduct = validProducts.find(p => p._id === item.product._id);
            if (updatedProduct) {
              item.product = updatedProduct;
            }
          });

          // Save updated cart
          this.saveCartToStorage(validCart);
        },
        error: (err) => {
          console.error('Error validating cart:', err);
        }
      });
  }

  private getCartFromStorage(): CartItem[] {
    try {
      const cart = localStorage.getItem(this.CART_KEY);
      return cart ? JSON.parse(cart) : [];
    } catch (error) {
      console.error('Error reading cart from localStorage:', error);
      return [];
    }
  }

  private saveCartToStorage(cart: CartItem[]): void {
    try {
      localStorage.setItem(this.CART_KEY, JSON.stringify(cart));
      this.cartItemsSubject.next(cart);
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }

  addToCart(product: any): void {
    // Track in backend
    this.http.post(`${environment.apiUrl}/product/track/cart/${product._id}`, {})
      .subscribe();
    const currentCart = this.getCartFromStorage();
    const existingItemIndex = currentCart.findIndex(
      item => item.product._id === product._id
    );

    if (existingItemIndex > -1) {
      currentCart[existingItemIndex].quantity += 1;
    } else {
      currentCart.push({ product, quantity: 1 });
    }

    this.saveCartToStorage(currentCart);
  }

  removeFromCart(productId: string): void {
    const currentCart = this.getCartFromStorage();
    const updatedCart = currentCart.filter(
      item => item.product._id !== productId
    );
    this.saveCartToStorage(updatedCart);
  }

  updateQuantity(productId: string, quantity: number): void {
    const currentCart = this.getCartFromStorage();
    const itemIndex = currentCart.findIndex(
      item => item.product._id === productId
    );

    if (itemIndex > -1) {
      if (quantity <= 0) {
        this.removeFromCart(productId);
      } else {
        currentCart[itemIndex].quantity = quantity;
        this.saveCartToStorage(currentCart);
      }
    }
  }

  getCartItems(): CartItem[] {
    return this.getCartFromStorage();
  }

  getCartCount(): number {
    const cart = this.getCartFromStorage();
    return cart.reduce((total, item) => total + item.quantity, 0);
  }

  getCartTotal(): number {
    const cart = this.getCartFromStorage();
    return cart.reduce(
      (total, item) => total + (item.product.actualPrice * item.quantity),
      0
    );
  }

  clearCart(): void {
    this.saveCartToStorage([]);
  }
}