import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
// import { ApiService } from '../api/api.service';
import { environment } from '../../../../environments/environment';

export interface ChatMessage {
    role: 'user' | 'bot';
    content: string;
    timestamp: Date;
    products?: ProductRecommendation[];
}

export interface ProductRecommendation {
    _id: string;
    name: string;
    price: number;
    image: string | null;
    categoryId?: any;
    brandId?: any;
}

export interface ChatResponse {
    response: string;
    products: ProductRecommendation[];
}

export interface ChatRequest {
    message: string;
    language?: string;
}

@Injectable({
    providedIn: 'root'
})
export class ChatService {

    constructor(
        private http: HttpClient,
    ) { }
    private chatApi = `${environment.apiUrl}/api/chat`;
    /**
     * Send a message to the chatbot
     */
    sendMessage(message: string, language?: string): Observable<ChatResponse> {
        const request: ChatRequest = {
            message,
            language
        };

        return this.http.post<ChatResponse>(
            `${this.chatApi}/message`,
            request
        );
    }

    /**
     * Generate embeddings for all products (admin function)
     */
    generateEmbeddings(): Observable<any> {
        return this.http.post(
            `${this.chatApi}/generate-embeddings`,
            {}
        );
    }

    /**
     * Get chat history from localStorage
     */
    getChatHistory(): ChatMessage[] {
        const history = localStorage.getItem('chatHistory');
        if (history) {
            try {
                const parsed = JSON.parse(history);
                // Convert timestamp strings back to Date objects
                return parsed.map((msg: any) => ({
                    ...msg,
                    timestamp: new Date(msg.timestamp)
                }));
            } catch (e) {
                console.error('Error parsing chat history:', e);
                return [];
            }
        }
        return [];
    }

    /**
     * Save chat history to localStorage
     */
    saveChatHistory(messages: ChatMessage[]): void {
        try {
            localStorage.setItem('chatHistory', JSON.stringify(messages));
        } catch (e) {
            console.error('Error saving chat history:', e);
        }
    }

    /**
     * Clear chat history
     */
    clearChatHistory(): void {
        localStorage.removeItem('chatHistory');
    }
}
