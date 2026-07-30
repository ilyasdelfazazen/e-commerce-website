import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SortService {

  constructor(
    private http: HttpClient
  ) { }
  
  private sortApi = `${environment.apiUrl}/sort/`;

  getSortsByCategoryName(categoryName: any) {
    return this.http.get(this.sortApi + 'active/all/' + categoryName);
  }

  getAllSorts() {
    return this.http.get(this.sortApi + 'all');
  }

  getActivatedSorts() {
    return this.http.get(this.sortApi + 'active/all');
  }

  createSort(data: any) {
    return this.http.post(this.sortApi + 'create', data);
  }

  updateSort(id: string, data: any) {
    return this.http.put(this.sortApi + 'update/' + id, data);
  }

  deleteSort(id: string) {
    return this.http.delete(this.sortApi + 'delete/' + id);
  }
}