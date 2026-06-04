export type UserRole = 'admin' | 'manager' | 'staff' | 'receptionist' | 'chef' | 'editor' | 'client';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'Veg' | 'Non-Veg' | 'Nepali' | 'Signature';
  image?: string;
  ingredients?: string[];
  calories?: number;
  chefTips?: string;
  spiceLevel?: 'Mild' | 'Medium' | 'Hot';
  isChefSpecial?: boolean;
}

export interface Booking {
  id?: string;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  date: string;
  time?: string;
  guests: number;
  type: 'Dining' | 'Wedding' | 'Birthday' | 'Corporate' | 'Other';
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
