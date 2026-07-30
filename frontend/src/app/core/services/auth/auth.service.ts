import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Router } from '@angular/router';
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private http: HttpClient, private router: Router) {}
  private authApi = `${environment.apiUrl}/auth/`;
  login(admin: object) {
    return this.http.post(this.authApi + 'login', admin);
  }
  isLoggedIn() {
    if (sessionStorage.getItem('XML')) return true;
    else return false;
  }
  logOut() {
    sessionStorage.removeItem('XML');
    this.router.navigate(['/login']);
  }
}
