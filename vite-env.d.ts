/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LX_QA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.glb?url' {
  const src: string;
  export default src;
}

declare module '*.webp?url' {
  const src: string;
  export default src;
}
