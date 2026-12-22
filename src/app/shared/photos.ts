import { WritableSignal } from '@angular/core';
import { HttpEvent, HttpEventType, HttpResponse } from '@angular/common/http';
import { Observable, filter, firstValueFrom, lastValueFrom, tap } from 'rxjs';

export const MAX_PHOTOS = 6;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Same limit as the API. Photos are shrunk before upload, so only odd files come close. */
export const MAX_BYTES = 8 * 1024 * 1024;
/** Longest side after shrinking; the API keeps up to 1600 px, a little headroom avoids double loss. */
const MAX_SIDE = 2000;

export type PhotoStatus = 'pending' | 'uploading' | 'done' | 'error';

export interface PickedPhoto {
  id: string;
  file: File;
  previewUrl: string;
  status: PhotoStatus;
  progress: number;
  /** The API's photo id, once uploaded. */
  serverId?: string;
}

let counter = 0;

export const toPickedPhoto = (file: File): PickedPhoto => {
  counter += 1;
  return { id: `p${Date.now()}-${counter}`, file, previewUrl: URL.createObjectURL(file), status: 'pending', progress: 0 };
};

/** Why a file can't be used, in Serbian, or null when it's fine. */
export const rejectReason = (file: File): string | null => {
  if (!ACCEPTED_TYPES.includes(file.type)) return `„${file.name}” nije JPG, PNG ili WebP fotografija.`;
  if (file.size > 40 * 1024 * 1024) return `„${file.name}” je prevelika.`;
  return null;
};

/**
 * Shrinks a photo in the browser before upload: applies the camera's rotation, caps the longest
 * side and re-encodes as JPEG, which also drops EXIF data such as GPS position. Falls back to the
 * original file if the browser can't decode it.
 */
export const shrinkPhoto = async (file: File): Promise<File> => {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob || blob.size > MAX_BYTES) return file;
  const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], name, { type: 'image/jpeg' });
};

/**
 * Uploads photos one by one, cover first, reporting status and progress through `update`.
 * Resolves with how many failed; a failed photo doesn't stop the rest.
 */
export const uploadPhotos = async <T extends { id?: string }>(
  photos: PickedPhoto[],
  upload: (file: File) => Observable<HttpEvent<T>>,
  update: (id: string, patch: Partial<PickedPhoto>) => void,): Promise<number> => {
  let failed = 0;
  for (const photo of photos) {
    if (photo.status === 'done') continue;
    update(photo.id, { status: 'uploading', progress: 0 });
    try {
      const file = await shrinkPhoto(photo.file);
      const response = await lastValueFrom(
        upload(file).pipe(
          tap((event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              update(photo.id, { progress: Math.round((event.loaded / event.total) * 100) });
            }
          }),
          filter((event): event is HttpResponse<T> => event.type === HttpEventType.Response),
        ),
      );
      update(photo.id, { status: 'done', progress: 100, serverId: response.body?.id });
    } catch {
      failed += 1;
      update(photo.id, { status: 'error' });
    }
  }
  return failed;
};

export interface PostPhotoApi<T extends { id?: string }> {
  upload: (file: File) => Observable<HttpEvent<T>>;
  setCover: (photoId: string) => Observable<unknown>;
}

export interface SendPhotosResult {
  failed: number;
  /** The cover went up after other photos and couldn't be moved back to the front. */
  coverMisplaced: boolean;
}

/**
 * Uploads the picked photos not yet sent to a post, updating `photos` as they go. The API
 * appends each upload at the end, so when the cover is sent after other photos (a retry after
 * it failed), it's moved back to the front.
 */
export const sendPostPhotos = async <T extends { id?: string }>(
  photos: WritableSignal<PickedPhoto[]>,
  api: PostPhotoApi<T>,): Promise<SendPhotosResult> => {
  const pending = photos().filter((p) => p.status !== 'done');
  if (!pending.length) return { failed: 0, coverMisplaced: false };

  const coverId = photos()[0]?.id;
  const coverAfterOthers = pending.some((p) => p.id === coverId) && pending.length < photos().length;
  const failed = await uploadPhotos(pending, api.upload, (id, patch) =>
    photos.update((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p))),
  );

  let coverMisplaced = false;
  const cover = photos()[0];
  if (coverAfterOthers && cover?.status === 'done' && cover.serverId) {
    try {
      await firstValueFrom(api.setCover(cover.serverId));
    } catch {
      coverMisplaced = true;
    }
  }
  return { failed, coverMisplaced };
};
