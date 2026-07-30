import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class SliderService {

  constructor(
    private http: HttpClient

  ) { }
  public sliderApi = `${environment.apiUrl}/slide/`;

  getAllSlides() {
    return this.http.get(this.sliderApi + 'all');
  }
  getDesktopSlides(){
    return this.http.get(this.sliderApi+ 'all/desktop')
  }
  getMobileSlides(){
    return this.http.get(this.sliderApi+ 'all/mobile')
  }
  getActivatedSlides() {
    return this.http.get(this.sliderApi + 'activatedSlides');
  }
  createOneSlide(data:any){
    return this.http.post(this.sliderApi + 'create', data);
  }
  updateOneSlide(id:string, data : any){
    return this.http.put(this.sliderApi + 'update/' + id, data);
  }
  deleteOneSlide(id:string){
    return this.http.delete(this.sliderApi + 'delete/'+ id);
  }
}
