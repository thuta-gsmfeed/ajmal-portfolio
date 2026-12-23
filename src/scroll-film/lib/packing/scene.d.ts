export type PackingScene = {
  resize: () => void;
  handoffBounds: () => { left: number; top: number; right: number; bottom: number };
  render: (progress: number) => void;
  dispose: () => void;
};

export function createPackingScene(options: {
  hero: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
}): Promise<PackingScene>;
