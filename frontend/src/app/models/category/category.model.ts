export interface Category {
    _id: string;
    name: 'pcs' | 'smartphones' | 'accessories';
    isActive: boolean;
    createdAt?: Date; //The ? makes them optional, because you don’t set them manually — the backend will
    updatedAt?: Date;
}
