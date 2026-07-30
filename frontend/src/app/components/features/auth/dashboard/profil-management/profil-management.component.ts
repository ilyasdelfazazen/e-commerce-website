import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../../../core/services/auth/auth.service';
import { environment } from '../../../../../../environments/environment';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-profil-management',
  templateUrl: './profil-management.component.html',
  styleUrl: './profil-management.component.scss'
})
export class ProfilManagementComponent implements OnInit {
  admin: any = null;
  isLoading: boolean = true;
  isEditing: boolean = false;
  isChangingPassword: boolean = false;
  
  apiUrl = environment.apiUrl;
  adminApi = `${environment.apiUrl}/auth/`;

  // Edit form data
  editForm = {
    username: '',
    image: ''
  };

  // Password change form
  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  // Image upload
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;
  showPasswordCurrent: boolean = false;
  showPasswordNew: boolean = false;
  showPasswordConfirm: boolean = false;

  // Stats (mock data - you can connect to real analytics later)
  stats = {
    totalProducts: 0,
    totalCategories: 0,
    totalBrands: 0,
    totalSorts: 0,
    lastLogin: new Date()
  };

  constructor(
    private authService: AuthService,
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    this.loadAdminProfile();
    this.loadStats();
  }

  loadAdminProfile() {
    this.isLoading = true;
    const token = sessionStorage.getItem('XML');
    
    if (!token) {
      this.authService.logOut();
      return;
    }

    // Decode JWT to get admin ID
    const payload = JSON.parse(atob(token.split('.')[1]));
    const adminId = payload._id;

    this.http.get(`${this.adminApi}getbyid/${adminId}`).subscribe(
      (res: any) => {
        this.admin = res;
        this.editForm.username = res.username;
        this.editForm.image = res.image;
        this.isLoading = false;
      },
      (error: any) => {
        console.error('Error loading admin profile:', error);
        this.showError('Failed to load profile');
        this.isLoading = false;
      }
    );
  }

  loadStats() {
    // Load categories
    this.http.get(`${environment.apiUrl}/category/all`).subscribe(
      (res: any) => {
        this.stats.totalCategories = res.length;
      }
    );

    // Load brands
    this.http.get(`${environment.apiUrl}/brand/all`).subscribe(
      (res: any) => {
        this.stats.totalBrands = res.length;
      }
    );

    // Load sorts
    this.http.get(`${environment.apiUrl}/sort/all`).subscribe(
      (res: any) => {
        this.stats.totalSorts = res.length;
      }
    );

    // Load products
    this.http.get(`${environment.apiUrl}/product/all`).subscribe(
      (res: any) => {
        this.stats.totalProducts = res.length;
      }
    );
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      // Reset form
      this.editForm.username = this.admin.username;
      this.selectedImageFile = null;
      this.imagePreviewUrl = null;
    }
  }

  togglePasswordChange() {
    this.isChangingPassword = !this.isChangingPassword;
    if (!this.isChangingPassword) {
      // Reset password form
      this.passwordForm = {
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      };
      this.showPasswordCurrent = false;
      this.showPasswordNew = false;
      this.showPasswordConfirm = false;
    }
  }

  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        this.showError('Please select a valid image file (JPEG, PNG, WEBP)');
        event.target.value = '';
        return;
      }

      // Validate file size (2MB)
      if (file.size > 2 * 1024 * 1024) {
        this.showError('Image size should not exceed 2MB');
        event.target.value = '';
        return;
      }

      this.selectedImageFile = file;

      // Create preview
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreviewUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeSelectedImage() {
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
  }

  updateProfile() {
    if (!this.editForm.username) {
      this.showError('Username is required');
      return;
    }

    const formData = new FormData();
    formData.append('username', this.editForm.username);

    if (this.selectedImageFile) {
      formData.append('image', this.selectedImageFile);
    }

    this.http.put(`${this.adminApi}update/${this.admin._id}`, formData).subscribe(
      (res: any) => {
        this.admin = res;
        this.showSuccess('Profile updated successfully!');
        this.isEditing = false;
        this.selectedImageFile = null;
        this.imagePreviewUrl = null;
      },
      (error: any) => {
        console.error('Error updating profile:', error);
        this.showError('Failed to update profile');
      }
    );
  }

  changePassword() {
    // Validation
    if (!this.passwordForm.currentPassword || !this.passwordForm.newPassword || !this.passwordForm.confirmPassword) {
      this.showError('All password fields are required');
      return;
    }

    if (this.passwordForm.newPassword.length < 6) {
      this.showError('New password must be at least 6 characters');
      return;
    }

    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.showError('New passwords do not match');
      return;
    }

    // First verify current password by attempting login
    this.http.post(`${this.adminApi}login`, {
      username: this.admin.username,
      password: this.passwordForm.currentPassword
    }).subscribe(
      (loginRes: any) => {
        // Current password is correct, proceed with update
        const formData = new FormData();
        formData.append('username', this.admin.username);
        formData.append('password', this.passwordForm.newPassword);

        this.http.put(`${this.adminApi}update/${this.admin._id}`, formData).subscribe(
          (res: any) => {
            this.showSuccess('Password changed successfully!');
            this.togglePasswordChange();
          },
          (error: any) => {
            console.error('Error changing password:', error);
            this.showError('Failed to change password');
          }
        );
      },
      (error: any) => {
        this.showError('Current password is incorrect');
      }
    );
  }

  getAdminImageUrl(): string {
    if (this.admin?.image) {
      return `${this.apiUrl}/getimage/admin/images/${this.admin.image}`;
    }
    return 'assets/default-avatar.png'; // Fallback to default avatar
  }

  getInitials(): string {
    if (this.admin?.username) {
      return this.admin.username.substring(0, 2).toUpperCase();
    }
    return 'AD';
  }

  logout() {
    if (confirm('Are you sure you want to logout?')) {
      this.authService.logOut();
    }
  }

  private showSuccess(message: string) {
    alert(message);
  }

  private showError(message: string) {
    alert(message);
  }
}