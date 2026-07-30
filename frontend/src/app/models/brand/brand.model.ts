import { Category } from "../category/category.model";

export interface Brand {
    _id: string;
    name: string;
    categoryId: string | Category; // Can be either ObjectId string or populated Category
    isActive: boolean;
    icon?: string;
    createdAt?: Date; //The ? makes them optional, because you don’t set them manually — the backend will
    updatedAt?: Date;
}
