import { Component, DestroyRef, computed, inject, input, model, signal } from '@angular/core';
import { IconComponent } from './icon.component';
import { MAX_PHOTOS, PickedPhoto, rejectReason, toPickedPhoto } from './photos';

/**
 * Lets people choose up to 6 photos before a post is created: camera or gallery on phones,
 * drag-and-drop or file chooser on desktop. The first photo is the cover. Upload status is
 * shown per photo when the parent updates `photos`.
 */
@Component({
  selector: 'app-photo-picker',
  imports: [IconComponent],
  template: `
    @if (photos().length < max) {
      <div class="pickers">
        <label class="camera ui-btn ui-btn--outline ui-btn--lg">
          <app-icon name="camera" />Fotografiši
          <input type="file" accept="image/*" capture="environment" class="ui-visually-hidden"
                 [disabled]="disabled()" (change)="onFiles($event)" />
        </label>
        <label
          class="drop"
          [class.over]="dragOver()"
          (dragover)="onDragOver($event)"
          (dragleave)="dragOver.set(false)"
          (drop)="onDrop($event)"
        >
          <span class="drop-icon"><app-icon name="image" [size]="22" /></span>
          <strong>
            <span class="wide">Prevucite fotografije ovde ili </span><span class="link">izaberite<span class="wide"> sa računara</span><span class="narrow"> iz galerije</span></span>
          </strong>
          <span class="hint">Do {{ max }} fotografija · JPG, PNG ili WebP</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="ui-visually-hidden"
                 [disabled]="disabled()" (change)="onFiles($event)" />
        </label>
      </div>
    }

    @if (messages().length) {
      <ul class="errors" role="alert">
        @for (m of messages(); track m) {
          <li>{{ m }}</li>
        }
      </ul>
    }

    @if (photos().length) {
      <ul class="grid" aria-label="Izabrane fotografije">
        @for (p of photos(); track p.id; let i = $index) {
          <li class="thumb" [class.is-error]="p.status === 'error'">
            <img [src]="p.previewUrl" [alt]="'Fotografija ' + (i + 1)" />
            @if (i === 0) {
              <span class="cover-tag">Naslovna</span>
            } @else if (!disabled()) {
              <button type="button" class="make-cover" (click)="makeCover(p.id)">Postavi kao naslovnu</button>
            }
            @if (p.status === 'uploading') {
              <span class="progress" role="progressbar" [attr.aria-valuenow]="p.progress" aria-valuemin="0" aria-valuemax="100"
                    [attr.aria-label]="'Slanje fotografije ' + (i + 1)">
                <span [style.width.%]="p.progress"></span>
              </span>
            } @else if (p.status === 'done') {
              <span class="state ok"><app-icon name="check" [size]="16" />Poslato</span>
            } @else if (p.status === 'error') {
              <span class="state bad">Nije poslato</span>
            }
            @if (!disabled() && p.status !== 'uploading') {
              <button type="button" class="remove" [attr.aria-label]="'Ukloni fotografiju ' + (i + 1)" (click)="remove(p.id)">
                <app-icon name="x" [size]="16" [stroke]="2.5" />
              </button>
            }
          </li>
        }
      </ul>
      <p class="hint">{{ photos().length }} / {{ max }} · prva fotografija je naslovna.</p>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 14px; }
    .pickers { display: flex; flex-direction: column; gap: 10px; }
    .camera { display: none; }
    .drop {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 28px 20px;
      border: 2px dashed var(--border-strong);
      border-radius: var(--radius-lg);
      background: var(--bg-base);
      text-align: center;
      cursor: pointer;
    }
    .drop.over, .drop:focus-within { border-color: var(--primary); background: var(--primary-soft-bg); }
    .drop-icon {
      width: 48px; height: 48px;
      border-radius: 999px;
      background: var(--primary-soft-bg);
      color: #92400E;
      display: flex; align-items: center; justify-content: center;
    }
    .link { color: var(--primary); text-decoration: underline; }
    .narrow { display: none; }
    .hint { margin: 0; font-size: 13px; color: var(--text-muted); }
    .errors { margin: 0; padding-left: 18px; color: #B91C1C; font-size: 14px; }
    .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
    .thumb { position: relative; aspect-ratio: 1 / 1; border-radius: 12px; overflow: hidden; background: var(--bg-subtle); }
    .thumb.is-error { outline: 2px solid #B91C1C; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cover-tag, .state {
      position: absolute; left: 6px; bottom: 6px;
      display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 8px; border-radius: 999px;
      font-size: 11px; font-weight: 700;
      background: var(--text); color: #FFFFFF;
    }
    .state { left: auto; right: 6px; }
    .state.ok { background: #15803D; }
    .state.bad { background: #B91C1C; }
    .make-cover {
      position: absolute; left: 6px; bottom: 6px;
      border: 0; border-radius: 999px;
      padding: 4px 8px;
      background: rgba(255, 255, 255, 0.92); color: var(--text);
      font: 600 11px var(--font-body);
      cursor: pointer;
    }
    .remove {
      position: absolute; top: 6px; right: 6px;
      width: 32px; height: 32px;
      border: 0; border-radius: 999px;
      background: rgba(31, 27, 22, 0.75); color: #FFFFFF;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
    }
    .progress {
      position: absolute; left: 8px; right: 8px; bottom: 8px;
      height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.8); overflow: hidden;
    }
    .progress span { display: block; height: 100%; background: var(--primary); transition: width 0.2s; }
    @media (max-width: 640px) {
      .camera { display: inline-flex; }
      .drop { padding: 18px; }
      .drop-icon, .wide { display: none; }
      .narrow { display: inline; }
      .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .make-cover { font-size: 10px; }
    }
  `],
})
export class PhotoPickerComponent {
  readonly photos = model<PickedPhoto[]>([]);
  readonly disabled = input(false);
  protected readonly max = MAX_PHOTOS;
  protected readonly dragOver = signal(false);
  protected readonly messages = signal<string[]>([]);
  protected readonly remaining = computed(() => MAX_PHOTOS - this.photos().length);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.photos().forEach((p) => URL.revokeObjectURL(p.previewUrl)));
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.add(Array.from(input.files ?? []));
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    if (!this.disabled()) this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  protected makeCover(id: string): void {
    this.photos.update((list) => {
      const chosen = list.find((p) => p.id === id);
      return chosen ? [chosen, ...list.filter((p) => p.id !== id)] : list;
    });
  }

  protected remove(id: string): void {
    const gone = this.photos().find((p) => p.id === id);
    if (gone) URL.revokeObjectURL(gone.previewUrl);
    this.photos.update((list) => list.filter((p) => p.id !== id));
    this.messages.set([]);
  }

  private add(files: File[]): void {
    const messages: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      const reason = rejectReason(file);
      if (reason) messages.push(reason);
      else accepted.push(file);
    }
    const room = this.remaining();
    if (accepted.length > room) messages.push(`Možete dodati još ${room} od najviše ${MAX_PHOTOS} fotografija.`);
    const added = accepted.slice(0, Math.max(0, room)).map(toPickedPhoto);
    this.photos.update((list) => [...list, ...added]);
    this.messages.set(messages);
  }
}
