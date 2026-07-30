import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GeneralService {
  constructor(
    private http: HttpClient

  ) { }
  private generalApi = `${environment.apiUrl}/website/`;
  getGeneral(){
    return this.http.get(this.generalApi + 'all');
  }
  updateGeneral(data: FormData) {
    return this.http.put(this.generalApi +'update/', data);
  }
  getDefaults() {
    return this.http.get(this.generalApi + 'defaults');
  }
}
