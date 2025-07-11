/**
 * Extracts a JPEG data-URL thumbnail from a File/Blob.
 * - Uses a single hidden <video>/<canvas> pair that is reused.
 * - Processes requests serially to avoid OOM when many files are chosen.
 */
export const generateVideoThumbnail = (() => {
  // Hidden, persistent elements (created the first time the fn is called)
  let video: HTMLVideoElement | null = null;
  let canvas: HTMLCanvasElement | null = null;
  // Simple FIFO queue to ensure only one job runs at a time
  let current = Promise.resolve<string>('');

  const ensureElements = () => {
    if (video) return;
    video = Object.assign(document.createElement('video'), {
      preload: 'metadata',  // download only headers
      muted: true,
      playsInline: true,
      style: 'display:none',
    });
    canvas = document.createElement('canvas');
    document.body.appendChild(video);
  };

  const job = async (file: File, seekTo = 1): Promise<string> => {
    ensureElements();
    const url = URL.createObjectURL(file);
    video!.src = url;

    await new Promise<void>((res, rej) => {
      const onLoaded = () => {
        // Seek either to 1 s or to 0 if video shorter
        video!.currentTime = Math.min(seekTo, video!.duration || 0);
      };
      const onSeeked = () => res();
      const onError = () => rej(new Error('Cannot load video'));

      video!.addEventListener('loadedmetadata', onLoaded, { once: true });
      video!.addEventListener('seeked', onSeeked, { once: true });
      video!.addEventListener('error', onError, { once: true });
    });

    // Draw the frame to canvas
    canvas!.width = video!.videoWidth;
    canvas!.height = video!.videoHeight;
    canvas!.getContext('2d')!.drawImage(video!, 0, 0);

    const dataURL = canvas!.toDataURL('image/jpeg', 0.8);
    URL.revokeObjectURL(url);          // free the blob URL
    video!.src = '';                   // release decoder resources
    return dataURL;
  };

  // Wrapper that chains jobs to run one after another
  return (file: File, seekTo = 1): Promise<string> => {
    current = current.then(() => job(file, seekTo));
    return current;
  };
})();
