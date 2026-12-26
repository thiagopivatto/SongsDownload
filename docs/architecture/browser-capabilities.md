# Browser Capabilities and Fallbacks

Capability detection is mandatory. User-agent sniffing is not used to enable features.

## Detection checklist

- `showDirectoryPicker` / `showOpenFilePicker` / `showSaveFilePicker`
- `File` / `Blob` / `FileReader` / Streams
- `indexedDB`
- `Worker`
- `WebAssembly`
- `AudioContext` / `HTMLMediaElement`
- `navigator.gpu` + adapter request
- `storage.persist` / OPFS (`navigator.storage.getDirectory`)
- Secure context (HTTPS or localhost)

## Workflow matrix

| Feature | Full (Chromium FS Access + write) | Read snapshot (`webkitdirectory`) | Multi-file only |
| --- | --- | --- | --- |
| Select music folder | Directory picker | Directory file input | File picker |
| Recursive scan | Yes | Yes, selected tree | Selected files |
| Read tags | Yes | Yes | Yes |
| Write tags in place | Yes, after write permission | No | No |
| Rename / move / mkdir | Yes | No | No |
| Organization | In-place preview + execute | ZIP / download package | ZIP / download package |
| Playlist files | Write `.m3u8` into library | Download playlist file | Download playlist file |
| Resume after restart | Re-request handle permission | Re-select folder | Re-select files |
| Playback | User-granted files | Selected files | Selected files |

## Permission UX

1. Explain why access is needed.
2. User chooses the directory.
3. Browser permission prompt.
4. App stores the handle in IndexedDB when supported.
5. App never requests unrelated folders.

## Compatibility screen

Route: `/settings/browser` and first-run library entry.

Shows live detection results, supported operations, and fallback path. Does not claim Safari/Firefox can write in place.

## Workers

Heavy jobs run in workers:

- Directory walk (where handles can be transferred or files provided)
- Hashing
- Metadata parse
- Fingerprint
- Tag write buffers

Main thread: UI, permission prompts, playback.

## Recovery

Job checkpoints stored in IndexedDB and, when the user is signed in, summarized on the server. On reload, incomplete jobs are listed with Resume / Discard. Resume re-validates permissions first.

## WebGPU

If `navigator.gpu` yields an adapter, selected analysis tasks may use it. Any failure falls back to CPU. The UI reports "GPU available" as a capability, not as a promise of CUDA or a specific speedup.
