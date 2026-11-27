// Goals for the analytics recorder (recorder.js, loaded in index.html).
// Silently does nothing when it isn't there or is too old to have track():
// blocked by an ad blocker, still loading, or on a local dev server
export function track_goal(name, props) {
  const recorder = window.arthurRecorder
  if (recorder && typeof recorder.track === "function") recorder.track(name, props)
}
