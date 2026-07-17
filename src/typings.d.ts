declare module 'bpmn-js/lib/NavigatedViewer' {
  class NavigatedViewer {
    constructor(options: { container: HTMLElement; additionalModules?: unknown[] });
    importXML(xml: string): Promise<{ warnings: unknown[] }>;
    get<T>(service: string): T;
    on(event: string, callback: (...args: any[]) => void): void;
    off(event: string, callback: (...args: any[]) => void): void;
    destroy(): void;
  }
  export default NavigatedViewer;
}

declare module 'bpmn-js/lib/Modeler' {
  class BpmnModeler {
    constructor(options: {
      container: HTMLElement;
      additionalModules?: unknown[];
    });

    importXML(xml: string): Promise<{ warnings: string[] }>;
    saveXML(options?: { format?: boolean }): Promise<{ xml?: string; error?: Error }>;
    get<T>(service: string): T;
    on(event: string, callback: (...args: unknown[]) => void): void;
    off(event: string, callback: (...args: unknown[]) => void): void;
    destroy(): void;
  }

  export default BpmnModeler;
}

declare module 'diagram-js/lib/core/Canvas' {
  interface Canvas {
    zoom(fit: 'fit-viewport' | string, center?: { x: number; y: number }): void;
    viewbox(): { x: number; y: number; width: number; height: number };
  }
  export default Canvas;
}

declare module 'diagram-js/lib/command/CommandStack' {
  interface CommandStack {
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
  }
  export default CommandStack;
}
