// Wird über `setupFiles` in der `test`-Architect-Konfiguration von lux-components-lib geladen
// (siehe angular.json). Läuft nach der zone.js-Initialisierung (polyfills in angular.json), aber vor allen
// Spec-Dateien. Stopft jsdom-Lücken gegenüber echtem Chrome, die unter Karma nicht auftraten.

// Jasmine (Karma) hat spyOn()-Spione automatisch nach jedem Test wiederhergestellt. Vitest tut das
// standardmäßig nicht, wodurch Spione (z.B. auf window.open) und ihre Aufrufzähler über Testfälle
// hinweg erhalten blieben. Globales Zurücksetzen sorgt für isolierte Tests wie unter Karma.
afterEach(() => {
  vi.restoreAllMocks();
});

// Ab Node 25 gibt es ein eingebautes globales localStorage/sessionStorage, das ohne "--localstorage-file"
// undefined liefert. Vitest übernimmt bereits vorhandene globale Namen nicht aus jsdom, dadurch bleibt Nodes
// Variante stehen und z.B. LuxStorageService bricht ab. Dann den Speicher von jsdom einsetzen.
const luxJsdomWindow = (globalThis as any).jsdom?.window;
for (const storageName of ['localStorage', 'sessionStorage'] as const) {
  if ((globalThis as any)[storageName] === undefined && luxJsdomWindow?.[storageName]) {
    Object.defineProperty(globalThis, storageName, { value: luxJsdomWindow[storageName], configurable: true, writable: true });
  }
}

// jsdom implementiert weder scrollIntoView/scrollTo noch die Drag&Drop-DataTransfer-API (wird von
// LuxTestHelper bzw. Komponenten wie LuxTourHint/LuxList/LuxChat genutzt, unter echtem Chrome via Karma
// aber real vorhanden). Minimal-Polyfills, damit die betroffenen Tests unter jsdom nicht crashen.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {};
}

// jsdom implementiert an Range weder getBoundingClientRect noch getClientRects (layout-abhängig). Quill
// (LuxQuillComponent) misst damit nach dem Setzen der Selektion, ob sie in den sichtbaren Bereich gescrollt
// werden muss. Leere Rechtecke reichen aus, jsdom hat ohnehin keine Layout-Engine.
if (typeof Range !== 'undefined') {
  const emptyRect = (): DOMRect =>
    ({ x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) }) as DOMRect;
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = emptyRect;
  }
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () => Object.assign([] as DOMRect[], { item: () => null }) as unknown as DOMRectList;
  }
}

if (typeof (globalThis as any).DataTransfer === 'undefined') {
  class LuxTestDataTransferItemList {
    private readonly _files: File[] = [];
    add(file: File): void {
      this._files.push(file);
    }
    get length(): number {
      return this._files.length;
    }
    [Symbol.iterator](): IterableIterator<File> {
      return this._files[Symbol.iterator]();
    }
  }
  class LuxTestDataTransfer {
    readonly items = new LuxTestDataTransferItemList();
    get files(): File[] {
      return Array.from(this.items as unknown as Iterable<File>);
    }
  }
  (globalThis as any).DataTransfer = LuxTestDataTransfer;
}

// jsdom implementiert `innerText` nicht (layout-abhängig, jsdom hat keine Layout-Engine) und liefert
// stattdessen `undefined`. Viele Tests lesen `element.innerText`; textContent als Näherung reicht für
// die hier genutzten reinen Text-Assertions aus.
if (!Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText')) {
  Object.defineProperty(HTMLElement.prototype, 'innerText', {
    get(this: HTMLElement) {
      return this.textContent;
    },
    set(this: HTMLElement, value: string) {
      this.textContent = value;
    },
    configurable: true
  });
}

// jsdom implementiert HTMLCanvasElement.getContext('2d') nicht (liefert null), ohne das native
// 'canvas'-npm-Paket zu installieren ('canvas' ist hier keine Dependency). LuxMenuComponent nutzt
// Canvas zur Textbreitenmessung (getTextWidth); ein minimaler Mock-Context reicht aus, da es hier
// nur um plausible, nicht pixelgenaue Breiten geht (jsdom hat ohnehin keine echte Layout-Engine).
// Wichtig: Kein vorheriger Aufruf des echten (nativen) getContext() zur Erkennung, da dieser bereits
// jsdoms "Not implemented"-Meldung auf die Konsole schreibt, bevor der Mock installiert ist.
(HTMLCanvasElement.prototype as any).getContext = function (contextId: string) {
  if (contextId !== '2d') {
    return null;
  }
  return {
    font: '',
    measureText: (text: string) => ({ width: text.length * 7 })
  };
};

// jsdom implementiert URL.createObjectURL nicht. Vitest leitet den Aufruf an Node weiter und liest dazu
// ein internes jsdom-Symbol, das es seit jsdom 30.1 nicht mehr gibt ("reading '_buffer'"). Damit brach
// z.B. der Download in LuxFileInput/LuxFileList ab, bevor der onClick-Callback aufgerufen wurde.
// Die erzeugte URL wird in den Tests nicht ausgewertet, ein eindeutiger Platzhalter reicht.
let luxTestObjectUrlCounter = 0;
URL.createObjectURL = () => `blob:lux-test/${++luxTestObjectUrlCounter}`;
URL.revokeObjectURL = () => {};

if (typeof (globalThis as any).DragEvent === 'undefined') {
  class LuxTestDragEvent extends MouseEvent {
    readonly dataTransfer: unknown;
    constructor(type: string, eventInitDict?: MouseEventInit & { dataTransfer?: unknown }) {
      super(type, eventInitDict);
      this.dataTransfer = eventInitDict?.dataTransfer ?? null;
    }
  }
  (globalThis as any).DragEvent = LuxTestDragEvent;
}
