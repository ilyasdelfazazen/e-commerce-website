import { Category } from "../category/category.model";

export interface Sort {
    _id: string;
    name: string;
    categoryId: Category;
    isActive: boolean;
    createdAt?: Date; //The ? makes them optional, because you don’t set them manually — the backend will
    updatedAt?: Date;
}
