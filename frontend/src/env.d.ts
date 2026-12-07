/// <reference types="vinext/types" />

declare namespace NodeJS {
  interface ProcessEnv {
    /** NestJS API base URL, used only on the server (SSR + /api proxy). */
    API_URL?: string;
  }
}
