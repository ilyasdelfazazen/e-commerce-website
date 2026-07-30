// src/app/core/services/favicon/favicon.service.ts
import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class FaviconService {
  private document = inject(DOCUMENT);

  setFavicon(iconUrl: string): void {
    const link: HTMLLinkElement = this.document.querySelector("link[rel*='icon']") || this.document.createElement('link');
    link.type = 'image/x-icon';
    link.rel = 'icon';
    link.href = iconUrl;
    
    // Remove old favicon if exists
    const existingLink = this.document.querySelector("link[rel*='icon']");
    if (existingLink) {
      this.document.head.removeChild(existingLink);
    }
    
    this.document.head.appendChild(link);
  }
}