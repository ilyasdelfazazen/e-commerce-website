import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  constructor(private http: HttpClient) { }
  private productApi = `${environment.apiUrl}/product/`;

  updateProduct(id: any, data: any) {
    return this.http.put(this.productApi + 'update/' + id, data);
  }

  createProduct(data: any) {
    return this.http.post(this.productApi + 'create/', data);
  }

  deleteProduct(id: any) {
    return this.http.delete(this.productApi + 'delete/' + id);
  }

  getProductById(productId: any) {
    return this.http.get(this.productApi + 'getbyid/' + productId);
  }

  getAllProductsByCategoryName(categoryName: any) {
    return this.http.get(this.productApi + 'all/' + categoryName);
  }

  getFullActivatedProductsByCategoryName(categoryName: any) {
    return this.http.get(this.productApi + 'active/full/all/' + categoryName);
  }

  getActivatedProductsByCategoryName(categoryName: any) {
    return this.http.get(this.productApi + 'active/all/' + categoryName);
  }

  getDeactivatedProductsByCategoryName(categoryName: any) {
    return this.http.get(this.productApi + 'inactive/all/' + categoryName);
  }

  getProductsBySortName(categoryName: any, sortName: any) {
    return this.http.get(
      this.productApi + 'active/all/' + categoryName + '/' + sortName
    );
  }

  // Paginated endpoints - extract products array from response
  getFullyActivatedProducts(page: number = 1, limit: number = 1000) {
    return this.http.get(`${this.productApi}active/full/all?page=${page}&limit=${limit}`)
      .pipe(
        map((response: any) => response.products || response)
      );
  }

  getAllActivatedProducts(page: number = 1, limit: number = 1000) {
    return this.http.get(`${this.productApi}active/all?page=${page}&limit=${limit}`)
      .pipe(
        map((response: any) => response.products || response)
      );
  }

  getDactivatedProducts(page: number = 1, limit: number = 1000) {
    return this.http.get(`${this.productApi}inactive/all?page=${page}&limit=${limit}`)
      .pipe(
        map((response: any) => response.products || response)
      );
  }

  getAllProducts(page: number = 1, limit: number = 1000) {
    return this.http.get(`${this.productApi}all?page=${page}&limit=${limit}`)
      .pipe(
        map((response: any) => response.products || response)
      );
  }

  getDiscountedProducts(page: number = 1, limit: number = 1000) {
    return this.http.get(`${this.productApi}active/full/discounted?page=${page}&limit=${limit}`)
      .pipe(
        map((response: any) => response.products || response)
      );
  }

  getFilteredProducts(
    categoryName: any,
    brandId?: string,
    minPrice?: number,
    maxPrice?: number
  ) {
    let url = this.productApi + 'active/filter/' + categoryName;
    let params: string[] = [];

    if (brandId) {
      params.push(`brandId=${brandId}`);
    }
    if (minPrice !== undefined && minPrice !== null) {
      params.push(`minPrice=${minPrice}`);
    }
    if (maxPrice !== undefined && maxPrice !== null) {
      params.push(`maxPrice=${maxPrice}`);
    }

    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    return this.http.get(url);
  }

  // Search all products
  searchProducts(searchTerm: string) {
    return this.http.get(this.productApi + 'active/search?q=' + searchTerm);
  }

  // Search products by category
  searchProductsByCategory(categoryName: string, searchTerm: string) {
    return this.http.get(
      this.productApi + 'active/search/' + categoryName + '?q=' + searchTerm
    );
  }

  //get recent product
  getRecentProducts() {
    return this.http.get(this.productApi + 'active/recent');
  }

  trackView(productId: string) {
    return this.http.post(this.productApi + 'track/view/' + productId, {});
  }

  trackBuyClick(productId: string) {
    return this.http.post(this.productApi + 'track/buy/' + productId, {});
  }

  trackAddToCart(productId: string) {
    return this.http.post(this.productApi + 'track/cart/' + productId, {});
  }

  //////
  getProductStatistics(productId: string) {
    return this.http.get(this.productApi + 'statistics/' + productId);
  }

  // Get total store statistics
  getTotalStatistics() {
    return this.http.get(this.productApi + 'statistics/total/all');
  }

  // Get top 5 products
  getTopViewedProducts() {
    return this.http.get(this.productApi + 'statistics/top/view/products');
  }

  getTopBuyClickedProducts() {
    return this.http.get(
      this.productApi + 'statistics/top/buy_clicks/products'
    );
  }

  getTopCartAddedProducts() {
    return this.http.get(
      this.productApi + 'statistics/top/cart_additions/products'
    );
  }

  // Add these methods
  getViewsOverTime(days: number = 30) {
    return this.http.get(
      this.productApi + 'statistics/history/views-over-time?days=' + days
    );
  }

  getBuyClicksOverTime(days: number = 30) {
    return this.http.get(
      this.productApi + 'statistics/history/buy-clicks-over-time?days=' + days
    );
  }

  getCartAdditionsOverTime(days: number = 30) {
    return this.http.get(
      this.productApi +
      'statistics/history/cart-additions-over-time?days=' +
      days
    );
  }

  getConversionOverTime(days: number = 30) {
    return this.http.get(
      this.productApi + 'statistics/history/conversion-over-time?days=' + days
    );
  }

  getMonthlyPerformance(months: number = 6) {
    return this.http.get(
      this.productApi +
      'statistics/history/monthly-performance?months=' +
      months
    );
  }

  getViewsByCountry() {
    return this.http.get(
      this.productApi + 'statistics/location/views-by-country'
    );
  }

  getViewsByCity() {
    return this.http.get(this.productApi + 'statistics/location/views-by-city');
  }

  getViewsMapData() {
    return this.http.get(
      this.productApi + 'statistics/location/views-map-data'
    );
  }

  getMoroccoDetails() {
    return this.http.get(
      this.productApi + 'statistics/location/morocco-details'
    );
  }
}
