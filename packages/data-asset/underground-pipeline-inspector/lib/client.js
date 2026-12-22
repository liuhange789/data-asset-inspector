// Browser half of @liuhange/dsh-underground-pipeline-inspector.
// The inspection itself runs on the host through the `inspect_underground_pipeline` tool,
// so the client module has no slots or panels to register: it only declares the plugin
// in the shape DSH's module loader expects, which keeps the package installable on web hosts.
window.__ModuleLoader__.load({
  id: '@liuhange/dsh-underground-pipeline-inspector',
  factory: () => {
    function apply() {
      // No client-side UI. Use the inspect_underground_pipeline tool from chat.
    }
    return { apply, inject: [] };
  }
});