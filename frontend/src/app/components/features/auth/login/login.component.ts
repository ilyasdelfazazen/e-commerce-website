import { Component } from '@angular/core';
import { AuthService } from '../../../../core/services/auth/auth.service';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  constructor(
    private _auth: AuthService,
    private router: Router,
    private translate: TranslateService
  ) { }
  
  token: any;
  admin = {
    username: '',
    password: '',
  }
  errorMessage: string = '';
  // Initialize as empty object
  errorParams: any = {};

  login() {
    this.errorMessage = ''; // Clear previous errors
    this.errorParams = {};  // Clear previous params
    
    this._auth.login(this.admin)
      .subscribe(
        res => {
          this.token = res;
          sessionStorage.setItem('XML', this.token.token);
          this.router.navigate(['/dashboard']);
        },
        (err: any) => {
          // console.log(err);
          
          if (err.status === 423) {
            this.errorMessage = 'code_214';
            // Safety check: ensure err.error exists and has minutes, otherwise default to 10 or 1
            const minutes = (err.error && err.error.minutes) ? err.error.minutes : 10;
            this.errorParams = { minutes: minutes };
            
          } else if (err.status === 401 || err.status === 400) {
            this.errorMessage = 'code_213';
            this.errorParams = {};
            
          } else {
            this.errorMessage = 'code_215';
            this.errorParams = {};
          }
        }
      )
  }
}