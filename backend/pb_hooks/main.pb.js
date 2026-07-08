/// <reference path="../pb_data_local/types.d.ts" />

// Startup log to verify that pb_hooks is being loaded by PocketBase.
onBootstrap((e) => {
    e.next()

    console.log("[PULSO] pb_hooks loaded: main.pb.js")
})
