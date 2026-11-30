declare module 'pdfmake/build/pdfmake' {
  const pdfMake: {
    addVirtualFileSystem: (vfs: Record<string, string>) => void;
    createPdf: (docDefinition: any) => {
      getBlob: () => Promise<Blob>;
      download: (filename?: string) => Promise<void>;
    };
  };
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: Record<string, string>;
  export default vfs;
}

declare module 'mammoth/mammoth.browser' {
  export function convertToHtml(
    input: { arrayBuffer: ArrayBuffer },
    options?: Record<string, any>
  ): Promise<{ value: string; messages: Array<{ type: string; message: string }> }>;
}
