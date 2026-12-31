/** Writes sound as a WAV file. */

const HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 4;
// Samples as 32-bit decimals from -1 to 1, so nothing quiet is rounded away.
const FLOAT_FORMAT = 3;

export function wavOf(channels: Float32Array[], sampleRate: number) {
  const { length } = channels[0];
  const frameBytes = channels.length * BYTES_PER_SAMPLE;
  const soundBytes = length * frameBytes;
  const file = new Uint8Array(HEADER_BYTES + soundBytes);
  const view = new DataView(file.buffer);
  const write = (at: number, text: string) =>
    [...text].forEach((letter, i) => (file[at + i] = letter.charCodeAt(0)));

  write(0, "RIFF");
  view.setUint32(4, HEADER_BYTES - 8 + soundBytes, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, FLOAT_FORMAT, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * frameBytes, true);
  view.setUint16(32, frameBytes, true);
  view.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  write(36, "data");
  view.setUint32(40, soundBytes, true);
  channels.forEach((channel, c) => {
    for (let i = 0; i < length; i++)
      view.setFloat32(
        HEADER_BYTES + i * frameBytes + c * BYTES_PER_SAMPLE,
        channel[i],
        true,
      );
  });
  return file;
}
