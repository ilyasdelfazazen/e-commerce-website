import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../../environments/environment';

@Component({
  selector: 'app-member-management',
  templateUrl: './member-management.component.html',
  styleUrl: './member-management.component.scss'
})
export class MemberManagementComponent implements OnInit {
  admins: any[] = [];
  displayDialog: boolean = false;
  selectedAdmin: any = null;
  isEditMode: boolean = false;
  isLoading: boolean = true;
  
  apiUrl = environment.apiUrl;
  adminApi = `${environment.apiUrl}/auth/`;

  // Form data
  adminForm = {
    username: '',
    password: '',
    confirmPassword: '',
    image: ''
  };

  // Image upload
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;
  
  // Password visibility
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;

  // Current logged-in admin
  currentAdminId: string = '';

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.getCurrentAdminId();
    this.loadAdmins();
  }

  getCurrentAdminId() {
    const token = sessionStorage.getItem('XML');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      this.currentAdminId = payload._id;
    }
  }

  loadAdmins() {
    this.isLoading = true;
    this.http.get(`${this.adminApi}all`).subscribe(
      (res: any) => {
        this.admins = res;
        this.isLoading = false;
      },
      (error: any) => {
        console.error('Error loading admins:', error);
        this.showError('Failed to load admins');
        this.isLoading = false;
      }
    );
  }

  openCreateDialog() {
    this.isEditMode = false;
    this.adminForm = {
      username: '',
      password: '',
      confirmPassword: '',
      image: ''
    };
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
    this.showPassword = false;
    this.showConfirmPassword = false;
    this.displayDialog = true;
  }

  openEditDialog(admin: any) {
    this.isEditMode = true;
    this.selectedAdmin = admin;
    this.adminForm = {
      username: admin.username,
      password: '',
      confirmPassword: '',
      image: admin.image || ''
    };
    this.selectedImageFile = null;
    this.imagePreviewUrl = admin.image ? `${this.apiUrl}/getimage/admin/images/${admin.image}` : null;
    this.showPassword = false;
    this.showConfirmPassword = false;
    this.displayDialog = true;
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
    this.adminForm.image = '';
  }

  saveAdmin() {
    // Validation
    if (!this.adminForm.username) {
      this.showError('Username is required');
      return;
    }

    if (!this.isEditMode) {
      // Create mode validations
      if (!this.adminForm.password) {
        this.showError('Password is required');
        return;
      }

      if (this.adminForm.password.length < 6) {
        this.showError('Password must be at least 6 characters');
        return;
      }

      if (this.adminForm.password !== this.adminForm.confirmPassword) {
        this.showError('Passwords do not match');
        return;
      }

      if (!this.selectedImageFile) {
        this.showError('Profile image is required');
        return;
      }
    } else {
      // Edit mode password validation
      if (this.adminForm.password || this.adminForm.confirmPassword) {
        if (this.adminForm.password.length < 6) {
          this.showError('Password must be at least 6 characters');
          return;
        }

        if (this.adminForm.password !== this.adminForm.confirmPassword) {
          this.showError('Passwords do not match');
          return;
        }
      }
    }

    const formData = new FormData();
    formData.append('username', this.adminForm.username);

    // Only add password if provided
    if (this.adminForm.password) {
      formData.append('password', this.adminForm.password);
    }

    // Add image if selected
    if (this.selectedImageFile) {
      formData.append('image', this.selectedImageFile);
    }

    if (this.isEditMode && this.selectedAdmin) {
      // Update admin
      this.http.put(`${this.adminApi}update/${this.selectedAdmin._id}`, formData).subscribe(
        (res: any) => {
          this.loadAdmins();
          this.displayDialog = false;
          this.showSuccess('Admin updated successfully!');
        },
        (error: any) => {
          console.error('Error updating admin:', error);
          this.showError('Error updating admin: ' + (error.error?.message || error.message));
        }
      );
    } else {
      // Create new admin
      this.http.post(`${this.adminApi}register`, formData).subscribe(
        (res: any) => {
          this.loadAdmins();
          this.displayDialog = false;
          this.showSuccess('Admin created successfully!');
        },
        (error: any) => {
          console.error('Error creating admin:', error);
          this.showError('Error creating admin: ' + (error.error?.message || error.message));
        }
      );
    }
  }

  deleteAdmin(id: string) {
    if (id === this.currentAdminId) {
      this.showError('You cannot delete your own account!');
      return;
    }

    if (!confirm('Are you sure you want to delete this admin? This action cannot be undone.')) {
      return;
    }

    this.http.delete(`${this.adminApi}delete/${id}`).subscribe(
      (res: any) => {
        this.loadAdmins();
        this.showSuccess('Admin deleted successfully!');
      },
      (error: any) => {
        console.error('Error deleting admin:', error);
        this.showError('Error deleting admin: ' + (error.error?.message || error.message));
      }
    );
  }

  getAdminImageUrl(image: string): string {
    return `${this.apiUrl}/getimage/admin/images/${image}`;
  }

  getInitials(username: string): string {
    return username.substring(0, 2).toUpperCase();
  }

  isCurrentAdmin(adminId: string): boolean {
    return adminId === this.currentAdminId;
  }

  getAdminBadge(adminId: string): string {
    return this.isCurrentAdmin(adminId) ? 'You' : 'Admin';
  }

  getJoinedDuration(createdAt: string): string {
    const created = new Date(createdAt);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - created.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months !== 1 ? 's' : ''} ago`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `${years} year${years !== 1 ? 's' : ''} ago`;
    }
  }

  private showSuccess(message: string) {
    alert(message);
  }

  private showError(message: string) {
    alert(message);
  }
}