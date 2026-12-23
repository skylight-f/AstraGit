export interface RendererBootstrap {
  baseUrl: string;
  apiToken: string;
  language: 'zh-CN' | 'en-US';
  customTitlebar?: boolean;
  development?: boolean;
  platform?: string;
}
