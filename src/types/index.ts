export type UserRole = 'student' | 'tenant' | 'caretaker' | 'security' | 'admin';
export type CaretakerType = 'caretaker' | 'landlord';
export type TenantType = 'lecturer' | 'other';
export type AccountStatus = 'active' | 'pending_approval' | 'suspended' | 'deleted';
export type HostelTenantType = 'student' | 'lecturer' | 'other';
export type PaymentMethod =
  | 'mobile_payment'
  | 'pochi_la_biashara'
  | 'paybill'
  | 'till_number'
  | 'bank_account'
  | 'other';

export type HostelServiceDetails = {
  water_sources?: ('tap' | 'borehole' | 'tank')[];
  furnishing_level?: 'none' | 'partial' | 'full';
  chair_material?: 'none' | 'plastic' | 'wooden' | 'metal';
  tables?: ('cooking' | 'study')[];
  bed_setup?: 'none' | 'bed_only' | 'with_mattress';
  bed_sheets?: boolean;
  blanket?: boolean;
  curtains?: boolean;
  pillows?: boolean;
  wardrobe?: boolean;
  furnished_room_photo_url?: string | null;
  toilet_type?: 'shared' | 'private';
  toilet_gender_separation?: 'shared' | 'separated';
  bathroom_type?: 'shared' | 'private';
  bathroom_gender_separation?: 'shared' | 'separated';
  internet_type?: 'none' | 'free' | 'subscription';
  electricity_payment?: 'included' | 'separate';
};

export type HostelPaymentDetails = {
  cash_accepted: boolean;
  methods: PaymentMethod[];
  method_details: Partial<Record<PaymentMethod, string>>;
};

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  caretaker_type: CaretakerType | null;
  tenant_type: TenantType | null;
  account_status: AccountStatus;
  suspended_until: string | null;
  registration_review_required: boolean;
  is_verified: boolean;
  created_at: string;
  profile_image_path: string | null;
  student_id_number: string | null;
  gender: string | null;
  course: string | null;
  age: number | null;
  student_id_card_path: string | null;
  student_id_card_back_path: string | null;
  national_id_path: string | null;
  national_id_back_path: string | null;
};

export type Hostel = {
  id: string;
  owner_id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  gender_restriction: 'male' | 'female' | 'mixed';
  tenant_types: HostelTenantType[];
  price_min: number;
  price_max: number;
  price_period: string;
  services: Record<string, boolean>;
  service_details: HostelServiceDetails;
  payment_details: HostelPaymentDetails;
  rules: string | null;
  room_rules: string | null;
  short_holiday_security_fee: number | null;
  long_holiday_security_fee: number | null;
  condition: string | null;
  photos: string[];
  caretaker_name: string | null;
  caretaker_phone: string | null;
  vacancy_status: 'available' | 'full';
  vacancy_count: number;
  status: 'pending' | 'approved' | 'rejected';
  is_listed: boolean;
  contact_verified: boolean;
  last_updated: string;
  admin_safety_rating: number | null;
  admin_facilities_rating: number | null;
  admin_condition_rating: number | null;
  admin_value_rating: number | null;
  admin_freshness_rating: number | null;
  admin_rating: number | null;
};

export type Alert = {
  id: string;
  publisher_id: string;
  hostel_id: string | null;
  type: 'security' | 'vacancy' | 'maintenance' | 'rule_change';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  content: string;
  is_active: boolean;
  published_at: string;
  expires_at: string | null;
};

export type Report = {
  id: string;
  reporter_id: string;
  hostel_id: string | null;
  assigned_to: string | null;
  resolved_by: string | null;
  type: 'security_hazard' | 'facility_issue';
  description: string;
  photo_url?: string | null;
  status: 'open' | 'in_progress' | 'resolved';
  created_at: string;
  resolved_at: string | null;
};