import { createClient } from '@/lib/supabase/client';

export type UserDocumentType =
  | 'profile-image'
  | 'student-id'
  | 'student-id-back'
  | 'national-id'
  | 'national-id-back';

const USER_DOCUMENT_BUCKET = 'user-verification-documents';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf'];
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export async function uploadUserDocument(
  file: File,
  userId: string,
  documentType: UserDocumentType,
): Promise<string> {
  const isProfileImage = documentType === 'profile-image';
  const allowedTypes = isProfileImage ? IMAGE_TYPES : DOCUMENT_TYPES;
  const maxBytes = isProfileImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    throw new Error(isProfileImage
      ? 'Profile images must be JPEG, PNG, or WebP.'
      : 'Identity documents must be JPEG, PNG, WebP, or PDF.');
  }
  if (file.size > maxBytes) {
    throw new Error(`${isProfileImage ? 'Profile images' : 'Identity documents'} must be ${isProfileImage ? '5' : '10'} MB or smaller.`);
  }

  const filePath = `${userId}/${documentType}-${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
  const { error } = await createClient().storage
    .from(USER_DOCUMENT_BUCKET)
    .upload(filePath, file, { contentType: file.type, upsert: false });

  if (error) throw new Error(`Unable to upload ${documentType}: ${error.message}`);
  return filePath;
}

export async function removeUserDocuments(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  const { error } = await createClient().storage
    .from(USER_DOCUMENT_BUCKET)
    .remove(paths);
  if (error) throw new Error(`Unable to remove replaced profile files: ${error.message}`);
}

export async function uploadHostelPhoto(file: File, hostelId: string): Promise<string> {
  const supabase = createClient();
  const fileExt = file.name.split('.').pop();
  const fileName = `${hostelId}-${Date.now()}.${fileExt}`;
  const filePath = `${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('hostel-photos')
    .upload(filePath, file);

  if (uploadError) {
    throw new Error(`Unable to upload hostel photo: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from('hostel-photos')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function uploadReportPhoto(file: File, reportId: string): Promise<string> {
  const supabase = createClient();
  const fileExt = file.name.split('.').pop();
  const fileName = `report-${reportId}-${Date.now()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('hostel-photos')
    .upload(fileName, file);

  if (uploadError) throw new Error(`Unable to upload report photo: ${uploadError.message}`);

  const { data } = supabase.storage
    .from('hostel-photos')
    .getPublicUrl(fileName);

  return data.publicUrl;
}