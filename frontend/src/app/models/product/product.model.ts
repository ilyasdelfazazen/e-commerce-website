import { Brand } from "../brand/brand.model";
import { Category } from "../category/category.model";
import { Sort } from "../sort/sort.model";

export interface Product {
    _id?: string;
    name: string;
    categoryId: string | Category; // Can be either ObjectId string or populated Category
    brandId: string | Brand; // Can be either ObjectId string or populated Brand
    sortId?: string | Sort; // Optional, can be either ObjectId or populated Sort
    isActive: boolean;
    images: string[];
    description?: string;
    originalPrice: number;
    actualPrice?: number;
    garantie?: string;
    stock: number;
    whatsappMessage?: string;
    createdAt?: Date;
    updatedAt?: Date;
    specifications?: {
        processor?: string;
        graphics?: string;
        color?: string;
        ram?: string;
        storage?: string;
        battery?: string;
        camera?: string;
        operatingSystem?: string;
        dateManufactured?: string;
        connectivities?: string;
        display?: string;
        charger?: string;
        alimentation?: string;
        mainCamera?: string;
        selfieCamera?: string;
        size?: string;
        weight?: string;
        ports?: string;
        frequency?: string;
        wireless?: string;
        connecteur?: string;
    };
}

