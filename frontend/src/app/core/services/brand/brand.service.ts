import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BrandService {

  constructor(
    private http: HttpClient
  ) { }
  
  private brandApi = `${environment.apiUrl}/brand/`;

  getBrandsByCategoryName(categoryName: any) {
    return this.http.get(this.brandApi + 'active/all/' + categoryName);
  }

  getAllBrands() {
    return this.http.get(this.brandApi + 'all');
  }

  getActivatedBrands() {
    return this.http.get(this.brandApi + 'active/all');
  }

  createBrand(formData: FormData) {
    return this.http.post(this.brandApi + 'create', formData);
  }

  updateBrand(id: string, formData: FormData) {
    return this.http.put(this.brandApi + 'update/' + id, formData);
  }

  deleteBrand(id: string) {
    return this.http.delete(this.brandApi + 'delete/' + id);
  }
}