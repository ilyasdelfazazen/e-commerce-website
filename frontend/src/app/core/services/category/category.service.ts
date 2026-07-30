import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  constructor(
    private http: HttpClient
  ) { }
  private categoryApi = `${environment.apiUrl}/category/`;

  getAllCategories() {
    return this.http.get(this.categoryApi + 'all');
  }

  getActivatedCategories() {
    return this.http.get(this.categoryApi + 'active/all');
  }

  createCategory(data: any) {
    return this.http.post(this.categoryApi + 'create', data);
  }

  updateCategory(id: string, data: any) {
    return this.http.put(this.categoryApi + 'update/' + id, data);
  }

  deleteCategory(id: string) {
    return this.http.delete(this.categoryApi + 'delete/' + id);
  }
}
