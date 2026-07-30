import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';


import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { HeaderComponent } from './components/layout/header/header.component';
import { SearchComponent } from './components/layout/header/search/search.component';
import { NavBarComponent } from './components/layout/header/nav-bar/nav-bar.component';
import { SliderComponent } from './components/layout/slider/slider.component';
import { SidebarComponent } from './components/layout/sidebar/sidebar.component';
import { FooterComponent } from './components/layout/footer/footer.component';
import { HomeComponent } from './components/features/home/home.component';
import { ProductListComponent } from './components/features/products/product-list/product-list.component';
import { ProductDetailComponent } from './components/features/products/product-detail/product-detail.component';
import { PanierComponent } from './components/layout/header/panier/panier.component';
import { LoginComponent } from './components/features/auth/login/login.component';
import { FormsModule } from '@angular/forms';
import { HTTP_INTERCEPTORS, HttpClient, HttpClientModule } from '@angular/common/http';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { FilterComponent } from './shared/components/filter/filter.component';
import { TranslateFieldPipe } from './shared/pipes/translateField/translate-field.pipe';
import { DashboardComponent } from './components/features/auth/dashboard/dashboard.component';
import { ProductManagementComponent } from './components/features/auth/dashboard/product-management/product-management.component';
import { CategoryManagementComponent } from './components/features/auth/dashboard/category-management/category-management.component';
import { BrandManagementComponent } from './components/features/auth/dashboard/brand-management/brand-management.component';
import { SortManagementComponent } from './components/features/auth/dashboard/sort-management/sort-management.component';
import { OfferManagementComponent } from './components/features/auth/dashboard/offer-management/offer-management.component';
import { ProfilManagementComponent } from './components/features/auth/dashboard/profil-management/profil-management.component';
import { HomeDashboardComponent } from './components/features/auth/dashboard/home-dashboard/home-dashboard.component';
import { GeneralManagementComponent } from './components/features/auth/dashboard/general-management/general-management.component';
import { ChatWidgetComponent } from './components/layout/chat-widget/chat-widget.component';
import { BreadcrumbComponent } from './shared/components/breadcrumb/breadcrumb.component';
import { TranslateCategoryPipe } from './shared/pipes/translateCategory/translate-category.pipe';



import { TabViewModule } from 'primeng/tabview';
import { DialogModule } from 'primeng/dialog';
import { StepperModule } from 'primeng/stepper';
import { ButtonModule } from 'primeng/button';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AccordionModule } from 'primeng/accordion';
import { CarouselModule } from 'primeng/carousel';
import { PaginatorModule } from 'primeng/paginator';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';



import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ProductFormComponent } from './components/features/auth/dashboard/product-management/product-form/product-form.component';
import { MemberManagementComponent } from './components/features/auth/dashboard//member-management/member-management.component'
import { LazyLoadImageModule } from 'ng-lazyload-image';
import { ProductCardComponent } from './shared/components/cards/product-card/product-card.component';

// Required factory for AOT compilation
export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    SearchComponent,
    NavBarComponent,
    SliderComponent,
    SidebarComponent,
    FooterComponent,
    HomeComponent,
    ProductListComponent,
    ProductDetailComponent,
    PanierComponent,
    LoginComponent,
    FilterComponent,
    TranslateFieldPipe,
    TranslateCategoryPipe,
    DashboardComponent,
    ProductManagementComponent,
    CategoryManagementComponent,
    BrandManagementComponent,
    SortManagementComponent,
    OfferManagementComponent,
    ProfilManagementComponent,
    HomeDashboardComponent,
    GeneralManagementComponent,
    ChatWidgetComponent,
    BreadcrumbComponent,
    ProductFormComponent,
    MemberManagementComponent,
    ProductCardComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    FormsModule,
    AppRoutingModule,
    HttpClientModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    TabViewModule,
    DialogModule,
    StepperModule,
    ButtonModule,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    AccordionModule,
    LazyLoadImageModule,
    CarouselModule,
    PaginatorModule,
    ToastModule,
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient]
      },
      defaultLanguage: 'fr'
    }),
  ],
  providers: [
    provideAnimationsAsync(),
    MessageService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }