/**
 * Bootstrap Icons Constants
 * A comprehensive list of Bootstrap icons for use throughout the application
 * 
 * Usage:
 * import { BOOTSTRAP_ICONS } from './path/to/bootstrap-icons.constants';
 */

export const BOOTSTRAP_ICONS: string[] = [
    // Electronics & Devices
    'bi-laptop',
    'bi-phone',
    'bi-tablet',
    'bi-headphones',
    'bi-keyboard',
    'bi-mouse',
    'bi-camera',
    'bi-printer',
    'bi-watch',
    'bi-tv',
    'bi-speaker',
    'bi-controller',
    'bi-router',
    'bi-cpu',
    'bi-gpu-card',
    'bi-memory',
    'bi-usb-drive',
    'bi-hdd',
    'bi-plug',
    'bi-wifi',
    'bi-bluetooth',
    'bi-smartwatch',
    'bi-earbuds',
    'bi-display',
    'bi-pc-display',
    'bi-pc-display-horizontal',
    'bi-pci-card',
    'bi-device-hdd',
    'bi-device-ssd',
    'bi-webcam',
    'bi-usb-plug',
  
    // Shopping & Commerce
    'bi-cart',
    'bi-bag',
    'bi-basket',
    'bi-box',
    'bi-gift',
    'bi-shop',
    'bi-briefcase',
  
    // General Purpose
    'bi-heart',
    'bi-star',
    'bi-lightning',
    'bi-fire',
    'bi-sun',
    'bi-moon',
    'bi-cloud',
    'bi-umbrella',
    'bi-shield',
    'bi-trophy',
    'bi-award',
  
    // Media & Entertainment
    'bi-bookshelf',
    'bi-book',
    'bi-journal',
    'bi-music-note',
    'bi-disc',
    'bi-film',
  
    // Creative & Design
    'bi-pencil',
    'bi-brush',
    'bi-palette',
    'bi-scissors',
    'bi-paperclip',
    'bi-pin',
  
    // Transportation
    'bi-bicycle',
    'bi-car-front',
    'bi-truck',
    'bi-airplane',
  
    // Buildings & Places
    'bi-house',
    'bi-building',
    'bi-hospital',
  
    // Fashion & Accessories
    'bi-eyeglasses',
  
    // Tools & Hardware
    'bi-lightbulb',
    'bi-wrench',
    'bi-hammer',
    'bi-tools',
  
    // Nature & Food
    'bi-flower1',
    'bi-tree',
    'bi-cup',
    'bi-cup-hot',
    'bi-egg',
    'bi-apple',
  
    // Miscellaneous
    'bi-gem',
    'bi-dice-1',
    'bi-puzzle',
    'bi-balloon',
    'bi-bandaid'
  ];
  
  /**
   * Helper function to search icons
   */
  export function searchBootstrapIcons(query: string, icons: string[] = BOOTSTRAP_ICONS): string[] {
    const normalizedQuery = query.toLowerCase().trim();
    
    if (!normalizedQuery) {
      return icons;
    }
  
    return icons.filter(icon => {
      const iconName = icon.replace('bi-', '');
      return iconName.includes(normalizedQuery);
    });
  }