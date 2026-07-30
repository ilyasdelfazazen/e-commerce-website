import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OffreService {

  constructor(
    private http: HttpClient
  ) { }
  private offreApi = `${environment.apiUrl}/offre/`;

  getsoffresbyTagName(tagName: any) {
    return this.http.get(this.offreApi + tagName);
  }
  getBundleOffers_products() {
    return this.http.get(this.offreApi + 'Bundle_Offers');
  }
  getDayDeal_products() {
    return this.http.get(this.offreApi + 'Day_Deal');
  }
  getBigSave_products() {
    return this.http.get(this.offreApi + 'Big_Save');
  }
}
