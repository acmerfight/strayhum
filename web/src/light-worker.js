import { lightBuffers, transferables } from './light-buffers.js';

// Works out the record's lights off the main thread, so a page that is still
// painting its text and taking touches never waits on them.
self.onmessage = ({ data: { build, lat, lon, cell } }) => {
  const buffers = lightBuffers(lat, lon, cell);
  self.postMessage({ build, buffers }, transferables(buffers));
};
