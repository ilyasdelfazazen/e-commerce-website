import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ChatService, ChatMessage, ProductRecommendation } from '../../../core/services/chat/chat.service';
import { environment } from '../../../../environments/environment';
import { GeneralService } from '../../../core/services/general/general.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-chat-widget',
  templateUrl: './chat-widget.component.html',
  styleUrls: ['./chat-widget.component.scss']
})
export class ChatWidgetComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  public apiUpload = `${environment.uploadUrl}/product/images/`;
  
  isOpen = false;
  isTyping = false;
  currentLanguage: 'ar' | 'fr' | 'en' = 'fr';
  languageSelected = false;
  showLanguageMenu = false; // NEW

  messages: ChatMessage[] = [];
  userInput = '';
  whatsappNumber: any;
  website: any;
  
  private shouldScrollToBottom = false;
  private productsMap: Map<string, ProductRecommendation> = new Map();

  constructor(
    private chatService: ChatService,
    private generalService: GeneralService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.generalService.getGeneral().subscribe(
      res => { this.website = res; },
      // err => {  console.log(err); }
    );

    const savedLanguage = localStorage.getItem('chatLanguage');
    if (savedLanguage) {
      this.currentLanguage = savedLanguage as 'ar' | 'fr' | 'en';
      this.languageSelected = true;
      this.messages = this.chatService.getChatHistory();
      if (this.messages.length === 0) {
        this.addBotMessage(this.getWelcomeMessage());
      }
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  toggleChat(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.shouldScrollToBottom = true;
    }
    // Close language menu when closing chat
    if (!this.isOpen) {
      this.showLanguageMenu = false;
    }
  }

  // NEW METHOD
  toggleLanguageMenu(): void {
    this.showLanguageMenu = !this.showLanguageMenu;
  }

  selectLanguage(lang: 'ar' | 'fr' | 'en'): void {
    this.currentLanguage = lang;
    this.languageSelected = true;
    localStorage.setItem('chatLanguage', lang);
    
    this.messages = [];
    this.chatService.clearChatHistory();
    this.addBotMessage(this.getWelcomeMessage());
  }

  changeLanguage(lang: 'ar' | 'fr' | 'en'): void {
    this.currentLanguage = lang;
    localStorage.setItem('chatLanguage', lang);
    this.showLanguageMenu = false; // UPDATED: Close menu
    this.addBotMessage(this.getLanguageChangeMessage(lang));
  }

  sendMessage(): void {
    if (!this.userInput.trim()) return;

    // Close language menu when sending message
    this.showLanguageMenu = false;

    const userMessage: ChatMessage = {
      role: 'user',
      content: this.userInput,
      timestamp: new Date()
    };
    this.messages.push(userMessage);
    this.shouldScrollToBottom = true;

    const messageToSend = this.userInput;
    this.userInput = '';
    this.isTyping = true;

    this.chatService.sendMessage(messageToSend, this.currentLanguage).subscribe({
      next: (response) => {
        this.isTyping = false;

        if (response.products && response.products.length > 0) {
          response.products.forEach((product: any) => {
            this.productsMap.set(product._id, product);
          });
        }

        const processedContent = this.processProductLinks(response.response, response.products);

        const botMessage: ChatMessage = {
          role: 'bot',
          content: processedContent,
          timestamp: new Date(),
          products: []
        };
        this.messages.push(botMessage);
        this.shouldScrollToBottom = true;
        this.chatService.saveChatHistory(this.messages);
      },
      error: (error) => {
        this.isTyping = false;
        console.error('Chat error:', error);
        this.addBotMessage(
          this.currentLanguage === 'ar' 
            ? 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.'
            : this.currentLanguage === 'en'
            ? 'Sorry, an error occurred. Please try again.'
            : 'Désolé, une erreur s\'est produite. Veuillez réessayer.'
        );
      }
    });
  }

  private processProductLinks(content: string, products: any[]): string {
    if (!products || products.length === 0) return content;

    const langMessages = {
      ar: 'عرض المنتج',
      fr: 'Voir le produit',
      en: 'View Product'
    };
    const buttonText = langMessages[this.currentLanguage];

    let processed = content;
    products.forEach(product => {
      const pattern = new RegExp(`\\[VIEW_${product._id}\\]`, 'g');
      const link = `/produit/${product.categoryName.fr}/${product._id}`;
      const button = `<a href="${link}" target="_blank" class="product-link-btn">${buttonText} →</a>`;
      processed = processed.replace(pattern, button);
    });

    return processed;
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  clearChat(): void {
    const confirmMsg = this.currentLanguage === 'ar'
      ? 'هل تريد حقاً مسح سجل المحادثة؟'
      : this.currentLanguage === 'en'
      ? 'Do you really want to clear the chat history?'
      : 'Voulez-vous vraiment effacer l\'historique du chat ?';
      
    if (confirm(confirmMsg)) {
      this.messages = [];
      this.chatService.clearChatHistory();
      this.addBotMessage(this.getWelcomeMessage());
    }
  }

  private addBotMessage(content: string): void {
    const botMessage: ChatMessage = {
      role: 'bot',
      content,
      timestamp: new Date()
    };
    this.messages.push(botMessage);
    this.shouldScrollToBottom = true;
    this.chatService.saveChatHistory(this.messages);
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop =
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Scroll error:', err);
    }
  }

  private getWelcomeMessage(): string {
    const messages = {
      ar: 'مرحبا! كيف يمكنني مساعدتك اليوم؟ أنا هنا للإجابة على أسئلتك حول منتجاتنا التقنية.',
      fr: 'Bonjour! Comment puis-je vous aider aujourd\'hui? Je suis là pour répondre à vos questions sur nos produits tech.',
      en: 'Hello! How can I help you today? I\'m here to answer your questions about our tech products.'
    };
    return messages[this.currentLanguage];
  }

  private getLanguageChangeMessage(lang: 'ar' | 'fr' | 'en'): string {
    const messages = {
      ar: 'تم تغيير اللغة إلى العربية',
      fr: 'Langue changée en français',
      en: 'Language changed to English'
    };
    return messages[lang];
  }

  getLanguageLabel(lang: 'ar' | 'fr' | 'en'): string {
    const labels = {
      ar: 'العربية',
      fr: 'Français',
      en: 'English'
    };
    return labels[lang];
  }
}