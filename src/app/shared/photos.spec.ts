import { HttpEventType, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { PickedPhoto, rejectReason, uploadPhotos } from './photos';

const file = (name: string, type: string, size = 10): File => new File([new Uint8Array(size)], name, { type });

const picked = (id: string, status: PickedPhoto['status'] = 'pending'): PickedPhoto => ({
  id,
  file: file(`${id}.jpg`, 'image/jpeg'),
  previewUrl: `blob:${id}`,
  status,
  progress: 0,
});

describe('photos', () => {
  it('accepts JPG, PNG and WebP and rejects other files', () => {
    expect(rejectReason(file('a.jpg', 'image/jpeg'))).toBeNull();
    expect(rejectReason(file('a.png', 'image/png'))).toBeNull();
    expect(rejectReason(file('a.webp', 'image/webp'))).toBeNull();
    expect(rejectReason(file('a.heic', 'image/heic'))).toContain('a.heic');
    expect(rejectReason(file('a.pdf', 'application/pdf'))).toContain('a.pdf');
  });

  it('uploads pending photos in order, skips done ones and keeps going after a failure', async () => {
    const photos = [picked('a'), picked('b', 'done'), picked('c'), picked('d')];
    const states = new Map<string, Partial<PickedPhoto>>();
    const sent: string[] = [];

    const failed = await uploadPhotos(
      photos,
      (f) => {
        sent.push(f.name);
        return f.name === 'c.jpg'
          ? throwError(() => new Error('network'))
          : of(new HttpResponse({ status: 201, body: {} }));
      },
      (id, patch) => states.set(id, { ...states.get(id), ...patch }),
    );

    expect(sent).toEqual(['a.jpg', 'c.jpg', 'd.jpg']);
    expect(failed).toBe(1);
    expect(states.get('a')?.status).toBe('done');
    expect(states.get('c')?.status).toBe('error');
    expect(states.get('d')?.status).toBe('done');
    expect(states.has('b')).toBe(false);
  });

  it('keeps the server photo id so the cover can be reordered later', async () => {
    const states = new Map<string, Partial<PickedPhoto>>();
    await uploadPhotos(
      [picked('a')],
      () => of(new HttpResponse({ status: 201, body: { id: 'srv-1' } })),
      (id, patch) => states.set(id, { ...states.get(id), ...patch }),
    );
    expect(states.get('a')?.serverId).toBe('srv-1');
  });

  it('reports upload progress', async () => {
    const progress: number[] = [];
    await uploadPhotos(
      [picked('a')],
      () => of({ type: HttpEventType.UploadProgress, loaded: 50, total: 100 } as const, new HttpResponse({ status: 201, body: {} })),
      (_id, patch) => patch.progress != null && progress.push(patch.progress),
    );
    expect(progress).toContain(50);
    expect(progress[progress.length - 1]).toBe(100);
  });
});
