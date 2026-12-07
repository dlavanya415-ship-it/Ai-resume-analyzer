declare module 'mammoth' {
  export interface MammothInput {
    arrayBuffer: ArrayBuffer;
  }

  export interface MammothResult {
    value: string;
    messages: Array<{ type: string; message: string }>;
  }

  export function extractRawText(input: MammothInput): Promise<MammothResult>;
}
