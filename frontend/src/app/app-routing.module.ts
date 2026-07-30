import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './components/features/home/home.component';
import { ProductListComponent } from './components/features/products/product-list/product-list.component';
import { PanierComponent } from './components/layout/header/panier/panier.component';
import { ProductDetailComponent } from './components/features/products/product-detail/product-detail.component';
import { LoginComponent } from './components/features/auth/login/login.component';
import { DashboardComponent } from './components/features/auth/dashboard/dashboard.component'
import { ProductManagementComponent } from './components/features/auth/dashboard/product-management/product-management.component';
import { CategoryManagementComponent } from './components/features/auth/dashboard/category-management/category-management.component';
import { BrandManagementComponent } from './components/features/auth/dashboard/brand-management/brand-management.component';
import { SortManagementComponent } from './components/features/auth/dashboard/sort-management/sort-management.component';
import { OfferManagementComponent } from './components/features/auth/dashboard/offer-management/offer-management.component';
import { ProfilManagementComponent } from './components/features/auth/dashboard/profil-management/profil-management.component';
import { HomeDashboardComponent } from './components/features/auth/dashboard/home-dashboard/home-dashboard.component';
import { GeneralManagementComponent } from './components/features/auth/dashboard/general-management/general-management.component';
import { MemberManagementComponent } from './components/features/auth/dashboard/member-management/member-management.component';
import { authGuard } from './core/guards/auth/auth.guard';

const routes: Routes = [
  { path: '', redirectTo: '/acceuil', pathMatch: 'full' },
  { path: 'acceuil', component: HomeComponent, data: { breadcrumb: 'Accueil' } },
  { path: 'produits/:categoryName', component: ProductListComponent, data: { breadcrumb: ':categoryName' } },
  { path: 'produits/:categoryName/:sortId', component: ProductListComponent, data: { breadcrumb: ':categoryName' } },
  { path: 'produit/:categoryName/:productId', component: ProductDetailComponent, data: { breadcrumb: 'Details-du-produit' } },
  { path: 'panier', component: PanierComponent, data: { breadcrumb: 'Panier' } },
  { path: 'login', component: LoginComponent, data: { breadcrumb: 'Connexion' } },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    component: DashboardComponent,
    data: { breadcrumb: 'Tableau de bord' },
    children: [
      {
        path: '',
        redirectTo: 'acceuil',
        pathMatch: 'full'
      },
      {
        path: 'general',
        component: GeneralManagementComponent,
        data: { breadcrumb: 'General' }
      },
      {
        path: 'acceuil',
        component: HomeDashboardComponent,
        data: { breadcrumb: 'Accueil' }
      },
      {
        path: 'product-management',
        component: ProductManagementComponent,
        data: { breadcrumb: 'Gestion-des-produits' }
      },
      {
        path: 'category-management',
        component: CategoryManagementComponent,
        data: { breadcrumb: 'Gestion-des-categories' }
      },
      {
        path: 'offer-management',
        component: OfferManagementComponent,
        data: { breadcrumb: 'Gestion-des-offres' }
      },
      {
        path: 'brand-management',
        component: BrandManagementComponent,
        data: { breadcrumb: 'Gestion-des-marques' }
      },
      {
        path: 'sort-management',
        component: SortManagementComponent,
        data: { breadcrumb: 'Gestion-des-types' }
      },
      {
        path: 'profil-management',
        component: ProfilManagementComponent,
        data: { breadcrumb: 'Gestion-du-profil' }
      },
      {
        path: 'member-management',
        component: MemberManagementComponent,
        data: { breadcrumb: 'Gestion-du-membres' }
      }

    ]
  }
];


@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }