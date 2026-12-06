export type Language = 'uz' | 'ru';

export type PageRoute =
  | { name: 'home' }
  | { name: 'catalog'; initialFilters?: Partial<ListingFilters> }
  | { name: 'favorites' }
  | { name: 'detail'; id: number }
  | { name: 'sell'; editListing?: Listing }
  | { name: 'account'; tab?: 'profile' | 'listings' | 'favorites' | 'messages' | 'notifications' }
  | { name: 'compare' }
  | { name: 'admin' };

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  telegram?: string;
  role: 'user' | 'admin';
  account_type: 'private' | 'dealer';
  region: string;
  verified: number;
  banned?: number;
  created_at: string;
}

export interface VehicleCategory {
  id: number;
  slug: string;
  name_uz: string;
  name_ru: string;
  icon: string;
  sort_order: number;
  is_active: number;
  listing_count: number;
}

export interface SpecOption {
  value: string;
  label_uz: string;
  label_ru: string;
}

export interface CategorySpec {
  id: number;
  category_id: number;
  field_key: string;
  label_uz: string;
  label_ru: string;
  field_type: 'number' | 'text' | 'select';
  unit_uz: string;
  unit_ru: string;
  options: SpecOption[];
  is_required: number;
  is_filterable: number;
  sort_order: number;
}

export interface BrandModel {
  id: number;
  brand_id: number;
  name: string;
  body_type: string;
}

export interface Brand {
  id: number;
  category_id: number;
  category_slug: string;
  name: string;
  country: string;
  popular: number;
  listing_count: number;
  models: BrandModel[];
}

export type BodyPartKey =
  | 'front_hood'
  | 'roof'
  | 'front_left_fender'
  | 'front_right_fender'
  | 'rear_left_fender'
  | 'rear_right_fender'
  | 'front_left_door'
  | 'front_right_door'
  | 'rear_left_door'
  | 'rear_right_door'
  | 'front_bumper'
  | 'rear_bumper'
  | 'trunk_lid';

export type BodyPartCondition = 'original' | 'repainted' | 'replaced' | 'putty' | 'damaged';
export type ComponentGrade = 'excellent' | 'good' | 'needs_repair' | 'not_specified';
export type AccidentSeverity = 'no_accidents' | 'had_accident' | 'minor' | 'major' | 'unknown';
export type YesNoUnknown = 'yes' | 'no' | 'unknown';
export type PaintCondition = 'original' | 'partially_repainted' | 'fully_repainted' | 'not_specified';

export interface VehicleInspectionData {
  basic?: {
    trim?: string;
    city?: string;
  };
  engine_gearbox?: {
    engine_condition?: ComponentGrade;
    gearbox_condition?: ComponentGrade;
  };
  body_paint?: {
    paint_condition?: PaintCondition;
    has_been_repainted?: YesNoUnknown;
    original_paint_preserved?: YesNoUnknown;
    has_repainted_panels?: YesNoUnknown;
    has_replaced_panels?: YesNoUnknown;
    has_putty?: YesNoUnknown;
    has_rust_corrosion?: YesNoUnknown;
    parts?: Partial<Record<BodyPartKey, BodyPartCondition>>;
  };
  accident_history?: {
    accident_status?: AccidentSeverity;
    chassis_damaged?: YesNoUnknown;
    airbags_deployed?: YesNoUnknown;
    major_repairs?: YesNoUnknown;
    current_technical_issues?: YesNoUnknown;
    issues_note?: string;
  };
  technical?: {
    suspension?: ComponentGrade;
    brakes?: ComponentGrade;
    steering?: ComponentGrade;
    electrical?: ComponentGrade;
    air_conditioning?: ComponentGrade;
    tires?: ComponentGrade;
    battery?: ComponentGrade;
  };
  interior?: {
    seats?: ComponentGrade;
    dashboard?: ComponentGrade;
    steering_wheel?: ComponentGrade;
    cleanliness?: 'clean' | 'average' | 'needs_cleaning' | 'not_specified';
    smoking?: 'non_smoking' | 'smoking' | 'unknown';
    equipment?: string[];
  };
  media?: {
    photo_slots?: Record<string, string[]>;
    video_url?: string;
  };
  additional?: {
    registered?: YesNoUnknown;
    pledged_or_loan?: YesNoUnknown;
    negotiable?: YesNoUnknown;
    exchange_possible?: YesNoUnknown;
  };
  seller_declared_at?: string;
  independent_verified?: boolean;
}

export interface Listing {
  id: number;
  seller_id: number;
  category_id: number;
  category_slug: string;
  category_name_uz?: string;
  category_name_ru?: string;
  brand_id?: number | null;
  model_id?: number | null;
  title: string;
  brand: string;
  model: string;
  year: number;
  price_uzs: number;
  mileage_km: number;
  region: string;
  city?: string;
  contact_phone?: string;
  fuel_type: string;
  transmission: string;
  body_type: string;
  color: string;
  engine_volume: string;
  horsepower: number;
  drivetrain: string;
  condition: 'new' | 'excellent' | 'good' | 'fair' | 'not_specified';
  owners_count: number;
  vin: string;
  specs: Record<string, string | number>;
  inspection?: VehicleInspectionData;
  description_uz: string;
  description_ru: string;
  images: string[];
  status: 'pending' | 'approved' | 'rejected' | 'sold';
  is_premium: number;
  is_recommended: number;
  views_count: number;
  created_at: string;
  updated_at: string;
  seller_name?: string;
  seller_phone?: string;
  seller_telegram?: string;
  seller_email?: string;
  seller_type?: 'private' | 'dealer';
  seller_verified?: number;
  seller_region?: string;
  seller_joined_at?: string;
}

export interface ListingFilters {
  category: string;
  q: string;
  brand: string;
  model: string;
  conditionFilter?: 'all' | 'new' | 'used';
  minPrice: string;
  maxPrice: string;
  minYear: string;
  maxYear: string;
  maxMileage: string;
  region: string;
  fuelType: string;
  transmission: string;
  bodyType: string;
  color: string;
  specs: Record<string, string>;
  sort: 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';
}

export interface MessageItem {
  id: number;
  listing_id: number;
  sender_id: number;
  receiver_id: number;
  body: string;
  is_read: number;
  created_at: string;
  listing_title: string;
  listing_price?: number;
  sender_name: string;
  receiver_name: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  type: string;
  title_uz: string;
  title_ru: string;
  body_uz: string;
  body_ru: string;
  is_read: number;
  created_at: string;
}
