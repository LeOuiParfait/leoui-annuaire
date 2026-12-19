import axios from 'axios';
import { CLOUDINARY_UPLOAD_PRESET, cloudinaryUploadUrl } from '@/lib/cloudinary-config';

const CLOUDINARY_TIMEOUT_MS = 60_000;

export const uploadFile = async (file: File, folder: string = 'uploads'): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', folder);
  formData.append('resource_type', 'auto');

  try {
    const res = await axios.post(
      cloudinaryUploadUrl('auto'),
      formData,
      { timeout: CLOUDINARY_TIMEOUT_MS }
    );
    return res.data.secure_url;
  } catch (e: any) {
    const message = e?.response?.data?.error?.message || e?.message || 'Cloudinary upload failed';
    console.error('[Cloudinary uploadFile]', message, e?.response?.data);
    throw new Error(message);
  }
};

export const uploadPdf = async (pdfBlob: Blob, filename: string): Promise<string> => {
  const formData = new FormData();
  formData.append('file', pdfBlob, `${filename}.pdf`);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const res = await axios.post(
    cloudinaryUploadUrl('raw'),
    formData,
    { timeout: 0 }
  );
  return res.data.secure_url;
};

export const uploadImage = uploadFile;
