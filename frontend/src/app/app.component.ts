import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { GeneralService } from './core/services/general/general.service';
import { FaviconService } from './core/services/favicon/favicon.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  
  constructor(
    private titleService: Title,
    private generalService: GeneralService,
    private faviconService: FaviconService
  ) {}

  ngOnInit(): void {
    this.loadWebsiteSettings();
  }

  private loadWebsiteSettings(): void {
    this.generalService.getGeneral().subscribe({
      next: (website: any) => {
        // Set page title
        if (website && website.name_website) {
          this.titleService.setTitle(website.name_website);
        }

        // Set favicon
        if (website && website.icon_website) {
          const iconUrl = `${environment.uploadUrl}/general/website-icon/${website.icon_website}`;
          this.faviconService.setFavicon(iconUrl);
        }
      },
      error: (err) => {
        console.error('Error loading website settings:', err);
        // Keep default title and favicon on error
      }
    });
  }
}