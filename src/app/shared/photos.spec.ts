import { signal } from '@angular/core';
import { HttpEventType, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { PickedPhoto, rejectReason, sendPostPhotos, uploadPhotos } from './photos';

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

  describe('sendPostPhotos', () => {
    const api = (covers: string[]) => ({
      upload: (f: File) => of(new HttpResponse({ status: 201, body: { id: `srv-${f.name}` } })),
      setCover: (id: string) => {
        covers.push(id);
        return of([]);
      },
    });

    it('does not reorder when the cover goes up first', async () => {
      const covers: string[] = [];
      const photos = signal([picked('a'), picked('b')]);
      const result = await sendPostPhotos(photos, api(covers));
      expect(result).toEqual({ failed: 0, coverMisplaced: false });
      expect(covers).toEqual([]);
      expect(photos().every((p) => p.status === 'done')).toBe(true);
    });

    it('moves a re-sent cover back to the front', async () => {
      const covers: string[] = [];
      const photos = signal([picked('a', 'error'), picked('b', 'done')]);
      await sendPostPhotos(photos, api(covers));
      expect(covers).toEqual(['srv-a.jpg']);
    });

    it('reports a cover it could not move', async () => {
      const photos = signal([picked('a', 'error'), picked('b', 'done')]);
      const result = await sendPostPhotos(photos, {
        upload: (f: File) => of(new HttpResponse({ status: 201, body: { id: `srv-${f.name}` } })),
        setCover: () => throwError(() => new Error('network')),
      });
      expect(result).toEqual({ failed: 0, coverMisplaced: true });
    });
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
