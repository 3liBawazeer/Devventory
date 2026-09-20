export const systemGateway = {
  canSelectFolder: () => Boolean(window.api?.system?.selectFolder),
  openExternal: (url: string) => window.api.system.openExternal(url),
  selectFolder: () => window.api.system.selectFolder(),
  selectImage: () => window.api.system.selectImage(),
  openFolder: (folderPath: string) => window.api.system.openFolder(folderPath),
  openInApp: (input: { folderPath: string; appName: string }) => window.api.system.openInApp(input),
};
