import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { ExportFile } from '../../domain/export';

/** Guarda en el dispositivo un fichero creado en el navegador (no pasa por ningún servidor) */
@Injectable({ providedIn: 'root' })
export class DownloadService {
  private readonly doc = inject(DOCUMENT);

  save(file: ExportFile): void {
    const url = URL.createObjectURL(new Blob([file.content], { type: file.type }));
    const a = this.doc.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    // El navegador lee la dirección después del clic: se libera con tiempo de sobra
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
