import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, distinctUntilChanged } from 'rxjs/operators';
import { Breadcrumb, BreadcrumbService } from '../../../core/services/breadcrumb/breadcrumb.service';
import { LanguageService } from '../../../core/services/language/language.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-breadcrumb',
    templateUrl: './breadcrumb.component.html',
    styleUrls: ['./breadcrumb.component.scss']
})
export class BreadcrumbComponent implements OnInit, OnDestroy {
    breadcrumbs: Breadcrumb[] = [];
    private langSubscription?: Subscription;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private breadcrumbService: BreadcrumbService,
        private languageService: LanguageService
    ) { }

    ngOnInit(): void {
        // Subscribe to breadcrumb service
        this.breadcrumbService.breadcrumbs$.subscribe(breadcrumbs => {
            this.breadcrumbs = breadcrumbs;
        });

        // Listen to router events and build breadcrumbs
        this.router.events
            .pipe(
                filter(event => event instanceof NavigationEnd),
                distinctUntilChanged()
            )
            .subscribe(() => {
                this.breadcrumbs = this.buildBreadcrumbs(this.activatedRoute.root);
                this.breadcrumbService.setBreadcrumbs(this.breadcrumbs);
            });

        // Listen to language changes and rebuild breadcrumbs
        this.langSubscription = this.languageService.currentLang$.subscribe(() => {
            this.breadcrumbs = this.buildBreadcrumbs(this.activatedRoute.root);
            this.breadcrumbService.setBreadcrumbs(this.breadcrumbs);
        });

        // Build initial breadcrumbs
        this.breadcrumbs = this.buildBreadcrumbs(this.activatedRoute.root);
        this.breadcrumbService.setBreadcrumbs(this.breadcrumbs);
    }

    ngOnDestroy(): void {
        if (this.langSubscription) {
            this.langSubscription.unsubscribe();
        }
    }

    /**
     * Check if current language is RTL
     */
    isRTL(): boolean {
        return this.languageService.isRTL();
    }

    private buildBreadcrumbs(
        route: ActivatedRoute,
        url: string = '',
        breadcrumbs: Breadcrumb[] = []
    ): Breadcrumb[] {
        // Add home breadcrumb
        if (breadcrumbs.length === 0) {
            breadcrumbs.push({
                label: 'Accueil',
                url: '/acceuil'
            });
        }

        // Get the child routes
        const children: ActivatedRoute[] = route.children;

        // Return if there are no more children
        if (children.length === 0) {
            return breadcrumbs;
        }

        // Iterate over each child
        for (const child of children) {
            // Verify primary route
            if (child.outlet !== 'primary') {
                continue;
            }

            // Get the route's URL segment
            const routeURL: string = child.snapshot.url.map(segment => segment.path).join('/');

            // Append route URL to URL
            if (routeURL) {
                url += `/${routeURL}`;
            }

            // Get route data for breadcrumb label
            const label = child.snapshot.data['breadcrumb'];
            const params = child.snapshot.params;

            // Special handling for product detail page - add category breadcrumb first
            if (label === 'Details-du-produit' && params['categoryName']) {
                const categoryName = params['categoryName'];
                
                // Don't format the category name - keep it as URL parameter
                // The pipe will handle translation if it's loaded from the API
                breadcrumbs.push({
                    label: categoryName,
                    url: `/produits/${categoryName}`
                });
            }

            // Add breadcrumb if label exists
            if (label) {
                // Handle dynamic parameters
                let breadcrumbLabel = label;

                // Replace parameters in label (for other routes)
                if (params['categoryName'] && label !== 'Details-du-produit') {
                    breadcrumbLabel = params['categoryName'];
                }
                if (params['productId']) {
                    breadcrumbLabel = breadcrumbLabel.replace(':productId', params['productId']);
                }
                if (params['sortId']) {
                    breadcrumbLabel = breadcrumbLabel.replace(':sortId', params['sortId']);
                }

                breadcrumbs.push({
                    label: breadcrumbLabel,
                    url: url
                });
            }

            // Recursive call for child routes
            return this.buildBreadcrumbs(child, url, breadcrumbs);
        }

        return breadcrumbs;
    }
}